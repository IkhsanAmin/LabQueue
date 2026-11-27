<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LabUser;
use App\Models\Ticket;
use App\Services\LabSnapshotService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function studentLogin(Request $request, LabSnapshotService $snapshots): JsonResponse
    {
        $validated = $request->validate([
            'nim' => ['required', 'string', 'max:40'],
            'name' => ['nullable', 'string', 'max:80'],
        ]);

        $nim = trim($validated['nim']);
        $user = LabUser::query()->where('identifier', $nim)->first();

        if ($user && $user->role !== 'student') {
            return response()->json([
                'message' => 'Akun ini terdaftar sebagai Staf/Asisten Lab. Silakan masuk melalui portal asisten (/staff/login).',
            ], 403);
        }

        if (!$user) {
            $user = LabUser::query()->create([
                'identifier' => $nim,
                'name' => trim($validated['name'] ?? '') ?: "Mahasiswa {$nim}",
                'role' => 'student',
                'api_token' => Str::random(48),
            ]);
        } else {
            if (!empty($validated['name'])) {
                $user->name = trim($validated['name']);
            }
            if (!$user->api_token) {
                $user->api_token = Str::random(48);
            }
            $user->save();
        }

        return response()->json([
            'token' => $user->api_token,
            'user' => $this->serializeUser($user),
            'active_ticket' => $this->activeTicketFor($user, $snapshots),
        ]);
    }

    public function staffLogin(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:40'],
            'password' => ['required', 'string', 'max:120'],
        ]);

        $code = strtoupper(trim($validated['code']));
        $user = LabUser::query()
            ->where('identifier', $code)
            ->where('role', 'ta')
            ->first();

        if (!$user || !$user->password || !Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'message' => 'Kode asisten atau password tidak valid.',
            ], 401);
        }

        if (!$user->api_token) {
            $user->api_token = Str::random(48);
            $user->save();
        }

        return response()->json([
            'token' => $user->api_token,
            'user' => $this->serializeUser($user),
        ]);
    }

    public function studentMe(Request $request, LabSnapshotService $snapshots): JsonResponse
    {
        /** @var LabUser $user */
        $user = $request->attributes->get('lab_user');
        $user->refresh();

        return response()->json([
            'user' => $this->serializeUser($user),
            'active_ticket' => $this->activeTicketFor($user, $snapshots),
        ]);
    }

    public function staffMe(Request $request): JsonResponse
    {
        /** @var LabUser $user */
        $user = $request->attributes->get('lab_user');
        $user->refresh();

        return response()->json([
            'user' => $this->serializeUser($user),
        ]);
    }

    private function serializeUser(LabUser $user): array
    {
        return [
            'id' => $user->id,
            'identifier' => $user->identifier,
            'name' => $user->name,
            'role' => $user->role,
            'desk_code' => $user->desk_code,
            'desk_row' => $user->desk_row,
            'desk_col' => $user->desk_col,
            'bound_at' => $user->bound_at?->toIso8601String(),
        ];
    }

    private function activeTicketFor(LabUser $user, LabSnapshotService $snapshots): ?array
    {
        $ticket = Ticket::query()
            ->where('student_id', $user->id)
            ->whereIn('status', ['hinting', 'queued', 'claimed'])
            ->latest('id')
            ->first();

        return $ticket ? $snapshots->serializeStudentTicket($ticket) : null;
    }
}
