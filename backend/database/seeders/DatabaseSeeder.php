<?php

namespace Database\Seeders;

use App\Models\LabUser;
use App\Models\Ticket;
use App\Services\ClusteringService;
use App\Services\GeminiService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $gemini = app(GeminiService::class);
        $clustering = app(ClusteringService::class);

        // Staff / Teaching Assistant accounts (password protected)
        LabUser::query()->create([
            'identifier' => 'TA-01',
            'name' => 'M. Arkian Wibowo',
            'role' => 'ta',
            'password' => Hash::make('labta2026'),
            'api_token' => 'staff-token-ta01',
        ]);

        LabUser::query()->create([
            'identifier' => 'TA-02',
            'name' => 'Syahtri Diva',
            'role' => 'ta',
            'password' => Hash::make('labta2026'),
            'api_token' => 'staff-token-ta02',
        ]);

        // Unbound student ready to check in via QR /desk/B4
        LabUser::query()->create([
            'identifier' => '24.12.019',
            'name' => 'Budi Santoso',
            'role' => 'student',
            'api_token' => 'student-token-budi',
        ]);

        // Seated classmates forming initial lab floor state
        $kevin = LabUser::query()->create([
            'identifier' => '24.12.025',
            'name' => 'Kevin H.',
            'role' => 'student',
            'desk_code' => 'B5',
            'desk_row' => 2,
            'desk_col' => 5,
            'api_token' => Str::random(32),
            'bound_at' => now()->subMinutes(20),
        ]);

        $anisa = LabUser::query()->create([
            'identifier' => '24.12.033',
            'name' => 'Anisa F.',
            'role' => 'student',
            'desk_code' => 'C4',
            'desk_row' => 3,
            'desk_col' => 4,
            'api_token' => Str::random(32),
            'bound_at' => now()->subMinutes(18),
        ]);

        $fajar = LabUser::query()->create([
            'identifier' => '24.12.048',
            'name' => 'Fajar Nugroho',
            'role' => 'student',
            'desk_code' => 'E9',
            'desk_row' => 5,
            'desk_col' => 9,
            'api_token' => Str::random(32),
            'bound_at' => now()->subMinutes(15),
        ]);

        $nadia = LabUser::query()->create([
            'identifier' => '24.12.022',
            'name' => 'Nadia Putri',
            'role' => 'student',
            'desk_code' => 'A4',
            'desk_row' => 1,
            'desk_col' => 4,
            'api_token' => Str::random(32),
            'bound_at' => now()->subMinutes(12),
        ]);

        $raka = LabUser::query()->create([
            'identifier' => '24.12.005',
            'name' => 'Raka Pratama',
            'role' => 'student',
            'desk_code' => 'A1',
            'desk_row' => 1,
            'desk_col' => 1,
            'api_token' => Str::random(32),
            'bound_at' => now()->subMinutes(25),
        ]);

        $siti = LabUser::query()->create([
            'identifier' => '24.12.004',
            'name' => 'Siti Rahmawati',
            'role' => 'student',
            'desk_code' => 'A2',
            'desk_row' => 1,
            'desk_col' => 2,
            'api_token' => Str::random(32),
            'bound_at' => now()->subMinutes(24),
        ]);

        $kevinLog = "PDOException: SQLSTATE[HY000] [1045] Access denied for user 'root'@'localhost' (using password: YES) in db_connect.php:8";
        Ticket::query()->create([
            'student_id' => $kevin->id,
            'desk_code' => 'B5',
            'desk_row' => 2,
            'desk_col' => 5,
            'module' => 'PHP/SQL',
            'error_log' => $kevinLog,
            'socratic_hint' => $gemini->localSocraticHint('PHP/SQL', $kevinLog),
            'hint_source' => 'local-fallback',
            'status' => 'queued',
            'embedding' => $gemini->localSemanticVector('PHP/SQL', $kevinLog),
            'queued_at' => now()->subMinutes(4),
        ]);

        $anisaLog = "Fatal error: SQLSTATE[HY000] [1045] Access denied for user 'root'@'localhost' when connecting to database 'si_lab'";
        Ticket::query()->create([
            'student_id' => $anisa->id,
            'desk_code' => 'C4',
            'desk_row' => 3,
            'desk_col' => 4,
            'module' => 'PHP/SQL',
            'error_log' => $anisaLog,
            'socratic_hint' => $gemini->localSocraticHint('PHP/SQL', $anisaLog),
            'hint_source' => 'local-fallback',
            'status' => 'queued',
            'embedding' => $gemini->localSemanticVector('PHP/SQL', $anisaLog),
            'queued_at' => now()->subMinutes(3),
        ]);

        $fajarLog = "chmod: changing permissions of '/var/www/html/deploy.sh': Operation not permitted (owned by root:www-data)";
        Ticket::query()->create([
            'student_id' => $fajar->id,
            'desk_code' => 'E9',
            'desk_row' => 5,
            'desk_col' => 9,
            'module' => 'Linux',
            'error_log' => $fajarLog,
            'socratic_hint' => $gemini->localSocraticHint('Linux', $fajarLog),
            'hint_source' => 'local-fallback',
            'status' => 'queued',
            'embedding' => $gemini->localSemanticVector('Linux', $fajarLog),
            'queued_at' => now()->subMinutes(6),
        ]);

        $nadiaLog = "Segmentation fault (core dumped) while traversing while(curr->next != NULL) on empty list";
        Ticket::query()->create([
            'student_id' => $nadia->id,
            'desk_code' => 'A4',
            'desk_row' => 1,
            'desk_col' => 4,
            'module' => 'C++',
            'error_log' => $nadiaLog,
            'socratic_hint' => $gemini->localSocraticHint('C++', $nadiaLog),
            'hint_source' => 'local-fallback',
            'status' => 'hinting',
            'hint_expires_at' => now()->addSeconds(45),
        ]);

        foreach ([$raka, $siti, $raka] as $idx => $student) {
            Ticket::query()->create([
                'student_id' => $student->id,
                'desk_code' => $student->desk_code,
                'desk_row' => $student->desk_row,
                'desk_col' => $student->desk_col,
                'module' => $idx === 1 ? 'PHP/SQL' : 'C++',
                'error_log' => "main.cpp:24:5: error: expected ';' before 'return'",
                'socratic_hint' => 'Perhatikan baris sebelum return 0;',
                'hint_source' => 'local-fallback',
                'status' => 'self_resolved',
                'resolved_at' => now()->subMinutes(10 - $idx),
            ]);
        }

        $clustering->recomputeActiveClusters();
    }
}
