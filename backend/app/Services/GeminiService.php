<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Throwable;

class GeminiService
{
    public function isConfigured(): bool
    {
        return trim((string) config('services.gemini.key', '')) !== '';
    }

    public function generateSocraticHint(string $module, string $errorLog, bool $simulateTimeout = false): array
    {
        if ($simulateTimeout) {
            return [
                'timed_out' => true,
                'hint' => null,
                'source' => 'timeout-bypass',
            ];
        }

        $apiKey = trim((string) config('services.gemini.key', ''));
        if ($apiKey === '') {
            return [
                'timed_out' => false,
                'hint' => $this->localSocraticHint($module, $errorLog),
                'source' => 'local-fallback',
            ];
        }

        $systemPrompt = 'You are a Socratic Triage Agent for a university programming lab (C++, PHP/SQL, Linux). '
            . 'STRICT RULE: NEVER provide fixed code snippets or direct answers. '
            . 'Return exactly ONE concise logical guiding question in clear English (maximum 2 sentences) '
            . 'that leads the student to inspect the root cause themselves.';

        $userPrompt = "Module: {$module}\nError Log:\n{$errorLog}";

        try {
            $response = Http::timeout(3.8)
                ->connectTimeout(2.0)
                ->post(
                    "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key={$apiKey}",
                    [
                        'systemInstruction' => [
                            'parts' => [['text' => $systemPrompt]],
                        ],
                        'contents' => [
                            ['parts' => [['text' => $userPrompt]]],
                        ],
                        'generationConfig' => [
                            'temperature' => 0.3,
                            'maxOutputTokens' => 140,
                        ],
                    ]
                );

            if ($response->successful()) {
                $text = trim((string) data_get($response->json(), 'candidates.0.content.parts.0.text', ''));
                if ($text !== '') {
                    return [
                        'timed_out' => false,
                        'hint' => $text,
                        'source' => 'gemini-3.5-flash-lite',
                    ];
                }
            }
        } catch (Throwable) {
            // Strict <4s SLA: fall through to timeout-bypass
        }

        return [
            'timed_out' => true,
            'hint' => null,
            'source' => 'timeout-bypass',
        ];
    }

    public function generateEmbedding(string $module, string $errorLog): array
    {
        $apiKey = trim((string) config('services.gemini.key', ''));
        $text = "Module: {$module}\n{$errorLog}";

        if ($apiKey !== '') {
            foreach (['text-embedding-02', 'gemini-embedding-001'] as $model) {
                try {
                    $payload = [
                        'content' => [
                            'parts' => [['text' => $text]],
                        ],
                    ];
                    if ($model === 'gemini-embedding-001') {
                        $payload['outputDimensionality'] = 256;
                    }

                    $response = Http::timeout(3.5)
                        ->connectTimeout(2.0)
                        ->post(
                            "https://generativelanguage.googleapis.com/v1beta/models/{$model}:embedContent?key={$apiKey}",
                            $payload
                        );

                    if ($response->successful()) {
                        $values = data_get($response->json(), 'embedding.values');
                        if (is_array($values) && count($values) > 0) {
                            return [
                                'vector' => array_map('floatval', $values),
                                'source' => $model,
                            ];
                        }
                    }
                } catch (Throwable) {
                    // Try next fallback
                }
            }
        }

        return [
            'vector' => $this->localSemanticVector($module, $errorLog),
            'source' => 'local-embedding',
        ];
    }

    public function localSocraticHint(string $module, string $errorLog): string
    {
        $lower = strtolower($errorLog);

        if (str_contains($lower, '1045') || str_contains($lower, 'access denied')) {
            return "Error 1045 means MySQL rejected the PDO credentials. Have you checked whether your local XAMPP 'root' account expects an empty password (\"\") instead of a custom string?";
        }

        if (str_contains($lower, "expected ';'") || str_contains($lower, "before 'return'")) {
            return 'Inspect the line immediately before the compiler error in your C++ file. Which statement terminator is missing at the end of that line?';
        }

        if (str_contains($lower, 'segmentation fault') || str_contains($lower, 'null')) {
            return 'If the linked list or pointer is empty (NULL), what happens when your program accesses ->next before verifying that the pointer itself is not NULL?';
        }

        if (str_contains($lower, 'chmod') || str_contains($lower, 'operation not permitted')) {
            return "Check the file owner column in 'ls -la'. Since the file is owned by 'root', why does Linux prevent a standard user from changing its permissions directly?";
        }

        return "Inspect the first line number and error message in your {$module} log. Which configuration value, punctuation token, or variable differs from what the runtime expects?";
    }

    public function localSemanticVector(string $module, string $errorLog): array
    {
        $t = strtolower($module . ' ' . $errorLog);

        $raw = [
            // MySQL auth 1045 cluster signatures (0-4)
            preg_match('/1045|access denied/', $t) ? 1.6 : 0.0,
            preg_match('/root@localhost|using password|pdoexception|sqlstate/', $t) ? 1.4 : 0.0,
            preg_match('/mysql|pdo|dbname|db_connect|db\.php/', $t) ? 1.0 : 0.0,
            preg_match('/xampp|3306|port/', $t) ? 0.5 : 0.0,
            preg_match('/syntax error|unknown database|1049|42s02|table .* doesn\'t exist/', $t) ? 1.3 : 0.0,

            // C++ syntax & pointer signatures (5-9)
            preg_match('/expected \';\'|semicolon|before \'return\'/', $t) ? 1.6 : 0.0,
            preg_match('/g\+\+|\.cpp|int main|std::/', $t) ? 0.9 : 0.0,
            preg_match('/segmentation fault|segfault|core dumped|nullptr|null/', $t) ? 1.5 : 0.0,
            preg_match('/pointer|->next|linked list|node/', $t) ? 1.1 : 0.0,
            preg_match('/undefined reference|linker|ld returned/', $t) ? 1.3 : 0.0,

            // Linux permission & shell signatures (10-14)
            preg_match('/chmod|operation not permitted|permission denied/', $t) ? 1.6 : 0.0,
            preg_match('/root|www-data|sudo|chown|ls -la/', $t) ? 1.2 : 0.0,
            preg_match('/\/var\/www|deploy.*\.sh|\.sh\b/', $t) ? 0.8 : 0.0,
            preg_match('/command not found|no such file or directory/', $t) ? 1.3 : 0.0,
            preg_match('/systemctl|service|nginx|apache2/', $t) ? 1.0 : 0.0,

            // Module dimensions (15-17)
            $module === 'PHP/SQL' ? 0.8 : 0.0,
            $module === 'C++' ? 0.8 : 0.0,
            $module === 'Linux' ? 0.8 : 0.0,
        ];

        $norm = 0.0;
        foreach ($raw as $v) {
            $norm += $v * $v;
        }
        $mag = sqrt($norm);
        if ($mag <= 0.0) {
            return array_fill(0, count($raw), 0.0);
        }

        return array_map(fn (float $v) => round($v / $mag, 6), $raw);
    }
}
