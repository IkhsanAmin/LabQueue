<?php

namespace App\Http\Controllers\Api;

use App\Events\LabStateUpdated;
use App\Http\Controllers\Controller;
use App\Models\Cluster;
use App\Models\DeskCheckinRequest;
use App\Models\LabUser;
use App\Models\Ticket;
use App\Services\ClusteringService;
use App\Services\LabSnapshotService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Str;

class TaController extends Controller
{
    public function labMap(LabSnapshotService $snapshots): JsonResponse
    {
        return response()->json($snapshots->build());
    }

    public function approveCheckinRequest(
        Request $request,
        DeskCheckinRequest $checkinRequest,
        LabSnapshotService $snapshots
    ): JsonResponse {
        /** @var LabUser $ta */
        $ta = $request->attributes->get('lab_user');

        if ($checkinRequest->status !== 'pending') {
            return response()->json(['message' => 'This check-in request has already been processed.'], 422);
        }

        // Release any other student currently bound to that desk
        LabUser::query()
            ->where('desk_code', $checkinRequest->desk_code)
            ->update([
                'desk_code' => null,
                'desk_row' => null,
                'desk_col' => null,
                'bound_at' => null,
            ]);

        /** @var LabUser $student */
        $student = LabUser::query()->firstOrNew(['identifier' => $checkinRequest->student_nim]);
        $student->name = $checkinRequest->student_name;
        $student->role = 'student';
        $student->desk_code = $checkinRequest->desk_code;
        $student->desk_row = $checkinRequest->desk_row;
        $student->desk_col = $checkinRequest->desk_col;
        $student->bound_at = now();
        if (!$student->api_token) {
            $student->api_token = Str::random(48);
        }
        $student->save();

        $checkinRequest->update([
            'status' => 'approved',
            'approved_by_id' => $ta->id,
        ]);

        $snapshot = $snapshots->build();
        broadcast(new LabStateUpdated($snapshot));

        return response()->json([
            'message' => "Approved Desk {$checkinRequest->desk_code} for {$student->name}.",
            'snapshot' => $snapshot,
        ]);
    }

    public function declineCheckinRequest(
        Request $request,
        DeskCheckinRequest $checkinRequest,
        LabSnapshotService $snapshots
    ): JsonResponse {
        /** @var LabUser $ta */
        $ta = $request->attributes->get('lab_user');

        $checkinRequest->update([
            'status' => 'declined',
            'approved_by_id' => $ta->id,
        ]);

        $snapshot = $snapshots->build();
        broadcast(new LabStateUpdated($snapshot));

        return response()->json([
            'message' => "Declined manual check-in request for Desk {$checkinRequest->desk_code}.",
            'snapshot' => $snapshot,
        ]);
    }

    public function claimCluster(
        Request $request,
        Cluster $cluster,
        LabSnapshotService $snapshots
    ): JsonResponse {
        /** @var LabUser $ta */
        $ta = $request->attributes->get('lab_user');

        $cluster->update([
            'status' => 'claimed',
            'claimed_by_id' => $ta->id,
        ]);

        Ticket::query()
            ->where('cluster_id', $cluster->id)
            ->whereIn('status', ['queued', 'claimed'])
            ->update([
                'status' => 'claimed',
                'claimed_by_id' => $ta->id,
                'claimed_at' => now(),
            ]);

        $snapshot = $snapshots->build();
        broadcast(new LabStateUpdated($snapshot));

        return response()->json(['snapshot' => $snapshot]);
    }

    public function resolveCluster(
        Cluster $cluster,
        ClusteringService $clustering,
        LabSnapshotService $snapshots
    ): JsonResponse {
        Ticket::query()
            ->where('cluster_id', $cluster->id)
            ->whereIn('status', ['queued', 'claimed'])
            ->update([
                'status' => 'resolved',
                'resolved_at' => now(),
                'cluster_id' => null,
            ]);

        $clustering->recomputeActiveClusters();
        $snapshot = $snapshots->build();
        broadcast(new LabStateUpdated($snapshot));

        return response()->json(['snapshot' => $snapshot]);
    }

    public function claimTicket(
        Request $request,
        Ticket $ticket,
        LabSnapshotService $snapshots
    ): JsonResponse {
        /** @var LabUser $ta */
        $ta = $request->attributes->get('lab_user');

        $ticket->update([
            'status' => 'claimed',
            'claimed_by_id' => $ta->id,
            'claimed_at' => now(),
        ]);

        $snapshot = $snapshots->build();
        broadcast(new LabStateUpdated($snapshot));

        return response()->json(['snapshot' => $snapshot]);
    }

    public function resolveTicket(
        Ticket $ticket,
        ClusteringService $clustering,
        LabSnapshotService $snapshots
    ): JsonResponse {
        $ticket->update([
            'status' => 'resolved',
            'resolved_at' => now(),
            'cluster_id' => null,
        ]);

        $clustering->recomputeActiveClusters();
        $snapshot = $snapshots->build();
        broadcast(new LabStateUpdated($snapshot));

        return response()->json(['snapshot' => $snapshot]);
    }

    public function resetSession(LabSnapshotService $snapshots): JsonResponse
    {
        Artisan::call('migrate:fresh', ['--seed' => true, '--force' => true]);

        $snapshot = $snapshots->build();
        broadcast(new LabStateUpdated($snapshot));

        return response()->json([
            'message' => 'Lab session has been reset to initial seed state.',
            'snapshot' => $snapshot,
        ]);
    }
}
