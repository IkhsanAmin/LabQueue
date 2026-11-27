<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DeskController;
use App\Http\Controllers\Api\TaController;
use App\Http\Controllers\Api\TicketController;
use App\Http\Middleware\ResolveLabToken;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok', 'service' => 'labqueue-mvp']));

// Role-separated Authentication
Route::post('/auth/student/login', [AuthController::class, 'studentLogin']);
Route::post('/auth/staff/login', [AuthController::class, 'staffLogin']);

// Public LAN Lab PC Pairing & No-Phone Check-In Request Routes
Route::get('/pc/{code}/status', [DeskController::class, 'pcStatus']);
Route::post('/pc/{code}/manual-checkin-request', [DeskController::class, 'requestManualCheckin']);
Route::post('/pc/{code}/manual-checkin-cancel', [DeskController::class, 'cancelManualCheckin']);

// Strictly Student-only Routes
Route::middleware(ResolveLabToken::class . ':student')->prefix('student')->group(function () {
    Route::get('/me', [AuthController::class, 'studentMe']);
    Route::post('/desks/bind', [DeskController::class, 'bind']);
    Route::post('/desks/unbind', [DeskController::class, 'unbind']);
    Route::post('/tickets', [TicketController::class, 'store']);
    Route::post('/tickets/{ticket}/self-resolve', [TicketController::class, 'selfResolve']);
    Route::post('/tickets/{ticket}/join-queue', [TicketController::class, 'joinQueue']);
});

// Strictly Staff / TA-only Routes
Route::middleware(ResolveLabToken::class . ':ta')->prefix('ta')->group(function () {
    Route::get('/me', [AuthController::class, 'staffMe']);
    Route::get('/lab-map', [TaController::class, 'labMap']);
    Route::post('/checkin-requests/{checkinRequest}/approve', [TaController::class, 'approveCheckinRequest']);
    Route::post('/checkin-requests/{checkinRequest}/decline', [TaController::class, 'declineCheckinRequest']);
    Route::post('/clusters/{cluster}/claim', [TaController::class, 'claimCluster']);
    Route::post('/clusters/{cluster}/resolve', [TaController::class, 'resolveCluster']);
    Route::post('/tickets/{ticket}/claim', [TaController::class, 'claimTicket']);
    Route::post('/tickets/{ticket}/resolve', [TaController::class, 'resolveTicket']);
    Route::post('/session/reset', [TaController::class, 'resetSession']);
});
