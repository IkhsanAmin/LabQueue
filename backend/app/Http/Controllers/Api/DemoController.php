<?php

namespace App\Http\Controllers\Api;

use App\Events\LabStateUpdated;
use App\Http\Controllers\Controller;
use App\Services\LabSnapshotService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Artisan;

class DemoController extends Controller
{
    public function reset(LabSnapshotService $snapshots): JsonResponse
    {
        Artisan::call('migrate:fresh', ['--seed' => true, '--force' => true]);

        $snapshot = $snapshots->build();
        broadcast(new LabStateUpdated($snapshot));

        return response()->json([
            'message' => 'Database MVP berhasil direset ke kondisi awal.',
            'snapshot' => $snapshot,
        ]);
    }
}
