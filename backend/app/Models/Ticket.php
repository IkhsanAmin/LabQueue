<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Ticket extends Model
{
    protected $fillable = [
        'student_id',
        'desk_code',
        'desk_row',
        'desk_col',
        'module',
        'error_log',
        'socratic_hint',
        'hint_source',
        'status',
        'embedding',
        'cluster_id',
        'claimed_by_id',
        'hint_expires_at',
        'queued_at',
        'claimed_at',
        'resolved_at',
    ];

    protected function casts(): array
    {
        return [
            'desk_row' => 'integer',
            'desk_col' => 'integer',
            'embedding' => 'array',
            'hint_expires_at' => 'datetime',
            'queued_at' => 'datetime',
            'claimed_at' => 'datetime',
            'resolved_at' => 'datetime',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(LabUser::class, 'student_id');
    }

    public function cluster(): BelongsTo
    {
        return $this->belongsTo(Cluster::class);
    }

    public function claimedBy(): BelongsTo
    {
        return $this->belongsTo(LabUser::class, 'claimed_by_id');
    }
}
