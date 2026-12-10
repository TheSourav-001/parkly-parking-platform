<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Services\AuditLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AdminProfileController extends Controller
{
    public function show(Request $request)
    {
        $user = $request->user();
        $recentActions = AuditLog::where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->limit(5)
            ->get();

        return response()->json([
            'success' => true,
            'data' => [
                'user' => $user,
                'recent_actions' => $recentActions,
            ],
        ]);
    }

    public function update(Request $request)
    {
        $user = $request->user();
        $oldValues = $user->only(['name', 'email', 'phone']);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email,' . $user->id,
            'phone' => 'nullable|string|max:30',
        ]);

        $user->update($validated);

        AuditLogService::record(
            $request,
            'admin.profile_update',
            'User',
            $user->id,
            $oldValues,
            $user->only(['name', 'email', 'phone'])
        );

        return response()->json([
            'success' => true,
            'message' => 'Admin profile updated.',
            'data' => $user->fresh(),
        ]);
    }

    public function updatePassword(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'current_password' => 'required|string',
            'password' => 'required|string|min:8|confirmed',
        ]);

        if (!Hash::check($validated['current_password'], $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Current password is incorrect.',
            ], 422);
        }

        $user->password = $validated['password'];
        $user->save();

        AuditLogService::record(
            $request,
            'admin.password_change',
            'User',
            $user->id,
            null,
            ['password_changed' => true]
        );

        return response()->json([
            'success' => true,
            'message' => 'Password updated successfully.',
        ]);
    }
}
