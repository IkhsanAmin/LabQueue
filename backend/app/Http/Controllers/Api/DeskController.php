<?php

namespace App\Http\Controllers\Api;

use App\Events\LabStateUpdated;
use App\Http\Controllers\Controller;
use App\Models\DeskCheckinRequest;
use App\Models\LabUser;
use App\Services\DeskCoordinateService;
use App\Services\LabSnapshotService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class DeskController extends Controller
{
    public function pcStatus(string $code): JsonResponse
    {
        $coords = DeskCoordinateService::parse($code);
        if ($coords === null) {
            return response()->json([
                'message' => 'Invalid desk code. Use A1 through E10.',
            ], 422);
        }

        /** @var LabUser|null $occupant */
        $occupant = LabUser::query()
            ->where('role', 'student')
            ->where('desk_code', $coords['desk_code'])
            ->first();

        if ($occupant) {
            if (!$occupant->api_token) {
                $occupant->update(['api_token' => Str::random(48)]);
            }

            return response()->json([
                'desk_code' => $coords['desk_code'],
                'row' => $coords['row'],
                'col' => $coords['col'],
                'status' => 'bound',
                'token' => $occupant->api_token,
                'user' => [
                    'id' => $occupant->id,
                    'identifier' => $occupant->identifier,
                    'name' => $occupant->name,
                    'role' => $occupant->role,
                    'desk_code' => $occupant->desk_code,
                    'desk_row' => $occupant->desk_row,
                    'desk_col' => $occupant->desk_col,
                    'bound_at' => $occupant->bound_at?->toIso8601String(),
                ],
                'pending_request' => null,
            ]);
        }

        /** @var DeskCheckinRequest|null $pending */
        $pending = DeskCheckinRequest::query()
            ->where('desk_code', $coords['desk_code'])
            ->where('status', 'pending')
            ->latest('id')
            ->first();

        return response()->json([
            'desk_code' => $coords['desk_code'],
            'row' => $coords['row'],
            'col' => $coords['col'],
            'status' => $pending ? 'pending_approval' : 'empty',
            'token' => null,
            'user' => null,
            'pending_request' => $pending ? [
                'id' => $pending->id,
                'desk_code' => $pending->desk_code,
                'student_nim' => $pending->student_nim,
                'student_name' => $pending->student_name,
                'status' => $pending->status,
                'created_at' => $pending->created_at?->toIso8601String(),
            ] : null,
        ]);
    }

    public function requestManualCheckin(
        Request $request,
        string $code,
        LabSnapshotService $snapshots
    ): JsonResponse {
        $coords = DeskCoordinateService::parse($code);
        if ($coords === null) {
            return response()->json([
                'message' => 'Invalid desk code. Use A1 through E10.',
            ], 422);
        }

        $validated = $request->validate([
            'nim' => ['required', 'string', 'max:64'],
            'name' => ['required', 'string', 'max:120'],
        ]);

        DeskCheckinRequest::query()
            ->where('desk_code', $coords['desk_code'])
            ->where('status', 'pending')
            ->update(['status' => 'declined']);

        $checkinRequest = DeskCheckinRequest::query()->create([
            'desk_code' => $coords['desk_code'],
            'desk_row' => $coords['row'],
            'desk_col' => $coords['col'],
            'student_nim' => trim($validated['nim']),
            'student_name' => trim($validated['name']),
            'status' => 'pending',
        ]);

        $snapshot = $snapshots->build();
        broadcast(new LabStateUpdated($snapshot));

        return response()->json([
            'pending_request' => [
                'id' => $checkinRequest->id,
                'desk_code' => $checkinRequest->desk_code,
                'student_nim' => $checkinRequest->student_nim,
                'student_name' => $checkinRequest->student_name,
                'status' => $checkinRequest->status,
                'created_at' => $checkinRequest->created_at?->toIso8601String(),
            ],
        ], 201);
    }

    public function cancelManualCheckin(string $code, LabSnapshotService $snapshots): JsonResponse
    {
        $coords = DeskCoordinateService::parse($code);
        if ($coords === null) {
            return response()->json(['message' => 'Invalid desk code.'], 422);
        }

        DeskCheckinRequest::query()
            ->where('desk_code', $coords['desk_code'])
            ->where('status', 'pending')
            ->update(['status' => 'declined']);

        $snapshot = $snapshots->build();
        broadcast(new LabStateUpdated($snapshot));

        return response()->json(['message' => 'Manual check-in request cancelled.']);
    }

    public function bind(Request $request, LabSnapshotService $snapshots): JsonResponse
    {
        /** @var LabUser $user */
        $user = $request->attributes->get('lab_user');

        $validated = $request->validate([
            'desk_code' => ['required', 'string', 'max:10'],
        ]);

        $coords = DeskCoordinateService::parse($validated['desk_code']);
        if ($coords === null) {
            return response()->json([
                'message' => 'Invalid desk code. Use A1 through E10.',
            ], 422);
        }

        LabUser::query()
            ->where('id', '!=', $user->id)
            ->where('desk_code', $coords['desk_code'])
            ->update([
                'desk_code' => null,
                'desk_row' => null,
                'desk_col' => null,
                'bound_at' => null,
            ]);

        DeskCheckinRequest::query()
            ->where('desk_code', $coords['desk_code'])
            ->where('status', 'pending')
            ->update(['status' => 'approved']);

        $user->update([
            'desk_code' => $coords['desk_code'],
            'desk_row' => $coords['row'],
            'desk_col' => $coords['col'],
            'bound_at' => now(),
        ]);

        $snapshot = $snapshots->build();
        broadcast(new LabStateUpdated($snapshot));

        return response()->json([
            'user' => [
                'id' => $user->id,
                'identifier' => $user->identifier,
                'name' => $user->name,
                'role' => $user->role,
                'desk_code' => $user->desk_code,
                'desk_row' => $user->desk_row,
                'desk_col' => $user->desk_col,
                'bound_at' => $user->bound_at?->toIso8601String(),
            ],
        ]);
    }

    public function unbind(Request $request, LabSnapshotService $snapshots): JsonResponse
    {
        /** @var LabUser $user */
        $user = $request->attributes->get('lab_user');

        $user->update([
            'desk_code' => null,
            'desk_row' => null,
            'desk_col' => null,
            'bound_at' => null,
        ]);

        $snapshot = $snapshots->build();
        broadcast(new LabStateUpdated($snapshot));

        return response()->json([
            'user' => [
                'id' => $user->id,
                'identifier' => $user->identifier,
                'name' => $user->name,
                'role' => $user->role,
                'desk_code' => null,
                'desk_row' => null,
                'desk_col' => null,
                'bound_at' => null,
            ],
        ]);
    }
}
