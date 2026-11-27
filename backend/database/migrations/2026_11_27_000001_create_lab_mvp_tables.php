<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lab_users', function (Blueprint $table) {
            $table->id();
            $table->string('identifier')->unique();
            $table->string('name');
            $table->string('role', 20)->default('student'); // student | ta
            $table->string('password')->nullable();
            $table->string('desk_code', 10)->nullable()->index();
            $table->unsignedTinyInteger('desk_row')->nullable();
            $table->unsignedTinyInteger('desk_col')->nullable();
            $table->string('api_token', 64)->nullable()->unique();
            $table->timestamp('bound_at')->nullable();
            $table->timestamps();
        });

        Schema::create('clusters', function (Blueprint $table) {
            $table->id();
            $table->string('label', 50);
            $table->string('module', 40);
            $table->decimal('avg_similarity', 5, 4)->default(0.9000);
            $table->string('status', 20)->default('queued'); // queued | claimed
            $table->foreignId('claimed_by_id')->nullable()->constrained('lab_users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('tickets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('lab_users')->cascadeOnDelete();
            $table->string('desk_code', 10)->index();
            $table->unsignedTinyInteger('desk_row');
            $table->unsignedTinyInteger('desk_col');
            $table->string('module', 40);
            $table->text('error_log');
            $table->text('socratic_hint')->nullable();
            $table->string('hint_source', 40)->nullable();
            $table->string('status', 30)->default('hinting')->index(); // hinting | queued | claimed | resolved | self_resolved
            $table->json('embedding')->nullable();
            $table->foreignId('cluster_id')->nullable()->constrained('clusters')->nullOnDelete();
            $table->foreignId('claimed_by_id')->nullable()->constrained('lab_users')->nullOnDelete();
            $table->timestamp('hint_expires_at')->nullable();
            $table->timestamp('queued_at')->nullable();
            $table->timestamp('claimed_at')->nullable();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tickets');
        Schema::dropIfExists('clusters');
        Schema::dropIfExists('lab_users');
    }
};
