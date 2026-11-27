<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class LabStateUpdated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public array $meta;

    public function __construct(?array $snapshot = null)
    {
        $this->meta = [
            'updated_at' => $snapshot['updated_at'] ?? now()->toIso8601String(),
            'stats' => $snapshot['stats'] ?? null,
        ];
    }

    public function broadcastOn(): array
    {
        return [new Channel('lab-session')];
    }

    public function broadcastAs(): string
    {
        return 'lab.updated';
    }

    public function broadcastWith(): array
    {
        return $this->meta;
    }
}
