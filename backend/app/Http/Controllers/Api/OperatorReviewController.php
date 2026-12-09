<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\OperatorReviewResource;
use App\Models\ParkingFacility;
use App\Models\Review;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class OperatorReviewController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', ParkingFacility::class);

        $validated = $request->validate([
            'facility_id' => ['sometimes', 'integer', 'min:1'],
            'rating' => ['sometimes', 'integer', 'between:1,5'],
            'sort' => ['sometimes', 'in:newest,oldest'],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        $operator = $request->user();
        if (isset($validated['facility_id']) && ! $operator->createdFacilities()
            ->whereKey($validated['facility_id'])
            ->exists()) {
            throw ValidationException::withMessages([
                'facility_id' => ['The selected facility is invalid.'],
            ]);
        }

        $ownedFacilities = fn ($query) => $query->where('created_by', $operator->id);
        $baseQuery = fn () => Review::query()
            ->where('is_demo', false)
            ->whereHas('facility', $ownedFacilities);

        $query = $baseQuery()
            ->with(['facility:id,name', 'user:id,name']);

        if (isset($validated['facility_id'])) {
            $query->where('parking_facility_id', $validated['facility_id']);
        }

        if (isset($validated['rating'])) {
            $query->where('rating', $validated['rating']);
        }

        $sortDirection = ($validated['sort'] ?? 'newest') === 'oldest' ? 'asc' : 'desc';
        $query->orderBy('created_at', $sortDirection)->orderBy('id', $sortDirection);

        $perPage = $validated['per_page'] ?? 10;
        $reviews = $query->paginate($perPage)->withQueryString();

        $summaryQuery = $baseQuery()->where('status', 'published');
        if (isset($validated['facility_id'])) {
            $summaryQuery->where('parking_facility_id', $validated['facility_id']);
        }

        $publishedCount = (clone $summaryQuery)->count();
        $average = $publishedCount > 0
            ? round((float) (clone $summaryQuery)->avg('rating'), 1)
            : null;
        $ratingCounts = (clone $summaryQuery)
            ->selectRaw('rating, COUNT(*) as count')
            ->groupBy('rating')
            ->pluck('count', 'rating');

        $distribution = [];
        foreach ([5, 4, 3, 2, 1] as $star) {
            $count = (int) ($ratingCounts[$star] ?? 0);
            $distribution[] = [
                'star' => $star,
                'count' => $count,
                'percent' => $publishedCount > 0
                    ? (int) round(($count / $publishedCount) * 100)
                    : 0,
            ];
        }

        return response()->json([
            'status' => 'success',
            'data' => OperatorReviewResource::collection($reviews)->resolve($request),
            'meta' => [
                'current_page' => $reviews->currentPage(),
                'per_page' => $reviews->perPage(),
                'total' => $reviews->total(),
                'last_page' => $reviews->lastPage(),
            ],
            'summary' => [
                'average' => $average,
                'total_published' => $publishedCount,
                'distribution' => $distribution,
            ],
        ]);
    }
}
