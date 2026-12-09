<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\ParkingFacility;
use App\Models\Review;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
    private function baseQuery(int $facilityId)
    {
        $query = Review::query()
            ->where('parking_facility_id', $facilityId)
            ->where('status', 'published');

        if (app()->environment('production')) {
            $query->where('is_demo', false);
        }

        return $query;
    }

    public function index(Request $request, int $id): JsonResponse
    {
        ParkingFacility::where('is_active', true)->findOrFail($id);

        $query = $this->baseQuery($id);

        if ($request->filled('rating')) {
            $query->where('rating', (int) $request->query('rating'));
        }

        $sort = $request->query('sort', 'newest');
        if ($sort === 'highest') {
            $query->orderByDesc('rating')->orderByDesc('created_at');
        } elseif ($sort === 'lowest') {
            $query->orderBy('rating')->orderByDesc('created_at');
        } else {
            $query->orderByDesc('created_at');
        }

        $reviews = $query->paginate(10);

        return response()->json($reviews);
    }

    public function summary(int $id): JsonResponse
    {
        ParkingFacility::where('is_active', true)->findOrFail($id);

        $rows = $this->baseQuery($id)->get(['rating', 'is_demo']);
        $count = $rows->count();
        $average = $count > 0 ? round($rows->avg('rating'), 1) : null;

        $distribution = [];
        foreach ([5, 4, 3, 2, 1] as $star) {
            $starCount = $rows->where('rating', $star)->count();
            $distribution[] = [
                'star' => $star,
                'count' => $starCount,
                'percent' => $count > 0 ? (int) round(($starCount / $count) * 100) : 0,
            ];
        }

        return response()->json([
            'data' => [
                'average' => $average,
                'count' => $count,
                'distribution' => $distribution,
                'has_demo' => $rows->contains('is_demo', true),
            ],
        ]);
    }

    public function store(Request $request, int $id): JsonResponse
    {
        $facility = ParkingFacility::where('is_active', true)->findOrFail($id);
        $user = $request->user();

        $validated = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'title' => ['nullable', 'string', 'max:160'],
            'body' => ['required', 'string', 'min:10', 'max:1000'],
            'vehicle_type' => ['nullable', 'string', 'max:64'],
        ]);

        $completedBooking = Booking::where('user_id', $user->id)
            ->where('parking_facility_id', $facility->id)
            ->whereIn('booking_status', ['completed', 'checked_out'])
            ->latest('id')
            ->first();

        if (!$completedBooking) {
            return response()->json([
                'message' => 'Only drivers with a completed booking at this facility can submit a review.',
            ], 403);
        }

        $alreadyReviewed = Review::where('user_id', $user->id)
            ->where('parking_facility_id', $facility->id)
            ->exists();

        if ($alreadyReviewed) {
            return response()->json([
                'message' => 'You have already reviewed this parking facility.',
            ], 422);
        }

        $review = Review::create([
            'parking_facility_id' => $facility->id,
            'user_id' => $user->id,
            'booking_id' => $completedBooking->id,
            'rating' => (int) $validated['rating'],
            'title' => isset($validated['title']) ? strip_tags(trim($validated['title'])) : null,
            'body' => strip_tags(trim($validated['body'])),
            'reviewer_name' => $user->name ?? 'Parkly Driver',
            'vehicle_type' => $validated['vehicle_type'] ?? null,
            'visit_at' => $completedBooking->created_at,
            'status' => 'published',
            'is_demo' => false,
        ]);

        return response()->json(['data' => $review], 201);
    }

    public function update(Request $request, Review $review): JsonResponse
    {
        if (! $review->user()->whereKey($request->user()->getAuthIdentifier())->exists()) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $validated = $request->validate([
            'rating' => ['sometimes', 'integer', 'min:1', 'max:5'],
            'body' => ['sometimes', 'string', 'min:10', 'max:1000'],
        ]);

        if (isset($validated['body'])) {
            $validated['body'] = strip_tags(trim($validated['body']));
        }

        $review->update($validated);
        return response()->json(['data' => $review]);
    }

    public function destroy(Request $request, Review $review): JsonResponse
    {
        if (! $review->user()->whereKey($request->user()->getAuthIdentifier())->exists()) {
            return response()->json(['message' => 'Forbidden'], 403);
        }
        $review->delete();
        return response()->json(['message' => 'Review deleted']);
    }

    public function report(Review $review): JsonResponse
    {
        return response()->json(['message' => 'Review reported for moderation']);
    }
}

