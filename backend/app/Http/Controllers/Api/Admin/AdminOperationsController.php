<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminNotification;
use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\ContactMessage;
use App\Models\FacilityAvailability;
use App\Models\NewsletterSubscriber;
use App\Models\OperatorEnquiry;
use App\Models\ParkingFacility;
use App\Models\Payment;
use App\Models\Review;
use App\Models\User;
use App\Services\AuditLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class AdminOperationsController extends Controller
{
    // --- Bookings ---
    public function bookings(Request $request)
    {
        $query = Booking::with([
            'user:id,name,email,phone',
            'parkingFacility:id,name,address_text',
            'vehicleType:id,name',
            'payments',
            'invoice',
        ]);

        if ($status = $request->query('status')) {
            $query->where('booking_status', $status);
        }
        if ($facilityId = $request->query('facility_id')) {
            $query->where('parking_facility_id', $facilityId);
        }
        if ($date = $request->query('date')) {
            $query->whereDate('created_at', $date);
        }
        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('booking_reference', 'like', "%{$search}%")
                    ->orWhereHas('user', fn ($u) => $u->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
            });
        }

        return response()->json([
            'success' => true,
            'data' => $query->latest()->paginate((int) $request->query('per_page', 15)),
        ]);
    }

    public function updateBookingStatus(Request $request, $id)
    {
        $booking = Booking::findOrFail($id);
        $validated = $request->validate([
            'status' => 'required|in:pending,confirmed,checked_in,completed,cancelled',
        ]);

        $oldStatus = $booking->booking_status;
        $newStatus = $validated['status'];

        DB::transaction(function () use ($booking, $oldStatus, $newStatus) {
            $booking->booking_status = $newStatus;
            $booking->save();

            // Auto-restore slot if cancelling an active/confirmed booking
            if ($newStatus === 'cancelled' && in_array($oldStatus, ['confirmed', 'checked_in'], true)) {
                $avail = FacilityAvailability::where('parking_facility_id', $booking->parking_facility_id)
                    ->where('vehicle_type_id', $booking->vehicle_type_id)
                    ->first();
                if ($avail && $avail->available_slots < $avail->total_capacity) {
                    $avail->increment('available_slots');
                }
            }
        });

        AuditLogService::record(
            $request,
            'booking.status_update',
            'Booking',
            $booking->id,
            ['status' => $oldStatus],
            ['status' => $newStatus]
        );

        return response()->json([
            'success' => true,
            'message' => 'Booking status updated.',
            'data' => $booking->fresh(['user:id,name,email', 'parkingFacility:id,name', 'vehicleType:id,name', 'payments']),
        ]);
    }

    // --- Payments ---
    public function payments(Request $request)
    {
        $query = Payment::with(['booking:id,booking_reference,user_id,parking_facility_id', 'booking.user:id,name,email', 'booking.parkingFacility:id,name', 'booking.invoice']);

        if ($status = $request->query('status')) {
            $query->where('payment_status', $status);
        }
        if ($method = $request->query('method')) {
            $query->where('payment_method', $method);
        }
        if ($search = $request->query('search')) {
            $query->where('gateway_transaction_id', 'like', "%{$search}%");
        }

        return response()->json([
            'success' => true,
            'data' => $query->latest()->paginate((int) $request->query('per_page', 15)),
        ]);
    }

    // --- Users ---
    public function users(Request $request)
    {
        $query = User::withCount('bookings');

        if ($role = $request->query('role')) {
            $query->where('role', $role);
        }
        if ($request->filled('is_active')) {
            $query->where('is_active', filter_var($request->query('is_active'), FILTER_VALIDATE_BOOLEAN));
        }
        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        return response()->json([
            'success' => true,
            'data' => $query->latest()->paginate((int) $request->query('per_page', 15)),
        ]);
    }

    public function updateUserRole(Request $request, $id)
    {
        $user = User::findOrFail($id);
        $validated = $request->validate([
            'role' => 'required|in:driver,operator,admin',
        ]);

        // Self-Lockout Prevention Policy
        if ($request->user()->id === $user->id && $validated['role'] !== 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'Self-lockout prevented: you cannot demote your own admin role.',
            ], 422);
        }

        // Last Active Admin Protection
        if ($user->role === 'admin' && $validated['role'] !== 'admin') {
            $activeAdminCount = User::where('role', 'admin')->where('is_active', true)->count();
            if ($activeAdminCount <= 1) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot demote the last active administrator.',
                ], 422);
            }
        }

        $old = ['role' => $user->role];
        $user->role = $validated['role'];
        $user->save();

        AuditLogService::record($request, 'user.role_update', 'User', $user->id, $old, ['role' => $user->role]);

        return response()->json([
            'success' => true,
            'message' => 'User role updated.',
            'data' => $user,
        ]);
    }

    public function toggleUserStatus(Request $request, $id)
    {
        $user = User::findOrFail($id);

        // Self-Lockout Prevention Policy
        if ($request->user()->id === $user->id && $user->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Self-lockout prevented: you cannot suspend your own account.',
            ], 422);
        }

        // Last Active Admin Protection
        if ($user->role === 'admin' && $user->is_active) {
            $activeAdminCount = User::where('role', 'admin')->where('is_active', true)->count();
            if ($activeAdminCount <= 1) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot suspend the last active administrator.',
                ], 422);
            }
        }

        $old = ['is_active' => $user->is_active];
        $user->is_active = !$user->is_active;
        $user->save();

        AuditLogService::record(
            $request,
            $user->is_active ? 'user.activate' : 'user.suspend',
            'User',
            $user->id,
            $old,
            ['is_active' => $user->is_active]
        );

        return response()->json([
            'success' => true,
            'message' => $user->is_active ? 'User activated.' : 'User suspended.',
            'data' => $user,
        ]);
    }

    // --- Operator Enquiries ---
    public function enquiries(Request $request)
    {
        $query = OperatorEnquiry::query();
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        return response()->json([
            'success' => true,
            'data' => $query->latest()->paginate((int) $request->query('per_page', 15)),
        ]);
    }

    public function updateEnquiry(Request $request, $id)
    {
        $enquiry = OperatorEnquiry::findOrFail($id);
        $validated = $request->validate([
            'status' => 'required|in:pending,approved,rejected',
            'notes' => 'nullable|string|max:1000',
        ]);

        $old = ['status' => $enquiry->status, 'notes' => $enquiry->notes];

        \Illuminate\Support\Facades\DB::transaction(function () use ($enquiry, $validated) {
            $enquiry->status = $validated['status'];
            if (array_key_exists('notes', $validated)) {
                $enquiry->notes = $validated['notes'];
            }
            $enquiry->save();

            $matchingUser = User::where('email', $enquiry->email)->first();

            if ($validated['status'] === 'approved') {
                if (!$matchingUser) {
                    $matchingUser = User::create([
                        'name' => $enquiry->contact_name ?? $enquiry->facility_name ?? 'Parkly Operator',
                        'email' => $enquiry->email,
                        'phone' => $enquiry->phone ?? null,
                        'password' => \Illuminate\Support\Facades\Hash::make(\Illuminate\Support\Str::random(24)),
                        'role' => 'operator',
                        'is_active' => true,
                    ]);
                } elseif ($matchingUser->role !== 'admin') {
                    $matchingUser->role = 'operator';
                    $matchingUser->is_active = true;
                    $matchingUser->save();
                }

                AdminNotification::create([
                    'recipient_user_id' => $matchingUser->id,
                    'type' => 'operator_approved',
                    'title' => 'Operator Application Approved',
                    'message' => "Your operator enquiry for {$enquiry->facility_name} has been approved.",
                ]);
            } elseif ($validated['status'] === 'rejected' && $matchingUser) {
                $reason = $validated['notes'] ? " Reason: {$validated['notes']}" : '';
                AdminNotification::create([
                    'recipient_user_id' => $matchingUser->id,
                    'type' => 'operator_rejected',
                    'title' => 'Operator Application Update',
                    'message' => "Your operator enquiry for {$enquiry->facility_name} was not approved.{$reason}",
                ]);
            }
        });

        AuditLogService::record($request, "enquiry.{$validated['status']}", 'OperatorEnquiry', $enquiry->id, $old, $enquiry->toArray());

        return response()->json([
            'success' => true,
            'message' => "Enquiry marked as {$validated['status']}.",
            'data' => $enquiry->fresh(),
        ]);
    }

    // --- Reviews ---
    public function reviews(Request $request)
    {
        $query = Review::with(['user:id,name,email', 'facility:id,name']);

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($request->filled('is_demo')) {
            $query->where('is_demo', filter_var($request->query('is_demo'), FILTER_VALIDATE_BOOLEAN));
        }

        return response()->json([
            'success' => true,
            'data' => $query->latest()->paginate((int) $request->query('per_page', 15)),
        ]);
    }

    public function updateReviewStatus(Request $request, $id)
    {
        $review = Review::findOrFail($id);
        $validated = $request->validate([
            'status' => 'required|in:published,pending,hidden',
        ]);

        $old = ['status' => $review->status];
        $review->status = $validated['status'];
        $review->save();

        AuditLogService::record($request, 'review.status_update', 'Review', $review->id, $old, ['status' => $review->status]);

        return response()->json([
            'success' => true,
            'data' => $review,
        ]);
    }

    public function destroyReview(Request $request, $id)
    {
        $review = Review::findOrFail($id);
        $old = $review->toArray();
        $review->delete();

        AuditLogService::record($request, 'review.delete', 'Review', (int) $id, $old, null);

        return response()->json([
            'success' => true,
            'message' => 'Review deleted.',
        ]);
    }

    public function purgeDemoReviews(Request $request)
    {
        $count = Review::where('is_demo', true)->count();
        Review::where('is_demo', true)->delete();

        AuditLogService::record($request, 'review.purge_demo', 'Review', null, ['demo_count' => $count], ['deleted' => $count]);

        return response()->json([
            'success' => true,
            'message' => "Purged {$count} demo reviews.",
            'deleted' => $count,
        ]);
    }

    // --- Support & Newsletter ---
    public function contactMessages(Request $request)
    {
        $query = ContactMessage::query();
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        return response()->json([
            'success' => true,
            'data' => $query->latest()->paginate((int) $request->query('per_page', 15)),
        ]);
    }

    public function updateContactMessage(Request $request, $id)
    {
        $msg = ContactMessage::findOrFail($id);
        $validated = $request->validate([
            'status' => 'required|in:new,in_progress,resolved',
        ]);

        $old = ['status' => $msg->status];
        $msg->status = $validated['status'];
        $msg->save();

        AuditLogService::record($request, 'support.status_update', 'ContactMessage', $msg->id, $old, ['status' => $msg->status]);

        return response()->json([
            'success' => true,
            'data' => $msg,
        ]);
    }

    public function subscribers()
    {
        return response()->json([
            'success' => true,
            'data' => NewsletterSubscriber::latest()->paginate(50),
        ]);
    }

    // --- Audit Logs, Notifications & System Tools ---
    public function auditLogs(Request $request)
    {
        $query = AuditLog::with('user:id,name,email,role');

        if ($action = $request->query('action')) {
            $query->where('action', 'like', "%{$action}%");
        }
        if ($userId = $request->query('user_id')) {
            $query->where('user_id', $userId);
        }
        if ($date = $request->query('date')) {
            $query->whereDate('created_at', $date);
        }

        return response()->json([
            'success' => true,
            'data' => $query->orderByDesc('created_at')->paginate((int) $request->query('per_page', 20)),
        ]);
    }

    public function notifications()
    {
        return response()->json([
            'success' => true,
            'data' => AdminNotification::latest()->limit(50)->get(),
        ]);
    }

    public function markNotificationRead(Request $request, $id)
    {
        $notif = AdminNotification::findOrFail($id);
        $notif->read_at = now();
        $notif->save();

        return response()->json([
            'success' => true,
            'data' => $notif,
        ]);
    }

    public function markAllNotificationsRead()
    {
        AdminNotification::whereNull('read_at')->update(['read_at' => now()]);

        return response()->json([
            'success' => true,
            'message' => 'All notifications marked as read.',
        ]);
    }

    public function clearFacilityCache(Request $request)
    {
        $ids = ParkingFacility::pluck('id');
        foreach ($ids as $id) {
            Cache::forget("parkly_facility_details_{$id}");
        }

        AuditLogService::record($request, 'system.clear_facility_cache', 'System', null, null, ['cleared_count' => $ids->count()]);

        return response()->json([
            'success' => true,
            'message' => "Cleared cache for {$ids->count()} facilities.",
        ]);
    }

    public function integrityCheck()
    {
        $facilitiesWithoutLocation = ParkingFacility::whereNull('location_id')->count();
        $bookingsWithoutPayment = Booking::where('booking_status', 'confirmed')->doesntHave('payments')->count();

        return response()->json([
            'success' => true,
            'data' => [
                'facilities_without_location' => $facilitiesWithoutLocation,
                'confirmed_bookings_without_payment' => $bookingsWithoutPayment,
                'status' => ($facilitiesWithoutLocation === 0 && $bookingsWithoutPayment === 0) ? 'healthy' : 'attention_needed',
            ],
        ]);
    }
}
