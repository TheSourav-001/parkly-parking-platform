<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminNotification;
use App\Models\Booking;
use App\Models\ContactMessage;
use App\Models\OperatorEnquiry;
use App\Models\ParkingFacility;
use App\Models\Payment;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminOverviewController extends Controller
{
    public function index(Request $request)
    {
        $period = $request->query('period', '7d') === '30d' ? '30d' : '7d';
        $days = $period === '30d' ? 30 : 7;
        $startDate = Carbon::today()->subDays($days - 1);
        $today = Carbon::today();

        // Users breakdown
        $userCounts = User::select('role', DB::raw('COUNT(*) as total'))
            ->groupBy('role')
            ->pluck('total', 'role');

        // Facilities breakdown
        $totalFacilities = ParkingFacility::count();
        $activeFacilities = ParkingFacility::where('is_active', true)->count();
        $verifiedFacilities = $activeFacilities;

        // Bookings breakdown
        $todayBookings = Booking::whereDate('created_at', $today)->count();
        $activeBookings = Booking::whereIn('booking_status', ['confirmed', 'checked_in'])->count();
        $completedBookings = Booking::where('booking_status', 'completed')->count();
        $totalBookings = Booking::count();

        // Revenue (server-side truth from successful payments)
        $todayRevenue = (float) Payment::where('payment_status', 'paid')
            ->whereDate('created_at', $today)
            ->sum('amount');
        $totalRevenue = (float) Payment::where('payment_status', 'paid')->sum('amount');

        // Inbox & Alerts
        $pendingEnquiries = OperatorEnquiry::where('status', 'pending')->count();
        $unreadMessages = ContactMessage::where('status', 'new')->count();
        $unreadNotificationsCount = AdminNotification::whereNull('read_at')->count();

        // Daily Trends (bookings + revenue)
        $bookingRows = Booking::select(
            DB::raw('DATE(created_at) as day'),
            DB::raw('COUNT(*) as count')
        )
            ->where('created_at', '>=', $startDate)
            ->groupBy('day')
            ->pluck('count', 'day');

        $revenueRows = Payment::select(
            DB::raw('DATE(created_at) as day'),
            DB::raw('SUM(amount) as total')
        )
            ->where('payment_status', 'paid')
            ->where('created_at', '>=', $startDate)
            ->groupBy('day')
            ->pluck('total', 'day');

        $trends = [];
        for ($i = 0; $i < $days; $i++) {
            $d = $startDate->copy()->addDays($i)->format('Y-m-d');
            $trends[] = [
                'date' => $d,
                'label' => Carbon::parse($d)->format('M d'),
                'bookings' => (int) ($bookingRows[$d] ?? 0),
                'revenue' => (float) ($revenueRows[$d] ?? 0),
            ];
        }

        // Zone / Thana Demand
        $zoneDemand = Booking::join('parking_facilities', 'bookings.parking_facility_id', '=', 'parking_facilities.id')
            ->leftJoin('locations', 'parking_facilities.location_id', '=', 'locations.id')
            ->select(
                DB::raw("COALESCE(locations.name, 'Dhaka') as zone"),
                DB::raw('COUNT(bookings.id) as bookings_count')
            )
            ->groupBy('zone')
            ->orderByDesc('bookings_count')
            ->limit(8)
            ->get();

        // Live Feeds
        $recentBookings = Booking::with(['user:id,name,email', 'parkingFacility:id,name'])
            ->latest()
            ->limit(5)
            ->get();

        $recentPayments = Payment::with(['booking:id,booking_reference,user_id', 'booking.user:id,name'])
            ->latest()
            ->limit(5)
            ->get();

        $unreadNotifications = AdminNotification::whereNull('read_at')
            ->latest()
            ->limit(10)
            ->get();

        return response()->json([
            'success' => true,
            'data' => [
                'period' => $period,
                'kpis' => [
                    'users' => [
                        'total' => (int) $userCounts->sum(),
                        'drivers' => (int) ($userCounts['driver'] ?? 0),
                        'operators' => (int) ($userCounts['operator'] ?? 0),
                        'admins' => (int) ($userCounts['admin'] ?? 0),
                    ],
                    'facilities' => [
                        'total' => $totalFacilities,
                        'active' => $activeFacilities,
                        'verified' => $verifiedFacilities,
                        'pending_verification' => max(0, $totalFacilities - $verifiedFacilities),
                    ],
                    'bookings' => [
                        'today' => $todayBookings,
                        'active' => $activeBookings,
                        'completed' => $completedBookings,
                        'total' => $totalBookings,
                    ],
                    'revenue' => [
                        'today' => $todayRevenue,
                        'total' => $totalRevenue,
                    ],
                    'inbox' => [
                        'pending_enquiries' => $pendingEnquiries,
                        'unread_messages' => $unreadMessages,
                        'unread_notifications' => $unreadNotificationsCount,
                    ],
                ],
                'trends' => $trends,
                'zone_demand' => $zoneDemand,
                'recent_bookings' => $recentBookings,
                'recent_payments' => $recentPayments,
                'unread_notifications' => $unreadNotifications,
            ],
        ]);
    }
}
