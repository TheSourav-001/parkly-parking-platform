<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Carbon\Carbon;

class ParkingFacilitySeeder extends Seeder
{
    /**
     * Seed vehicle types, locations, parking facilities, rates, and availability.
     */
    public function run(): void
    {
        $now = Carbon::now();

        // ── Vehicle Types (Bangladesh-ready hierarchy, idempotent) ─────
        $vehicleTypes = [
            // Two-Wheeler
            ['name' => 'Motorcycle',             'slug' => 'bike',         'category_group' => 'two_wheeler',   'sort_order' => 10,  'icon' => 'bike',         'is_active' => true],
            ['name' => 'Scooter',                'slug' => 'scooter',      'category_group' => 'two_wheeler',   'sort_order' => 20,  'icon' => 'scooter',      'is_active' => true],
            ['name' => 'Bicycle',                'slug' => 'bicycle',      'category_group' => 'two_wheeler',   'sort_order' => 30,  'icon' => 'bicycle',      'is_active' => true],
            // Three-Wheeler
            ['name' => 'CNG / Auto-Rickshaw',    'slug' => 'cng',          'category_group' => 'three_wheeler', 'sort_order' => 40,  'icon' => 'cng',          'is_active' => true],
            ['name' => 'Electric Three-Wheeler', 'slug' => 'ev_three',     'category_group' => 'three_wheeler', 'sort_order' => 50,  'icon' => 'ev_three',     'is_active' => true],
            // Passenger Vehicles
            ['name' => 'Hatchback',              'slug' => 'hatchback',    'category_group' => 'passenger',     'sort_order' => 60,  'icon' => 'hatchback',    'is_active' => true],
            ['name' => 'Sedan',                  'slug' => 'car',          'category_group' => 'passenger',     'sort_order' => 70,  'icon' => 'car',          'is_active' => true],
            ['name' => 'SUV / Crossover',        'slug' => 'suv',          'category_group' => 'passenger',     'sort_order' => 80,  'icon' => 'suv',          'is_active' => true],
            ['name' => 'MPV / Family Car',       'slug' => 'mpv',          'category_group' => 'passenger',     'sort_order' => 90,  'icon' => 'mpv',          'is_active' => true],
            ['name' => 'Jeep',                   'slug' => 'jeep',         'category_group' => 'passenger',     'sort_order' => 100, 'icon' => 'jeep',         'is_active' => true],
            ['name' => 'Microbus',               'slug' => 'microbus',     'category_group' => 'passenger',     'sort_order' => 110, 'icon' => 'microbus',     'is_active' => true],
            ['name' => 'EV / Hybrid',            'slug' => 'ev',           'category_group' => 'passenger',     'sort_order' => 120, 'icon' => 'ev',           'is_active' => true],
            // Commercial Vehicles
            ['name' => 'Pickup',                 'slug' => 'pickup',       'category_group' => 'commercial',    'sort_order' => 130, 'icon' => 'pickup',       'is_active' => true],
            ['name' => 'Covered Van',            'slug' => 'covered_van',  'category_group' => 'commercial',    'sort_order' => 140, 'icon' => 'covered_van',  'is_active' => true],
            ['name' => 'Mini Truck',             'slug' => 'mini_truck',   'category_group' => 'commercial',    'sort_order' => 150, 'icon' => 'mini_truck',   'is_active' => true],
            ['name' => 'Truck',                  'slug' => 'truck',        'category_group' => 'commercial',    'sort_order' => 160, 'icon' => 'truck',        'is_active' => true],
            ['name' => 'Bus / Minibus',          'slug' => 'bus',          'category_group' => 'commercial',    'sort_order' => 170, 'icon' => 'bus',          'is_active' => true],
        ];

        foreach ($vehicleTypes as $vt) {
            DB::table('vehicle_types')->updateOrInsert(
                ['slug' => $vt['slug']],
                array_merge($vt, ['created_at' => $now, 'updated_at' => $now])
            );
        }

        $vtCar  = DB::table('vehicle_types')->where('slug', 'car')->value('id');
        $vtSuv  = DB::table('vehicle_types')->where('slug', 'suv')->value('id');
        $vtBike = DB::table('vehicle_types')->where('slug', 'bike')->value('id');
        $vtEv   = DB::table('vehicle_types')->where('slug', 'ev')->value('id');

        // ── Locations (Dhaka areas) ────────────────────────────────────
        $dhakaId = DB::table('locations')->insertGetId([
            'parent_id'  => null,
            'name'       => 'Dhaka',
            'type'       => 'city',
            'slug'       => 'dhaka',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $areas = [
            'Gulshan-1', 'Gulshan-2', 'Gulshan South', 'Banani', 'Mohakhali',
            'Dhanmondi', 'New Market', 'Mirpur DOHS', 'Mirpur 10', 'Mirpur 1', 'Mirpur 2',
            'Motijheel', 'Paltan', 'Old Dhaka', 'Uttara', 'Nikunja',
            'Bashundhara', 'Baridhara', 'Badda', 'Farmgate', 'Panthapath',
            'Shahbag', 'Kawran Bazar', 'Tejgaon', 'Mohammadpur', 'Shyamoli',
            'Khilgaon', 'Malibagh',
        ];

        $locationIds = [];
        foreach ($areas as $area) {
            $slug = Str::slug($area);
            $existingId = DB::table('locations')->where('slug', $slug)->value('id');
            if ($existingId) {
                $locationIds[$area] = $existingId;
            } else {
                $locationIds[$area] = DB::table('locations')->insertGetId([
                    'parent_id'  => $dhakaId,
                    'name'       => $area,
                    'type'       => 'area',
                    'slug'       => $slug,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }

        // ── Parking Facilities (48 Hubs Across Dhaka) ──────────────────
        $facilities = [
            // Gulshan (6)
            ['area' => 'Gulshan-2', 'name' => 'Gulshan-2 Smart On-Street Zone (DNCC)', 'address' => 'Road 58, 62 & Gulshan 2 Circular Rd, Dhaka 1212', 'lat' => 23.7935000, 'lng' => 90.4145000, 'description' => 'DNCC smart on-street parking zone around Gulshan-2 Circle.', 'types' => [$vtCar, $vtSuv, $vtBike]],
            ['area' => 'Gulshan-1', 'name' => 'Gulshan-1 DIT Commercial Hub (Navana Tower)', 'address' => 'DIT Road, Gulshan-1 Circle, Dhaka 1212', 'lat' => 23.7808000, 'lng' => 90.4178000, 'description' => 'Multi-level commercial parking garage in Gulshan-1.', 'types' => [$vtCar, $vtSuv, $vtBike, $vtEv]],
            ['area' => 'Gulshan South', 'name' => 'Police Plaza Concord Basement Parking', 'address' => 'Plot 2, Road 144, Gulshan-1 South (Hatirjheel), Dhaka 1212', 'lat' => 23.7736000, 'lng' => 90.4163000, 'description' => 'Basement parking complex at Police Plaza Concord.', 'types' => [$vtCar, $vtSuv, $vtBike]],
            ['area' => 'Gulshan-2', 'name' => 'Pink City Shopping Complex Garage', 'address' => 'Plot 15, Road 103, Gulshan-2, Dhaka 1212', 'lat' => 23.7924000, 'lng' => 90.4148000, 'description' => 'Covered shopping complex parking in Gulshan-2.', 'types' => [$vtCar, $vtSuv]],
            ['area' => 'Gulshan-1', 'name' => 'Gulshan-1 DNCC South Market Parking', 'address' => 'Gulshan Avenue, Gulshan-1, Dhaka 1212', 'lat' => 23.7812000, 'lng' => 90.4165000, 'description' => 'Public market parking lot in Gulshan-1.', 'types' => [$vtCar, $vtBike]],
            ['area' => 'Gulshan-2', 'name' => 'Jabbar Tower & Road 42 Parking Bay', 'address' => 'House 42, Gulshan Avenue, Gulshan-2, Dhaka 1212', 'lat' => 23.7949000, 'lng' => 90.4139000, 'description' => 'Commercial tower parking bay in Gulshan-2.', 'types' => [$vtCar, $vtSuv]],

            // Banani & Mohakhali (5)
            ['area' => 'Banani', 'name' => 'Banani Kemal Ataturk Bay (Iqbal Centre)', 'address' => '42 Kemal Ataturk Avenue, Banani, Dhaka 1213', 'lat' => 23.7937000, 'lng' => 90.4066000, 'description' => 'Commercial parking facility on Kemal Ataturk Avenue.', 'types' => [$vtCar, $vtSuv, $vtBike]],
            ['area' => 'Banani', 'name' => 'Banani Road 11 Commercial Zone (DNCC)', 'address' => 'Road 11, Block F & G, Banani, Dhaka 1213', 'lat' => 23.7916000, 'lng' => 90.4069000, 'description' => 'DNCC designated parking along Banani Road 11.', 'types' => [$vtCar, $vtBike]],
            ['area' => 'Banani', 'name' => 'Banani Super Market Basement Garage', 'address' => 'Block B, Kemal Ataturk Ave, Banani, Dhaka 1213', 'lat' => 23.7946000, 'lng' => 90.4048000, 'description' => 'Basement parking garage under Banani Super Market.', 'types' => [$vtCar, $vtSuv]],
            ['area' => 'Mohakhali', 'name' => 'SKS Tower Basement Parking (Mohakhali)', 'address' => '7 VIP Road, Mohakhali, Dhaka 1206', 'lat' => 23.7797000, 'lng' => 90.4017000, 'description' => 'Multi-level basement parking at SKS Tower.', 'types' => [$vtCar, $vtSuv, $vtBike]],
            ['area' => 'Mohakhali', 'name' => 'Mohakhali DOHS Gate Visitor Parking', 'address' => 'Mohakhali DOHS Entrance Rd, Dhaka 1206', 'lat' => 23.7778000, 'lng' => 90.4039000, 'description' => 'Visitor parking lot at Mohakhali DOHS gate.', 'types' => [$vtCar, $vtBike]],

            // Dhanmondi & New Market (6)
            ['area' => 'Dhanmondi', 'name' => 'Rapa Plaza & Dhanmondi 27 Square Parking', 'address' => 'Road 27 (old) / 16 (new), Mirpur Rd, Dhanmondi, Dhaka 1209', 'lat' => 23.7544000, 'lng' => 90.3765000, 'description' => 'Mall basement parking at Rapa Plaza, Dhanmondi 27.', 'types' => [$vtCar, $vtSuv, $vtBike]],
            ['area' => 'Dhanmondi', 'name' => 'Shimanto Square (Rifles Square) Multi-Level Parking', 'address' => 'Road 2, Dhanmondi (Peelkhana Gate), Dhaka 1205', 'lat' => 23.7385000, 'lng' => 90.3752000, 'description' => 'Multi-storey shopping mall parking at Shimanto Square.', 'types' => [$vtCar, $vtSuv, $vtBike]],
            ['area' => 'Dhanmondi', 'name' => 'Dhanmondi Lake / Rabindra Sarobar Public Parking', 'address' => 'Road 8A, Dhanmondi R/A, Dhaka 1209', 'lat' => 23.7466000, 'lng' => 90.3738000, 'description' => 'Public parking zone near Dhanmondi Lake.', 'types' => [$vtCar, $vtBike]],
            ['area' => 'Dhanmondi', 'name' => 'Anam Rangs Plaza & Satmasjid Rd Parking', 'address' => 'Plot 61/A, Satmasjid Road, Road 6A, Dhanmondi 1209', 'lat' => 23.7418000, 'lng' => 90.3749000, 'description' => 'Commercial plaza parking on Satmasjid Road.', 'types' => [$vtCar, $vtSuv]],
            ['area' => 'Dhanmondi', 'name' => 'Metro Shopping Mall Basement Parking', 'address' => 'Mirpur Road, Road 12A, Dhanmondi, Dhaka 1209', 'lat' => 23.7523000, 'lng' => 90.3773000, 'description' => 'Basement parking for Metro Shopping Mall visitors.', 'types' => [$vtCar, $vtBike]],
            ['area' => 'New Market', 'name' => 'New Market & Gausia Municipal Parking Lot', 'address' => 'Mirpur Rd, Near Gate 1, New Market, Dhaka 1205', 'lat' => 23.7332000, 'lng' => 90.3837000, 'description' => 'DSCC municipal parking lot serving New Market shoppers.', 'types' => [$vtCar, $vtBike]],

            // Tejgaon, Panthapath & Farmgate (5)
            ['area' => 'Panthapath', 'name' => 'Bashundhara City Shopping Mall Parking Complex', 'address' => '13/Ka/1 Panthapath, Tejgaon, Dhaka 1215', 'lat' => 23.7513000, 'lng' => 90.3906000, 'description' => 'Large multi-level basement parking at Bashundhara City.', 'types' => [$vtCar, $vtSuv, $vtBike]],
            ['area' => 'Kawran Bazar', 'name' => 'Kawran Bazar TCB Bhaban & Trade Center Parking', 'address' => '1 Kawran Bazar C/A, Tejgaon, Dhaka 1215', 'lat' => 23.7507000, 'lng' => 90.3933000, 'description' => 'Commercial parking serving Kawran Bazar office district.', 'types' => [$vtCar, $vtSuv, $vtBike]],
            ['area' => 'Panthapath', 'name' => 'Square Hospital & Panthapath Visitor Parking', 'address' => '18/F Bir Uttam Qazi Nuruzzaman Sarak, West Panthapath, Dhaka 1205', 'lat' => 23.7529000, 'lng' => 90.3816000, 'description' => 'Visitor parking lot near Square Hospital.', 'types' => [$vtCar, $vtSuv]],
            ['area' => 'Farmgate', 'name' => 'Farmgate Khamarbari & Flyover Parking Hub', 'address' => 'Kazi Nazrul Islam Ave, Farmgate, Dhaka 1215', 'lat' => 23.7568000, 'lng' => 90.3904000, 'description' => 'Covered commuter parking hub under Farmgate flyover.', 'types' => [$vtCar, $vtBike]],
            ['area' => 'Tejgaon', 'name' => 'Shanta Western Tower Parking (Tejgaon Link Rd)', 'address' => '186 Bir Uttam Mir Shawkat Sarak, Tejgaon I/A, Dhaka 1208', 'lat' => 23.7671000, 'lng' => 90.4057000, 'description' => 'Corporate tower basement parking on Tejgaon Link Road.', 'types' => [$vtCar, $vtSuv]],

            // Motijheel, Paltan & Old Dhaka (5)
            ['area' => 'Motijheel', 'name' => 'City Centre Multi-Level Automated Garage (DSCC)', 'address' => '90/1 Motijheel C/A (Dilkusha), Dhaka 1000', 'lat' => 23.7294000, 'lng' => 90.4175000, 'description' => 'Multi-level commercial garage at City Centre Motijheel.', 'types' => [$vtCar, $vtSuv, $vtBike]],
            ['area' => 'Motijheel', 'name' => 'Dilkusha & Shapla Chattar DSCC Parking Zone', 'address' => 'Dilkusha Commercial Area, Motijheel, Dhaka 1000', 'lat' => 23.7272000, 'lng' => 90.4195000, 'description' => 'DSCC designated parking in Dilkusha banking hub.', 'types' => [$vtCar, $vtBike]],
            ['area' => 'Paltan', 'name' => 'Baitul Mukarram & Purana Paltan Parking Plaza', 'address' => 'Topkhana Rd, Purana Paltan, Dhaka 1000', 'lat' => 23.7298000, 'lng' => 90.4117000, 'description' => 'Public parking lot near Baitul Mukarram and Paltan.', 'types' => [$vtCar, $vtBike]],
            ['area' => 'Paltan', 'name' => 'Kakrail & Ramna Civic Parking Bay', 'address' => 'VIP Road, Kakrail Intersection, Dhaka 1000', 'lat' => 23.7388000, 'lng' => 90.4024000, 'description' => 'Civic parking bay near Kakrail and Ramna Park.', 'types' => [$vtCar, $vtBike]],
            ['area' => 'Old Dhaka', 'name' => 'Sadarghat & Bahadur Shah Park Public Parking', 'address' => 'Chittaranjan Ave, Sadarghat, Old Dhaka 1100', 'lat' => 23.7082000, 'lng' => 90.4119000, 'description' => 'Public parking lot serving Sadarghat and Old Dhaka.', 'types' => [$vtCar, $vtBike]],

            // Uttara & Airport (6)
            ['area' => 'Uttara', 'name' => 'Rajlaxmi Complex Parking Zone (Uttara Sec 3)', 'address' => 'Dhaka-Mymensingh Hwy, Sector 3, Uttara, Dhaka 1230', 'lat' => 23.8640000, 'lng' => 90.3989000, 'description' => 'Commercial parking at Rajlaxmi Complex, Uttara.', 'types' => [$vtCar, $vtSuv, $vtBike]],
            ['area' => 'Uttara', 'name' => 'Mascot Plaza Basement Parking (Uttara Sec 7)', 'address' => '107/A Sonargaon Janapath, Sector 7, Uttara, Dhaka 1230', 'lat' => 23.8750000, 'lng' => 90.3980000, 'description' => 'Basement parking under Mascot Plaza.', 'types' => [$vtCar, $vtSuv]],
            ['area' => 'Uttara', 'name' => 'North Tower Commercial Garage (Uttara Sec 7)', 'address' => 'Plot 107, Sonargaon Janapath, Sector 7, Uttara, Dhaka 1230', 'lat' => 23.8736000, 'lng' => 90.4001000, 'description' => 'Shopping mall garage at North Tower.', 'types' => [$vtCar, $vtBike]],
            ['area' => 'Uttara', 'name' => 'Zamzam Tower Parking Bay (Uttara Sec 13)', 'address' => 'Sonargaon Janapath, Sector 13, Uttara, Dhaka 1230', 'lat' => 23.8713000, 'lng' => 90.3894000, 'description' => 'Mall parking bay at Zamzam Tower, Sector 13.', 'types' => [$vtCar, $vtBike]],
            ['area' => 'Nikunja', 'name' => 'Nikunja-2 Airport Road Park & Ride', 'address' => 'Road 14, Nikunja-2, Airport Rd, Dhaka 1229', 'lat' => 23.8292000, 'lng' => 90.4188000, 'description' => 'Park & ride near Airport Road and Nikunja-2.', 'types' => [$vtCar, $vtSuv]],
            ['area' => 'Uttara', 'name' => 'Uttara North (Diabari) Metro Station Park & Ride', 'address' => 'Metro Rail Depot Rd, Diabari, Uttara, Dhaka 1230', 'lat' => 23.8768000, 'lng' => 90.3547000, 'description' => 'Metro commuter Park & Ride facility at Diabari.', 'types' => [$vtCar, $vtBike]],

            // Mirpur (5)
            ['area' => 'Mirpur DOHS', 'name' => 'Mirpur DOHS Avenue 3 Secure Parking', 'address' => 'Avenue 3, Road 12, Mirpur DOHS, Dhaka 1216', 'lat' => 23.8086000, 'lng' => 90.3675000, 'description' => 'Gated secure parking inside Mirpur DOHS.', 'types' => [$vtCar, $vtSuv]],
            ['area' => 'Mirpur 10', 'name' => 'Mirpur 10 Circle & Shah Ali Plaza Parking', 'address' => 'Begum Rokeya Sarani, Mirpur 10, Dhaka 1216', 'lat' => 23.8069000, 'lng' => 90.3687000, 'description' => 'Commercial parking at Mirpur 10 roundabout.', 'types' => [$vtCar, $vtBike]],
            ['area' => 'Mirpur 1', 'name' => 'Sony Square (Mirpur 1) Basement Parking', 'address' => 'Plot 1, Zoo Road, Mirpur-1, Dhaka 1216', 'lat' => 23.7995000, 'lng' => 90.3532000, 'description' => 'Basement parking at Sony Square Cineplex.', 'types' => [$vtCar, $vtBike]],
            ['area' => 'Mirpur 2', 'name' => 'Mirpur 2 Sher-e-Bangla Stadium Public Lot', 'address' => 'Stadium Rd, Section 2, Mirpur, Dhaka 1216', 'lat' => 23.8020000, 'lng' => 90.3615000, 'description' => 'Public parking lot adjacent to Sher-e-Bangla Stadium.', 'types' => [$vtCar, $vtBike]],
            ['area' => 'Mirpur DOHS', 'name' => 'Mirpur 11 & Pallabi Metro Corridor Parking', 'address' => 'Mirpur 11 Bus Stand, Begum Rokeya Sarani, Dhaka 1216', 'lat' => 23.8235000, 'lng' => 90.3647000, 'description' => 'Park & Ride lot near Pallabi Metro station.', 'types' => [$vtCar, $vtBike]],

            // Badda, Kuril & Baridhara (4)
            ['area' => 'Bashundhara', 'name' => 'Jamuna Future Park Multi-Level Basement Bay', 'address' => 'KA-244, Kuril, Pragati Sarani, Dhaka 1229', 'lat' => 23.8139000, 'lng' => 90.4256000, 'description' => 'Massive multi-level basement parking at Jamuna Future Park.', 'types' => [$vtCar, $vtSuv, $vtBike]],
            ['area' => 'Bashundhara', 'name' => 'Evercare Hospital & Bashundhara R/A Block D Parking', 'address' => 'Plot 81, Block E, Bashundhara R/A, Dhaka 1229', 'lat' => 23.8101000, 'lng' => 90.4314000, 'description' => 'Visitor parking lot for Evercare Hospital.', 'types' => [$vtCar, $vtSuv]],
            ['area' => 'Baridhara', 'name' => 'Baridhara UN Road & Diplomatic Zone Parking', 'address' => 'UN Road, Block J, Baridhara, Dhaka 1212', 'lat' => 23.8026000, 'lng' => 90.4220000, 'description' => 'Public parking bay near Baridhara Diplomatic Zone.', 'types' => [$vtCar, $vtSuv]],
            ['area' => 'Badda', 'name' => 'Merul Badda Pragati Sarani Commercial Lot', 'address' => 'Kha-224 Pragati Sarani, Merul Badda, Dhaka 1212', 'lat' => 23.7729000, 'lng' => 90.4257000, 'description' => 'Commercial parking lot on Pragati Sarani, Merul Badda.', 'types' => [$vtCar, $vtBike]],

            // Shahbagh & Ramna (2)
            ['area' => 'Shahbag', 'name' => 'Shahbagh National Museum & BSMMU Visitor Parking', 'address' => 'Shahbagh Square, Ramna, Dhaka 1000', 'lat' => 23.7378000, 'lng' => 90.3953000, 'description' => 'Public parking serving National Museum and BSMMU.', 'types' => [$vtCar, $vtBike]],
            ['area' => 'Shahbag', 'name' => 'Dhaka University TSC & Suhrawardy Gate Parking', 'address' => 'TSC Circle, University of Dhaka, Dhaka 1000', 'lat' => 23.7322000, 'lng' => 90.3959000, 'description' => 'Public parking zone near TSC and Suhrawardy Udyan.', 'types' => [$vtCar, $vtBike]],

            // Mohammadpur & Shyamoli (2)
            ['area' => 'Mohammadpur', 'name' => 'Tokyo Square & Japan Garden City Parking', 'address' => 'Ring Road, Mohammadpur, Dhaka 1207', 'lat' => 23.7658000, 'lng' => 90.3584000, 'description' => 'Mall basement parking at Tokyo Square, Mohammadpur.', 'types' => [$vtCar, $vtBike]],
            ['area' => 'Shyamoli', 'name' => 'Shyamoli Square Shopping Mall Basement Parking', 'address' => 'Mirpur Road, Shyamoli, Dhaka 1207', 'lat' => 23.7745000, 'lng' => 90.3654000, 'description' => 'Basement parking at Shyamoli Square Shopping Mall.', 'types' => [$vtCar, $vtBike]],

            // Khilgaon & Malibagh (2)
            ['area' => 'Khilgaon', 'name' => 'Khilgaon Taltola City Corporation Market Parking', 'address' => 'Taltola Market Rd, Khilgaon, Dhaka 1219', 'lat' => 23.7516000, 'lng' => 90.4223000, 'description' => 'Public market parking lot at Khilgaon Taltola.', 'types' => [$vtCar, $vtBike]],
            ['area' => 'Malibagh', 'name' => 'Fortune Shopping Mall Parking (Mouchak / Malibagh)', 'address' => '72 Outer Circular Rd, Malibagh, Dhaka 1217', 'lat' => 23.7463000, 'lng' => 90.4126000, 'description' => 'Mall basement parking in Malibagh / Mouchak.', 'types' => [$vtCar, $vtBike]],
        ];

        // Rate templates per vehicle type
        $rateTemplates = [
            $vtCar => [
                ['rate_amount' => 60.00,  'rate_unit' => 'hourly', 'min_charge_amount' => 60.00],
                ['rate_amount' => 500.00, 'rate_unit' => 'daily',  'min_charge_amount' => 500.00],
            ],
            $vtSuv => [
                ['rate_amount' => 80.00,  'rate_unit' => 'hourly', 'min_charge_amount' => 80.00],
                ['rate_amount' => 650.00, 'rate_unit' => 'daily',  'min_charge_amount' => 650.00],
            ],
            $vtBike => [
                ['rate_amount' => 20.00,  'rate_unit' => 'hourly', 'min_charge_amount' => 20.00],
            ],
            $vtEv => [
                ['rate_amount' => 100.00, 'rate_unit' => 'hourly', 'min_charge_amount' => 100.00],
                ['rate_amount' => 800.00, 'rate_unit' => 'daily',  'min_charge_amount' => 800.00],
            ],
        ];

        // Slot templates per vehicle type
        $slotTemplates = [
            $vtCar  => ['total' => [40, 60, 80, 100], 'fill' => [0.6, 0.75, 0.85]],
            $vtSuv  => ['total' => [15, 20, 30],      'fill' => [0.5, 0.65, 0.8]],
            $vtBike => ['total' => [50, 80, 100, 120], 'fill' => [0.4, 0.55, 0.7]],
            $vtEv   => ['total' => [5, 10, 15],        'fill' => [0.3, 0.5, 0.7]],
        ];

        foreach ($facilities as $index => $f) {
            $facilityId = DB::table('parking_facilities')->insertGetId([
                'location_id'  => $locationIds[$f['area']],
                'name'         => $f['name'],
                'slug'         => Str::slug($f['name']),
                'address_text' => $f['address'],
                'latitude'     => $f['lat'],
                'longitude'    => $f['lng'],
                'description'  => $f['description'],
                'is_active'    => true,
                'created_by'   => \App\Models\User::where('role', 'operator')->value('id'),
                'updated_by'   => null,
                'created_at'   => $now,
                'updated_at'   => $now,
            ]);

            // Insert rates and availability for each supported vehicle type
            foreach ($f['types'] as $vtId) {
                // Rates
                $rates = $rateTemplates[$vtId] ?? [];
                // Add slight variation per facility so rates aren't identical
                $variation = 1 + (($index % 5) - 2) * 0.05; // -10% to +10%

                foreach ($rates as $rate) {
                    DB::table('facility_vehicle_rates')->insert([
                        'parking_facility_id' => $facilityId,
                        'vehicle_type_id'     => $vtId,
                        'rate_amount'         => round($rate['rate_amount'] * $variation, 2),
                        'rate_unit'           => $rate['rate_unit'],
                        'min_charge_amount'   => round($rate['min_charge_amount'] * $variation, 2),
                        'currency'            => 'BDT',
                        'is_active'           => true,
                        'created_at'          => $now,
                        'updated_at'          => $now,
                    ]);
                }

                // Availability
                $template = $slotTemplates[$vtId];
                $totalSlots = $template['total'][$index % count($template['total'])];
                $fillRate = $template['fill'][$index % count($template['fill'])];
                $availableSlots = (int) round($totalSlots * (1 - $fillRate));

                DB::table('facility_availabilities')->insert([
                    'parking_facility_id' => $facilityId,
                    'vehicle_type_id'     => $vtId,
                    'total_slots'         => $totalSlots,
                    'available_slots'     => $availableSlots,
                    'last_updated_by'     => null,
                    'last_updated_at'     => $now,
                    'created_at'          => $now,
                    'updated_at'          => $now,
                ]);
            }
        }
    }
}
