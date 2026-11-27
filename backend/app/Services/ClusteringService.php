<?php

namespace App\Services;

use App\Models\Cluster;
use App\Models\Ticket;
use Illuminate\Support\Facades\DB;

class ClusteringService
{
    public const MAX_MANHATTAN = 2;
    public const MIN_COSINE = 0.80;

    public function __construct(private readonly GeminiService $gemini)
    {
    }

    public function recomputeActiveClusters(): void
    {
        DB::transaction(function () {
            $activeTickets = Ticket::query()
                ->whereIn('status', ['queued', 'claimed'])
                ->orderBy('queued_at')
                ->orderBy('id')
                ->get();

            if ($activeTickets->isEmpty()) {
                Ticket::query()->whereNotNull('cluster_id')->update(['cluster_id' => null]);
                Cluster::query()->delete();
                return;
            }

            // Ensure all active queued/claimed tickets have compatible embedding dimensions
            $targetDimension = null;
            $latestWithEmbedding = $activeTickets->last(fn (Ticket $t) => is_array($t->embedding) && count($t->embedding) > 0);
            if ($latestWithEmbedding) {
                $targetDimension = count($latestWithEmbedding->embedding);
            }

            foreach ($activeTickets as $ticket) {
                $vec = $ticket->embedding;
                if (!is_array($vec) || count($vec) === 0 || ($targetDimension !== null && count($vec) !== $targetDimension)) {
                    $result = $this->gemini->generateEmbedding($ticket->module, $ticket->error_log);
                    $ticket->embedding = $result['vector'];
                    $ticket->save();
                }
            }

            // Clear current cluster links before recomputing clean connected components
            Ticket::query()->whereIn('id', $activeTickets->pluck('id'))->update(['cluster_id' => null]);
            Cluster::query()->delete();

            $count = $activeTickets->count();
            $items = $activeTickets->values()->all();
            $visited = [];
            $clusterNumber = 1;

            for ($i = 0; $i < $count; $i++) {
                if (isset($visited[$i])) {
                    continue;
                }

                $visited[$i] = true;
                $groupIndices = [$i];
                $queue = [$i];
                $pairSims = [];

                while (!empty($queue)) {
                    $currIdx = array_shift($queue);
                    /** @var Ticket $curr */
                    $curr = $items[$currIdx];

                    for ($j = 0; $j < $count; $j++) {
                        if (isset($visited[$j])) {
                            continue;
                        }

                        /** @var Ticket $cand */
                        $cand = $items[$j];
                        $dist = DeskCoordinateService::manhattanDistance(
                            $curr->desk_row,
                            $curr->desk_col,
                            $cand->desk_row,
                            $cand->desk_col
                        );

                        if ($dist > self::MAX_MANHATTAN) {
                            continue;
                        }

                        $sim = $this->cosineSimilarity($curr->embedding ?? [], $cand->embedding ?? []);
                        if ($sim >= self::MIN_COSINE) {
                            $visited[$j] = true;
                            $groupIndices[] = $j;
                            $queue[] = $j;
                            $pairSims[] = $sim;
                        }
                    }
                }

                if (count($groupIndices) >= 2) {
                    $groupTickets = array_map(fn (int $idx) => $items[$idx], $groupIndices);
                    $allClaimed = collect($groupTickets)->every(fn (Ticket $t) => $t->status === 'claimed');
                    $claimedById = collect($groupTickets)->first(fn (Ticket $t) => $t->claimed_by_id !== null)?->claimed_by_id;

                    $avgSim = count($pairSims) > 0
                        ? round(array_sum($pairSims) / count($pairSims), 4)
                        : 0.9000;

                    $cluster = Cluster::query()->create([
                        'label' => 'Cluster #' . $clusterNumber,
                        'module' => $groupTickets[0]->module,
                        'avg_similarity' => min(0.9999, max(0.8000, $avgSim)),
                        'status' => $allClaimed ? 'claimed' : 'queued',
                        'claimed_by_id' => $allClaimed ? $claimedById : null,
                    ]);

                    Ticket::query()
                        ->whereIn('id', collect($groupTickets)->pluck('id'))
                        ->update(['cluster_id' => $cluster->id]);

                    $clusterNumber++;
                }
            }
        });
    }

    public function cosineSimilarity(array $vecA, array $vecB): float
    {
        $len = min(count($vecA), count($vecB));
        if ($len === 0 || count($vecA) !== count($vecB)) {
            return 0.0;
        }

        $dot = 0.0;
        $magA = 0.0;
        $magB = 0.0;

        for ($i = 0; $i < $len; $i++) {
            $a = (float) $vecA[$i];
            $b = (float) $vecB[$i];
            $dot += $a * $b;
            $magA += $a * $a;
            $magB += $b * $b;
        }

        if ($magA <= 0.0 || $magB <= 0.0) {
            return 0.0;
        }

        return $dot / (sqrt($magA) * sqrt($magB));
    }
}
