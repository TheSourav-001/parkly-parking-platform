<?php

namespace Database\Seeders;

use App\Models\ParkingFacility;
use App\Models\Review;
use Illuminate\Database\Seeder;

class DemoReviewSeeder extends Seeder
{
    public function run(): void
    {
        if (!app()->environment(['local', 'testing'])) {
            $this->command?->warn('DemoReviewSeeder refused: allowed only in local or testing environments.');
            return;
        }

        $facilityIds = ParkingFacility::where('is_active', true)->limit(6)->pluck('id')->all();
        if (empty($facilityIds)) {
            return;
        }

        $samples = [
            ['name' => 'Tanvir H.', 'rating' => 5, 'body' => 'Clean, secure and very convenient location. Online booking worked perfectly!'],
            ['name' => 'Nusrat J.', 'rating' => 5, 'body' => 'Gulshan er dike eto valo indoor parking pawa khub dorkar chilo. Guard ra khub helpful.'],
            ['name' => 'Mahmudul K.', 'rating' => 4, 'body' => 'নিরাপত্তা ব্যবস্থা বেশ ভালো, সিসিটিভি আছে। ঢোকার সময় একটু ভিড় ছিল তবে সমস্যা হয়নি।'],
            ['name' => 'Farhan A.', 'rating' => 5, 'body' => 'Easy entry and clear hourly pricing. Booked my sedan bay in 2 minutes.'],
            ['name' => 'Sadia R.', 'rating' => 4, 'body' => 'Well lit basement and polite gate staff. Would park here again for shopping.'],
            ['name' => 'Tariqul I.', 'rating' => 5, 'body' => 'বাইক রাখার জন্য আলাদা ও নিরাপদ জায়গা আছে, রেটও রিজনেবল।'],
            ['name' => 'Imran S.', 'rating' => 3, 'body' => 'Location is great near main road, but exit ramp is slightly narrow during peak hours.'],
            ['name' => 'Mehedi H.', 'rating' => 5, 'body' => '24/7 access ta khub kaje lagse. Late night flight theke eshe smooth exit korte parlam.'],
            ['name' => 'Tasnim F.', 'rating' => 4, 'body' => 'Clean bays and accurate slot count shown on Parkly.'],
            ['name' => 'Rashed M.', 'rating' => 5, 'body' => 'ঢাকার জ্যামে রাস্তায় গাড়ি না রেখে এখানে পার্ক করা অনেক সেফ।'],
            ['name' => 'Arif B.', 'rating' => 4, 'body' => 'Good security and quick QR/booking check at the boom barrier.'],
            ['name' => 'Nabila K.', 'rating' => 5, 'body' => 'Covered parking saved my car from heavy rain. Very satisfied!'],
            ['name' => 'Shakib Z.', 'rating' => 2, 'body' => 'Wait time at the entry gate was around 8 minutes on Thursday evening.'],
            ['name' => 'Fariha T.', 'rating' => 5, 'body' => 'Family niye shopping e ashle ekhane park kori, khub safe feel hoy.'],
            ['name' => 'Kamrul N.', 'rating' => 4, 'body' => 'Price matched exactly what Parkly showed before booking. No hidden charge.'],
            ['name' => 'Zahin R.', 'rating' => 5, 'body' => 'সিকিউরিটি গার্ডরা খুব আন্তরিক, গাড়ি বের করার সময় সাহায্য করেছে।'],
            ['name' => 'Adnan P.', 'rating' => 4, 'body' => 'Spacious SUV bay, easy to maneuver even for larger crossovers.'],
            ['name' => 'Sumaiya L.', 'rating' => 5, 'body' => 'Best parking experience in Dhaka so far. Super smooth digital payment.'],
        ];

        foreach ($facilityIds as $fid) {
            for ($i = 0; $i < 60; $i++) {
                $sample = $samples[$i % count($samples)];
                Review::create([
                    'parking_facility_id' => $fid,
                    'user_id' => null,
                    'booking_id' => null,
                    'rating' => $sample['rating'],
                    'body' => $sample['body'],
                    'reviewer_name' => $sample['name'],
                    'status' => 'published',
                    'is_demo' => true,
                    'created_at' => now()->subDays(($i % 30) + 1),
                ]);
            }
        }
    }
}

