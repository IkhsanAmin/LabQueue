<?php

namespace App\Services;

use App\Models\Cluster;
use App\Models\DeskCheckinRequest;
use App\Models\LabUser;
use App\Models\Ticket;

class LabSnapshotService
{
    public function __construct(private readonly GeminiService $gemini)
    {
    }

    public function build(): array
    {
        $boundStudents = LabUser::query()
            ->where('role', 'student')
            ->whereNotNull('desk_code')
            ->get()
            ->keyBy('desk_code');

        $pendingRequests = DeskCheckinRequest::query()
            ->where('status', 'pending')
            ->orderBy('created_at')
            ->get();

        $pendingByDesk = $pendingRequests->keyBy('desk_code');

        $activeTickets = Ticket::query()
            ->with(['student', 'cluster.tickets', 'claimedBy'])
            ->whereIn('status', ['hinting', 'queued', 'claimed'])
            ->orderBy('id')
            ->get();

        $ticketByDesk = $activeTickets->keyBy('desk_code');

        $desks = [];
        foreach (DeskCoordinateService::ROWS as $rIdx => $rowChar) {
            foreach (DeskCoordinateService::COLS as $colNum) {
                $code = $rowChar . $colNum;
                /** @var LabUser|null $occupant */
                $occupant = $boundStudents->get($code);
                /** @var Ticket|null $ticket */
                $ticket = $ticketByDesk->get($code);
                /** @var DeskCheckinRequest|null $pendingReq */
                $pendingReq = $pendingByDesk->get($code);

                $visualStatus = 'empty';
                if ($ticket) {
                    if ($ticket->status === 'claimed') {
                        $visualStatus = 'claimed';
                    } elseif ($ticket->status === 'hinting') {
                        $visualStatus = 'hinting';
                    } elseif ($ticket->cluster_id !== null) {
                        $visualStatus = 'clustered';
                    } else {
                        $visualStatus = 'queued';
                    }
                } elseif ($occupant) {
                    $visualStatus = 'active';
                }

                $desks[] = [
                    'code' => $code,
                    'row' => $rIdx + 1,
                    'col' => $colNum,
                    'visual_status' => $visualStatus,
                    'occupant' => $occupant ? [
                        'id' => $occupant->id,
                        'identifier' => $occupant->identifier,
                        'name' => $occupant->name,
                    ] : null,
                    'pending_request' => $pendingReq ? [
                        'id' => $pendingReq->id,
                        'desk_code' => $pendingReq->desk_code,
                        'student_nim' => $pendingReq->student_nim,
                        'student_name' => $pendingReq->student_name,
                        'created_at' => $pendingReq->created_at?->toIso8601String(),
                    ] : null,
                    'cluster_label' => $ticket?->cluster?->label,
                    'ticket' => $ticket ? $this->serializeTicket($ticket) : null,
                ];
            }
        }

        $clusters = Cluster::query()
            ->with(['tickets.student', 'tickets.claimedBy', 'claimedBy'])
            ->get()
            ->filter(fn (Cluster $c) => $c->tickets->whereIn('status', ['queued', 'claimed'])->isNotEmpty())
            ->map(function (Cluster $cluster) {
                $members = $cluster->tickets->whereIn('status', ['queued', 'claimed'])->values();
                $deskCodes = $members->pluck('desk_code')->sort()->values()->all();
                $maxWait = $members->max(fn (Ticket $t) => $this->waitMinutes($t)) ?? 0;

                return [
                    'id' => $cluster->id,
                    'label' => $cluster->label,
                    'module' => $cluster->module,
                    'avg_similarity' => (float) $cluster->avg_similarity,
                    'status' => $cluster->status,
                    'claimed_by_name' => $cluster->claimedBy?->name,
                    'desk_codes' => $deskCodes,
                    'max_wait_minutes' => $maxWait,
                    'tickets' => $members->map(fn (Ticket $t) => $this->serializeTicket($t))->all(),
                ];
            })
            ->sortByDesc(fn (array $c) => ($c['status'] === 'queued' ? 1000 : 0) + $c['max_wait_minutes'])
            ->values()
            ->all();

        $singleTickets = $activeTickets
            ->filter(fn (Ticket $t) => in_array($t->status, ['queued', 'claimed'], true) && $t->cluster_id === null)
            ->sortByDesc(fn (Ticket $t) => ($t->status === 'queued' ? 1000 : 0) + $this->waitMinutes($t))
            ->map(fn (Ticket $t) => $this->serializeTicket($t))
            ->values()
            ->all();

        $queuedAndClaimed = $activeTickets->whereIn('status', ['queued', 'claimed']);
        $activeQueueCount = $queuedAndClaimed->count();
        $avgWait = $activeQueueCount > 0
            ? round($queuedAndClaimed->avg(fn (Ticket $t) => $this->waitMinutes($t)), 1)
            : 0.0;

        $selfResolvedCount = Ticket::query()->where('status', 'self_resolved')->count();

        return [
            'desks' => $desks,
            'pending_checkin_requests' => $pendingRequests->map(fn (DeskCheckinRequest $r) => [
                'id' => $r->id,
                'desk_code' => $r->desk_code,
                'desk_row' => $r->desk_row,
                'desk_col' => $r->desk_col,
                'student_nim' => $r->student_nim,
                'student_name' => $r->student_name,
                'created_at' => $r->created_at?->toIso8601String(),
            ])->values()->all(),
            'clusters' => $clusters,
            'single_tickets' => $singleTickets,
            'stats' => [
                'active_queue_count' => $activeQueueCount,
                'avg_wait_minutes' => $avgWait,
                'self_resolved_count' => $selfResolvedCount,
                'active_pc_count' => $boundStudents->count(),
                'gemini_configured' => $this->gemini->isConfigured(),
            ],
            'updated_at' => now()->toIso8601String(),
        ];
    }

