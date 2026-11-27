<?php

namespace App\Http\Controllers\Api;

use App\Events\LabStateUpdated;
use App\Http\Controllers\Controller;
use App\Models\LabUser;
use App\Models\Ticket;
use App\Services\ClusteringService;
use App\Services\GeminiService;
use App\Services\LabSnapshotService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TicketController extends Controller
{
    public function store(
        Request $request,
        GeminiService $gemini,
        ClusteringService $clustering,
        LabSnapshotService $snapshots
    ): JsonResponse {
        /** @var LabUser $user */
        $user = $request->attributes->get('lab_user');

        if (!$user->desk_code || !$user->desk_row || !$user->desk_col) {
            return response()->json([
                'message' => 'Meja belum terhubung. Scan QR meja terlebih dahulu.',
            ], 422);
        }

        $existing = Ticket::query()
            ->where('student_id', $user->id)
            ->whereIn('status', ['hinting', 'queued', 'claimed'])
            ->first();

        if ($existing) {
            return response()->json([
                'message' => 'Kamu masih memiliki tiket aktif di meja ' . $existing->desk_code . '.',
                'ticket' => $snapshots->serializeStudentTicket($existing),
            ], 422);
        }

        $validated = $request->validate([
            'module' => ['required', 'in:C++,PHP/SQL,Linux'],
            'error_log' => ['required', 'string', 'max:8000'],
        ]);

        $module = $validated['module'];
        $errorLog = trim($validated['error_log']);

        $hintResult = $gemini->generateSocraticHint($module, $errorLog, false);

        if ($hintResult['timed_out']) {
            $embeddingResult = $gemini->generateEmbedding($module, $errorLog);
            $ticket = Ticket::query()->create([
                'student_id' => $user->id,
                'desk_code' => $user->desk_code,
                'desk_row' => $user->desk_row,
                'desk_col' => $user->desk_col,
                'module' => $module,
                'error_log' => $errorLog,
                'socratic_hint' => null,
                'hint_source' => $hintResult['source'],
                'status' => 'queued',
                'embedding' => $embeddingResult['vector'],
                'queued_at' => now(),
            ]);

            $clustering->recomputeActiveClusters();
            $ticket->refresh();
        } else {
            $ticket = Ticket::query()->create([
                'student_id' => $user->id,
                'desk_code' => $user->desk_code,
                'desk_row' => $user->desk_row,
                'desk_col' => $user->desk_col,
                'module' => $module,
                'error_log' => $errorLog,
                'socratic_hint' => $hintResult['hint'],
                'hint_source' => $hintResult['source'],
                'status' => 'hinting',
                'hint_expires_at' => now()->addSeconds(60),
            ]);
        }

        $snapshot = $snapshots->build();
        broadcast(new LabStateUpdated($snapshot));

        return response()->json([
            'timed_out' => $hintResult['timed_out'],
            'ticket' => $snapshots->serializeStudentTicket($ticket),
        ], 201);
    }

    public function selfResolve(
        Request $request,
        Ticket $ticket,
        ClusteringService $clustering,
        LabSnapshotService $snapshots
    ): JsonResponse {
        /** @var LabUser $user */
        $user = $request->attributes->get('lab_user');
        if ($ticket->student_id !== $user->id) {
            return response()->json(['message' => 'Tiket bukan milik akun ini.'], 403);
        }

        $ticket->update([
            'status' => 'self_resolved',
            'resolved_at' => now(),
            'cluster_id' => null,
        ]);

        $clustering->recomputeActiveClusters();
        $snapshot = $snapshots->build();
        broadcast(new LabStateUpdated($snapshot));

        return response()->json([
            'ticket' => $snapshots->serializeStudentTicket($ticket->fresh()),
        ]);
    }

    public function joinQueue(
        Request $request,
        Ticket $ticket,
        GeminiService $gemini,
        ClusteringService $clustering,
        LabSnapshotService $snapshots
    ): JsonResponse {
        /** @var LabUser $user */
        $user = $request->attributes->get('lab_user');
        if ($ticket->student_id !== $user->id) {
            return response()->json(['message' => 'Tiket bukan milik akun ini.'], 403);
        }

        if ($ticket->status !== 'hinting') {
            return response()->json([
                'message' => 'Tiket sudah berada di antrean atau selesai.',
                'ticket' => $snapshots->serializeStudentTicket($ticket),
            ], 422);
        }

        $forceTest = $request->boolean('force_test', false);
        if (!$forceTest && $ticket->hint_expires_at !== null && now()->lt($ticket->hint_expires_at)) {
            $remaining = max(1, (int) now()->diffInSeconds($ticket->hint_expires_at, false));
            return response()->json([
                'message' => "Tunggu {$remaining} detik lagi sebelum masuk antrean asisten.",
                'seconds_remaining' => $remaining,
            ], 422);
        }

        $embeddingResult = $gemini->generateEmbedding($ticket->module, $ticket->error_log);

        $ticket->update([
            'status' => 'queued',
            'embedding' => $embeddingResult['vector'],
            'queued_at' => now(),
        ]);

        $clustering->recomputeActiveClusters();
        $ticket->refresh();

        $snapshot = $snapshots->build();
        broadcast(new LabStateUpdated($snapshot));

        return response()->json([
            'embedding_source' => $embeddingResult['source'],
            'ticket' => $snapshots->serializeStudentTicket($ticket),
        ]);
    }
}
