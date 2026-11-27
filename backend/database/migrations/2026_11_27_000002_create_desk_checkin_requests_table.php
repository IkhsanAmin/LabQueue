<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('desk_checkin_requests', function (Blueprint $table) {
            $table->id();
            $table->string('desk_code', 10)->index();
            $table->unsignedTinyInteger('desk_row');
            $table->unsignedTinyInteger('desk_col');
            $table->string('student_nim', 64);
            $table->string('student_name', 120);
            $table->string('status', 20)->default('pending')->index(); // pending | approved | declined
            $table->foreignId('approved_by_id')->nullable()->constrained('lab_users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('desk_checkin_requests');
    }
};