    public function serializeTicket(Ticket $ticket): array
    {
        $ticket->loadMissing(['student', 'cluster.tickets', 'claimedBy']);
        $secondsLeft = 0;
        if ($ticket->status === 'hinting' && $ticket->hint_expires_at !== null) {
            $secondsLeft = max(0, (int) now()->diffInSeconds($ticket->hint_expires_at, false));
        }

        $clusterDeskCodes = [];
        if ($ticket->cluster) {
            $clusterDeskCodes = $ticket->cluster->tickets
                ->whereIn('status', ['queued', 'claimed'])
                ->pluck('desk_code')
                ->sort()
                ->values()
                ->all();
        }

        return [
            'id' => $ticket->id,
            'desk_code' => $ticket->desk_code,
            'desk_row' => $ticket->desk_row,
            'desk_col' => $ticket->desk_col,
            'student_id' => $ticket->student_id,
            'student_name' => $ticket->student?->name,
            'student_nim' => $ticket->student?->identifier,
            'module' => $ticket->module,
            'error_log' => $ticket->error_log,
            'socratic_hint' => $ticket->socratic_hint,
            'hint_source' => $ticket->hint_source,
            'status' => $ticket->status,
            'cluster_id' => $ticket->cluster_id,
            'cluster_label' => $ticket->cluster?->label,
            'cluster_desk_codes' => $clusterDeskCodes,
            'cluster_similarity' => $ticket->cluster ? (float) $ticket->cluster->avg_similarity : null,
            'claimed_by_name' => $ticket->claimedBy?->name,
            'wait_minutes' => $this->waitMinutes($ticket),
            'hint_seconds_left' => $secondsLeft,
            'hint_expires_at' => $ticket->hint_expires_at?->toIso8601String(),
            'queued_at' => $ticket->queued_at?->toIso8601String(),
            'claimed_at' => $ticket->claimed_at?->toIso8601String(),
        ];
    }

    public function serializeStudentTicket(Ticket $ticket): array
    {
        $data = $this->serializeTicket($ticket);
        unset($data['student_name'], $data['student_nim']);
        return $data;
    }

    private function waitMinutes(Ticket $ticket): int
    {
        $since = $ticket->queued_at ?? $ticket->created_at;
        if (!$since) {
            return 0;
        }
        return max(0, (int) floor($since->diffInSeconds(now()) / 60));
    }
}
