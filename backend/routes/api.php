<?php

use App\Http\Controllers\Api\Admin\AdminFacilityController;
use App\Http\Controllers\Api\Admin\AdminMasterDataController;
use App\Http\Controllers\Api\Admin\AdminOperationsController;
use App\Http\Controllers\Api\Admin\AdminOverviewController;
use App\Http\Controllers\Api\Admin\AdminProfileController;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\LocationController;
use App\Http\Controllers\Api\LocationHierarchyController;
use App\Http\Controllers\Api\OperatorAvailabilityController;
use App\Http\Controllers\Api\OperatorDashboardController;
use App\Http\Controllers\Api\OperatorFacilityController;
use App\Http\Controllers\Api\OperatorRateController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\ParkingFacilityController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\PricingRangeController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\StatsAndPricingController;
use App\Http\Controllers\Api\SupportController;
use App\Http\Controllers\Api\VehicleTypeController;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Auth\EmailVerificationController;
use App\Http\Controllers\Auth\PhoneVerificationController;
use Illuminate\Support\Facades\Route;

// Health check
Route::get('/health', function () {
    return response()->json([
        'success' => true,
        'message' => 'Parkly API is running successfully.',
    ]);
});

Route::get('/health-check', function () {
    return response()->json([
        'status' => 'healthy',
        'platform' => 'Parkly API',
    ]);
});

// Stats, AI and Pricing APIs
Route::get('/stats', [StatsAndPricingController::class, 'stats']);
Route::get('/pricing/ranges', [PricingRangeController::class, 'index']);
Route::post('/pricing/estimate', [StatsAndPricingController::class, 'estimate']);
Route::post('/ai/search', [StatsAndPricingController::class, 'aiSearch']);

// Dhaka-Centered Hierarchical Locations (District -> Thana -> Area)
Route::prefix('locations')->group(function () {
    Route::get('/districts', [LocationHierarchyController::class, 'districts']);
    Route::get('/thanas', [LocationHierarchyController::class, 'thanas']);
    Route::get('/areas', [LocationHierarchyController::class, 'areas']);
    Route::get('/coverage', [LocationHierarchyController::class, 'coverage']);
});

// Legacy / Direct locations & vehicle types
Route::get('/locations', [LocationController::class, 'index']);
Route::get('/vehicle-types', [VehicleTypeController::class, 'index']);

// Facilities Search API (Supports Dhaka hierarchy & coordinates)
Route::get('/facilities/search', [ParkingFacilityController::class, 'index']);

