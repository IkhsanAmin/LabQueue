<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class LabUser extends Model
{
    protected $table = 'lab_users';

    protected $fillable = [
        'identifier',
        'name',
        'role',
        'password',
        'desk_code',
        'desk_row',
        'desk_col',
        'api_token',
        'bound_at',
    ];

    protected $hidden = [
        'password',
        'api_token',
    ];

    protected function casts(): array
    {
        return [
            'desk_row' => 'integer',
            'desk_col' => 'integer',
            'bound_at' => 'datetime',
        ];
    }

    public function tickets(): HasMany
    {
        return $this->hasMany(Ticket::class, 'student_id');
    }
}
