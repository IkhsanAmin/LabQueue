<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DeskCheckinRequest extends Model
{
    protected $table = 'desk_checkin_requests';

    protected $fillable = [
        'desk_code',
        'desk_row',
        'desk_col',
        'student_nim',
        'student_name',
        'status',
        'approved_by_id',
    ];

    protected function casts(): array
    {
        return [
            'desk_row' => 'integer',
            'desk_col' => 'integer',
        ];
    }

    public function approvedBy(): BelongsTo
    {
        return $this->belongsTo(LabUser::class, 'approved_by_id');
    }
}
