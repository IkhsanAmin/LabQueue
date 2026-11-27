<?php

namespace App\Services;

class DeskCoordinateService
{
    public const ROWS = ['A', 'B', 'C', 'D', 'E'];
    public const COLS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

    public static function parse(string $code): ?array
    {
        $normalized = strtoupper(trim($code));
        if (!preg_match('/^([A-E])(10|[1-9])$/', $normalized, $matches)) {
            return null;
        }

        $rowIndex = array_search($matches[1], self::ROWS, true);
        if ($rowIndex === false) {
            return null;
        }

        return [
            'desk_code' => $normalized,
            'row' => $rowIndex + 1,
            'col' => (int) $matches[2],
        ];
    }

    public static function manhattanDistance(int $r1, int $c1, int $r2, int $c2): int
    {
        return abs($r1 - $r2) + abs($c1 - $c2);
    }
}
