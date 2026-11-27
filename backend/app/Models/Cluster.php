<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Cluster extends Model
{
    protected $fillable = [
        'label',
        'module',
        'avg_similarity',
        'status',
        'claimed_by_id',
    ];

    protected function casts(): array
    {
        return [
            'avg_similarity' => 'float',
        ];
    }

    public function tickets(): HasMany
    {
        return $this->hasMany(Ticket::class);
    }

    public function claimedBy(): BelongsTo
    {
        return $this->belongsTo(LabUser::class, 'claimed_by_id');
    }
}