// Parking Facilities API v1
Route::prefix('v1')->group(function () {
    Route::prefix('operator')
        ->middleware(['auth:sanctum', 'active.operator'])
        ->group(function () {
            Route::get('/dashboard/overview', [OperatorDashboardController::class, 'overview']);
            Route::get('/dashboard/settlements', [OperatorDashboardController::class, 'settlements']);
            Route::get('/bookings', [OperatorDashboardController::class, 'bookings']);
            Route::post('/facilities', [OperatorFacilityController::class, 'store']);
            Route::get('/facilities', [OperatorFacilityController::class, 'index']);
            Route::get('/facilities/{facility}', [OperatorFacilityController::class, 'show']);
            Route::put('/facilities/{facility}', [OperatorFacilityController::class, 'update']);
            Route::patch('/facilities/{facility}', [OperatorFacilityController::class, 'update']);
            Route::get('/facilities/{facility}/rates', [OperatorRateController::class, 'index']);
            Route::put('/facilities/{facility}/rates', [OperatorRateController::class, 'save']);
            Route::get('/facilities/{facility}/availability', [OperatorAvailabilityController::class, 'index']);
            Route::get('/facilities/{facility}/availability/history', [OperatorAvailabilityController::class, 'history']);
            Route::put('/facilities/{facility}/availability/{vehicleType}', [OperatorAvailabilityController::class, 'update']);
        });

    Route::get('/facilities', [ParkingFacilityController::class, 'index']);
    Route::get('/facilities/{id}', [ParkingFacilityController::class, 'show']);
    Route::get('/parking-facilities/{id}', [ParkingFacilityController::class, 'show']);
    Route::get('/parking-facilities/{id}/photos/{photo}', [ParkingFacilityController::class, 'photoProxy']);
    Route::get('/parking-facilities/{id}/reviews', [ReviewController::class, 'index']);
    Route::get('/parking-facilities/{id}/reviews/summary', [ReviewController::class, 'summary']);
    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/parking-facilities/{id}/reviews', [ReviewController::class, 'store']);
        Route::put('/reviews/{review}', [ReviewController::class, 'update']);
        Route::delete('/reviews/{review}', [ReviewController::class, 'destroy']);
        Route::post('/reviews/{review}/report', [ReviewController::class, 'report']);

        // Multi-Channel Notifications API
        Route::get('/notifications', [NotificationController::class, 'index']);
        Route::post('/notifications/read-all', [NotificationController::class, 'markAllAsRead']);
        Route::post('/notifications/{id}/read', [NotificationController::class, 'markAsRead']);
        Route::delete('/notifications/{id}', [NotificationController::class, 'destroy']);
        Route::get('/notifications/preferences', [NotificationController::class, 'getPreferences']);
        Route::put('/notifications/preferences', [NotificationController::class, 'updatePreferences']);
    });

    // Booking Calculation (Public/Guest accessible for live quote)
    Route::post('/bookings/calculate', [BookingController::class, 'calculate']);

    // Bookings & Payments (Supports guest driver checkouts and authenticated drivers)
    Route::post('/bookings', [BookingController::class, 'store']);
    Route::get('/bookings/{id}', [BookingController::class, 'show']);
    Route::get('/bookings/{id}/pass', [PaymentController::class, 'digitalPass']);

    Route::post('/payments/initiate', [PaymentController::class, 'initiate']);
    Route::post('/payments/verify', [PaymentController::class, 'verify']);
    Route::match(['get', 'post'], '/payments/sslcommerz/{outcome}', [PaymentController::class, 'sslcommerzCallback'])
        ->whereIn('outcome', ['success', 'fail', 'cancel']);

    // Authenticated Driver Account operations
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/bookings', [BookingController::class, 'index']);
        Route::apiResource('/driver/vehicles', \App\Http\Controllers\Api\UserVehicleController::class)->only(['index', 'store', 'update', 'destroy']);
    });

    // Support, Operator Enquiries & Newsletter (throttled & validated)
    Route::middleware('throttle:10,1')->group(function () {
        Route::post('/support/contact', [SupportController::class, 'submitContact']);
        Route::post('/operators/enquiry', [SupportController::class, 'submitOperatorEnquiry']);
        Route::post('/subscribers', [SupportController::class, 'subscribe']);
    });

    // Enterprise Admin APIs (Strict Sanctum + Admin Role RBAC)
    Route::prefix('admin')->middleware(['auth:sanctum', 'admin'])->group(function () {
        Route::get('/overview', [AdminOverviewController::class, 'index']);

        // Facilities, Rates, Availability & Photos
        Route::get('/facilities', [AdminFacilityController::class, 'index']);
        Route::post('/facilities', [AdminFacilityController::class, 'store']);
        Route::get('/facilities/{id}', [AdminFacilityController::class, 'show']);
        Route::put('/facilities/{id}', [AdminFacilityController::class, 'update']);
        Route::delete('/facilities/{id}', [AdminFacilityController::class, 'destroy']);
        Route::post('/facilities/{id}/verify', [AdminFacilityController::class, 'toggleVerify']);
        Route::put('/facilities/{id}/rates', [AdminFacilityController::class, 'syncRates']);
        Route::put('/facilities/{id}/availability', [AdminFacilityController::class, 'syncAvailability']);
        Route::post('/facilities/{id}/photos', [AdminFacilityController::class, 'storePhoto']);
        Route::delete('/facilities/{id}/photos/{photoId}', [AdminFacilityController::class, 'destroyPhoto']);

        // Master Data: Vehicle Types & Locations
        Route::get('/vehicle-types', [AdminMasterDataController::class, 'vehicleTypes']);
        Route::post('/vehicle-types', [AdminMasterDataController::class, 'storeVehicleType']);
        Route::post('/vehicle-types/{id}/toggle', [AdminMasterDataController::class, 'toggleVehicleType']);
        Route::get('/locations', [AdminMasterDataController::class, 'locations']);
        Route::post('/locations', [AdminMasterDataController::class, 'storeLocation']);

        // Bookings & Payments
        Route::get('/bookings', [AdminOperationsController::class, 'bookings']);
        Route::patch('/bookings/{id}/status', [AdminOperationsController::class, 'updateBookingStatus']);
        Route::get('/payments', [AdminOperationsController::class, 'payments']);

        // Users & Roles
        Route::get('/users', [AdminOperationsController::class, 'users']);
        Route::patch('/users/{id}/role', [AdminOperationsController::class, 'updateUserRole']);
        Route::post('/users/{id}/toggle-status', [AdminOperationsController::class, 'toggleUserStatus']);

        // Operator Enquiries
        Route::get('/enquiries', [AdminOperationsController::class, 'enquiries']);
        Route::patch('/enquiries/{id}', [AdminOperationsController::class, 'updateEnquiry']);

        // Reviews Moderation
        Route::get('/reviews', [AdminOperationsController::class, 'reviews']);
        Route::patch('/reviews/{id}/status', [AdminOperationsController::class, 'updateReviewStatus']);
        Route::delete('/reviews/{id}', [AdminOperationsController::class, 'destroyReview']);
        Route::post('/reviews/purge-demo', [AdminOperationsController::class, 'purgeDemoReviews']);

        // Support Inbox & Newsletter
        Route::get('/contact-messages', [AdminOperationsController::class, 'contactMessages']);
        Route::patch('/contact-messages/{id}', [AdminOperationsController::class, 'updateContactMessage']);
        Route::get('/subscribers', [AdminOperationsController::class, 'subscribers']);

        // Audit Logs, Notifications & System Tools
        Route::get('/audit-logs', [AdminOperationsController::class, 'auditLogs']);
        Route::get('/notifications', [AdminOperationsController::class, 'notifications']);
        Route::post('/notifications/{id}/read', [AdminOperationsController::class, 'markNotificationRead']);
        Route::post('/notifications/read-all', [AdminOperationsController::class, 'markAllNotificationsRead']);
        Route::post('/system/clear-facility-cache', [AdminOperationsController::class, 'clearFacilityCache']);
        Route::get('/system/integrity-check', [AdminOperationsController::class, 'integrityCheck']);

        // Admin Profile & Security
        Route::get('/profile', [AdminProfileController::class, 'show']);
        Route::put('/profile', [AdminProfileController::class, 'update']);
        Route::put('/profile/password', [AdminProfileController::class, 'updatePassword']);
    });
});

// Authentication APIs
Route::prefix('v1/auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('/reset-password', [AuthController::class, 'resetPassword']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::match(['put', 'patch'], '/profile', [AuthController::class, 'updateProfile']);
        Route::put('/password', [AuthController::class, 'updatePassword']);
        Route::post('/logout', [AuthController::class, 'logout']);

        // Phone OTP Verification
        Route::middleware('throttle:6,1')->group(function () {
            Route::post('/phone/send-otp', [PhoneVerificationController::class, 'sendOtp']);
            Route::post('/phone/verify-otp', [PhoneVerificationController::class, 'verifyOtp']);
        });

        // Email Verification
        Route::post('/email/verification-notification', [EmailVerificationController::class, 'sendVerificationEmail'])
            ->middleware('throttle:6,1');
    });
});
