<?php

namespace App\Http\Middleware;

use App\Models\LabUser;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ResolveLabToken
{
    public function handle(Request $request, Closure $next, ?string $requiredRole = null): Response
    {
        $token = $request->bearerToken();
        if (!$token) {
            return response()->json(['message' => 'Authentication token required.'], 401);
        }

        $user = LabUser::query()->where('api_token', $token)->first();
        if (!$user) {
            return response()->json(['message' => 'Invalid or expired session token.'], 401);
        }

        if ($requiredRole !== null && $user->role !== $requiredRole) {
            return response()->json(['message' => "Forbidden: {$requiredRole} role required."], 403);
        }

        $request->attributes->set('lab_user', $user);

        return $next($request);
    }
}
