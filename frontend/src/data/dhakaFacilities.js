/**
 * Comprehensive Dhaka Parking Directory & Street View Helpers
 * Covers 48 registered & public parking hubs across 11 major Dhaka Thanas/Zones.
 */

export const dhakaThanaOptions = [
  { id: 'gulshan', name: 'Gulshan', name_bn: 'গুলশান', facility_count: 6 },
  { id: 'banani', name: 'Banani & Mohakhali', name_bn: 'বনানী ও মহাখালী', facility_count: 5 },
  { id: 'dhanmondi', name: 'Dhanmondi & New Market', name_bn: 'ধানমন্ডি ও নিউমার্কেট', facility_count: 6 },
  { id: 'tejgaon', name: 'Tejgaon, Panthapath & Farmgate', name_bn: 'তেজগাঁও ও ফার্মগেট', facility_count: 5 },
  { id: 'motijheel', name: 'Motijheel, Paltan & Old Dhaka', name_bn: 'মতিঝিল ও পুরান ঢাকা', facility_count: 5 },
  { id: 'uttara', name: 'Uttara & Airport', name_bn: 'উত্তরা ও বিমানবন্দর', facility_count: 6 },
  { id: 'mirpur', name: 'Mirpur', name_bn: 'মিরপুর', facility_count: 5 },
  { id: 'badda', name: 'Badda, Kuril & Baridhara', name_bn: 'বাড্ডা ও বারিধারা', facility_count: 4 },
  { id: 'shahbagh', name: 'Shahbagh & Ramna', name_bn: 'শাহবাগ ও রমনা', facility_count: 2 },
  { id: 'mohammadpur', name: 'Mohammadpur & Shyamoli', name_bn: 'মোহাম্মদপুর ও শ্যামলী', facility_count: 2 },
  { id: 'khilgaon', name: 'Khilgaon & Malibagh', name_bn: 'খিলগাঁও ও মালিবাগ', facility_count: 2 },
]

export const dhakaAreaMap = {
  gulshan: [
    { id: 'gulshan-1', name: 'Gulshan 1', name_bn: 'গুলশান ১' },
    { id: 'gulshan-2', name: 'Gulshan 2', name_bn: 'গুলশান ২' },
    { id: 'gulshan-south', name: 'Gulshan South / Police Plaza', name_bn: 'পুলিশ প্লাজা' },
  ],
  banani: [
    { id: 'banani-road-11', name: 'Banani Road 11', name_bn: 'বনানী ১১ নম্বর রোড' },
    { id: 'kemal-ataturk', name: 'Kemal Ataturk Ave', name_bn: 'কামাল আতাতুর্ক এভিনিউ' },
    { id: 'mohakhali', name: 'Mohakhali / DOHS', name_bn: 'মহাখালী' },
  ],
  dhanmondi: [
    { id: 'dhanmondi-27', name: 'Dhanmondi 27 / Rapa Plaza', name_bn: 'ধানমন্ডি ২৭' },
    { id: 'shimanto-square', name: 'Shimanto Square / Road 2', name_bn: 'সীমান্ত স্কয়ার' },
    { id: 'dhanmondi-lake', name: 'Dhanmondi Lake / Satmasjid Rd', name_bn: 'সাতমসজিদ রোড' },
    { id: 'new-market', name: 'New Market / Science Lab', name_bn: 'নিউমার্কেট' },
  ],
  tejgaon: [
    { id: 'panthapath', name: 'Panthapath / Bashundhara City', name_bn: 'পান্থপথ' },
    { id: 'kawran-bazar', name: 'Kawran Bazar', name_bn: 'কাওরান বাজার' },
    { id: 'farmgate', name: 'Farmgate', name_bn: 'ফার্মগেট' },
    { id: 'tejgaon-link', name: 'Tejgaon Link Road', name_bn: 'তেজগাঁও লিংক রোড' },
  ],
  motijheel: [
    { id: 'motijheel-ca', name: 'Motijheel / Dilkusha C/A', name_bn: 'মতিঝিল / দিলকুশা' },
    { id: 'paltan', name: 'Purana Paltan / Baitul Mukarram', name_bn: 'পল্টন' },
    { id: 'old-dhaka', name: 'Sadarghat / Old Dhaka', name_bn: 'সদরঘাট / পুরান ঢাকা' },
  ],
  uttara: [
    { id: 'uttara-sec-3', name: 'Uttara Sector 3', name_bn: 'উত্তরা সেক্টর ৩' },
    { id: 'uttara-sec-7', name: 'Uttara Sector 7', name_bn: 'উত্তরা সেক্টর ৭' },
    { id: 'uttara-sec-13', name: 'Uttara Sector 13 / Diabari', name_bn: 'সেক্টর ১৩ / দিয়াবাড়ি' },
    { id: 'nikunja-airport', name: 'Nikunja / Airport Road', name_bn: 'নিকুঞ্জ / এয়ারপোর্ট' },
  ],
  mirpur: [
    { id: 'mirpur-10', name: 'Mirpur 10 Circle', name_bn: 'মিরপুর ১০' },
    { id: 'mirpur-1', name: 'Mirpur 1 / Sony Square', name_bn: 'মিরপুর ১' },
    { id: 'mirpur-2', name: 'Mirpur 2 / Stadium', name_bn: 'মিরপুর ২' },
    { id: 'mirpur-dohs', name: 'Mirpur DOHS / Pallabi', name_bn: 'মিরপুর ডিওএইচএস' },
  ],
  badda: [
    { id: 'kuril-jamuna', name: 'Kuril / Jamuna Future Park', name_bn: 'কুড়িল / যমুনা ফিউচার পার্ক' },
    { id: 'bashundhara-ra', name: 'Bashundhara R/A', name_bn: 'বসুন্ধরা আ/এ' },
    { id: 'baridhara', name: 'Baridhara', name_bn: 'বারিধারা' },
    { id: 'merul-badda', name: 'Merul Badda', name_bn: 'মেরুল বাড্ডা' },
  ],
  shahbagh: [
    { id: 'shahbagh-square', name: 'Shahbagh / BSMMU', name_bn: 'শাহবাগ' },
    { id: 'du-tsc', name: 'Dhaka University / TSC', name_bn: 'ঢাকা বিশ্ববিদ্যালয় / টিএসসি' },
  ],
  mohammadpur: [
    { id: 'mohammadpur-town-hall', name: 'Mohammadpur / Tokyo Square', name_bn: 'মোহাম্মদপুর' },
    { id: 'shyamoli', name: 'Shyamoli Square', name_bn: 'শ্যামলী' },
  ],
  khilgaon: [
    { id: 'khilgaon-taltola', name: 'Khilgaon Taltola', name_bn: 'খিলগাঁও তালতলা' },
    { id: 'malibagh-mouchak', name: 'Malibagh / Mouchak', name_bn: 'মালিবাগ / মৌচাক' },
  ],
}

export const dhakaFacilities = [
  // ── 1. GULSHAN (6) ──────────────────────────────────────────────
  {
    id: 1,
    name: 'Gulshan-2 Smart On-Street Zone (DNCC)',
    thana: 'gulshan',
    area: 'gulshan-2',
    category: 'On-Street Zone (DNCC)',
    address_text: 'Road 58, 62 & Gulshan 2 Circular Rd, Dhaka 1212',
    latitude: 23.7935,
    longitude: 90.4145,
    distance: 0.3,
    vehicle_rates: [
      { rate_amount: '80', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '100', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
      { rate_amount: '30', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 60, available_slots: 24 }],
  },
  {
    id: 2,
    name: 'Gulshan-1 DIT Commercial Hub (Navana Tower)',
    thana: 'gulshan',
    area: 'gulshan-1',
    category: 'Commercial Garage',
    address_text: 'DIT Road, Gulshan-1 Circle, Dhaka 1212',
    latitude: 23.7808,
    longitude: 90.4178,
    distance: 0.5,
    vehicle_rates: [
      { rate_amount: '90', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '110', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
      { rate_amount: '30', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 45, available_slots: 12 }],
  },
  {
    id: 10,
    name: 'Police Plaza Concord Basement Parking',
    thana: 'gulshan',
    area: 'gulshan-south',
    category: 'Mall Basement',
    address_text: 'Plot 2, Road 144, Gulshan-1 South (Hatirjheel), Dhaka 1212',
    latitude: 23.7736,
    longitude: 90.4163,
    distance: 0.8,
    vehicle_rates: [
      { rate_amount: '60', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '80', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 140, available_slots: 52 }],
  },
  {
    id: 11,
    name: 'Pink City Shopping Complex Garage',
    thana: 'gulshan',
    area: 'gulshan-2',
    category: 'Mall Basement',
    address_text: 'Plot 15, Road 103, Gulshan-2, Dhaka 1212',
    latitude: 23.7924,
    longitude: 90.4148,
    distance: 0.4,
    vehicle_rates: [
      { rate_amount: '70', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '90', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
    ],
    availabilities: [{ total_slots: 55, available_slots: 18 }],
  },
  {
    id: 12,
    name: 'Gulshan-1 DNCC South Market Parking',
    thana: 'gulshan',
    area: 'gulshan-1',
    category: 'Public Market Lot',
    address_text: 'Gulshan Avenue, Gulshan-1, Dhaka 1212',
    latitude: 23.7812,
    longitude: 90.4165,
    distance: 0.6,
    vehicle_rates: [
      { rate_amount: '50', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 80, available_slots: 29 }],
  },
  {
    id: 13,
    name: 'Jabbar Tower & Road 42 Parking Bay',
    thana: 'gulshan',
    area: 'gulshan-2',
    category: 'Commercial Garage',
    address_text: 'House 42, Gulshan Avenue, Gulshan-2, Dhaka 1212',
    latitude: 23.7949,
    longitude: 90.4139,
    distance: 0.4,
    vehicle_rates: [
      { rate_amount: '80', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '100', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
    ],
    availabilities: [{ total_slots: 36, available_slots: 9 }],
  },

  // ── 2. BANANI & MOHAKHALI (5) ───────────────────────────────────
  {
    id: 3,
    name: 'Banani Kemal Ataturk Bay (Iqbal Centre)',
    thana: 'banani',
    area: 'kemal-ataturk',
    category: 'Commercial Garage',
    address_text: '42 Kemal Ataturk Avenue, Banani, Dhaka 1213',
    latitude: 23.7937,
    longitude: 90.4066,
    distance: 0.9,
    vehicle_rates: [
      { rate_amount: '70', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '90', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
      { rate_amount: '25', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 50, available_slots: 15 }],
  },
  {
    id: 14,
    name: 'Banani Road 11 Commercial Zone (DNCC)',
    thana: 'banani',
    area: 'banani-road-11',
    category: 'On-Street Zone (DNCC)',
    address_text: 'Road 11, Block F & G, Banani, Dhaka 1213',
    latitude: 23.7916,
    longitude: 90.4069,
    distance: 1.0,
    vehicle_rates: [
      { rate_amount: '60', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 70, available_slots: 21 }],
  },
  {
    id: 15,
    name: 'Banani Super Market Basement Garage',
    thana: 'banani',
    area: 'kemal-ataturk',
    category: 'Mall Basement',
    address_text: 'Block B, Kemal Ataturk Ave, Banani, Dhaka 1213',
    latitude: 23.7946,
    longitude: 90.4048,
    distance: 1.1,
    vehicle_rates: [
      { rate_amount: '50', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '70', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
    ],
    availabilities: [{ total_slots: 65, available_slots: 27 }],
  },
  {
    id: 16,
    name: 'SKS Tower Basement Parking (Mohakhali)',
    thana: 'banani',
    area: 'mohakhali',
    category: 'Mall Basement',
    address_text: '7 VIP Road, Mohakhali, Dhaka 1206',
    latitude: 23.7797,
    longitude: 90.4017,
    distance: 1.4,
    vehicle_rates: [
      { rate_amount: '60', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '80', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 110, available_slots: 43 }],
  },
  {
    id: 17,
    name: 'Mohakhali DOHS Gate Visitor Parking',
    thana: 'banani',
    area: 'mohakhali',
    category: 'Public Lot',
    address_text: 'Mohakhali DOHS Entrance Rd, Dhaka 1206',
    latitude: 23.7778,
    longitude: 90.4039,
    distance: 1.5,
    vehicle_rates: [
      { rate_amount: '40', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 40, available_slots: 14 }],
  },

  // ── 3. DHANMONDI & NEW MARKET (6) ───────────────────────────────
  {
    id: 6,
    name: 'Rapa Plaza & Dhanmondi 27 Square Parking',
    thana: 'dhanmondi',
    area: 'dhanmondi-27',
    category: 'Mall Basement',
    address_text: 'Road 27 (old) / 16 (new), Mirpur Rd, Dhanmondi, Dhaka 1209',
    latitude: 23.7544,
    longitude: 90.3765,
    distance: 1.8,
    vehicle_rates: [
      { rate_amount: '60', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '80', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 65, available_slots: 19 }],
  },
  {
    id: 18,
    name: 'Shimanto Square (Rifles Square) Multi-Level Parking',
    thana: 'dhanmondi',
    area: 'shimanto-square',
    category: 'Mall Basement',
    address_text: 'Road 2, Dhanmondi (Peelkhana Gate), Dhaka 1205',
    latitude: 23.7385,
    longitude: 90.3752,
    distance: 2.3,
    vehicle_rates: [
      { rate_amount: '50', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '70', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 120, available_slots: 46 }],
  },
  {
    id: 19,
    name: 'Dhanmondi Lake / Rabindra Sarobar Public Parking',
    thana: 'dhanmondi',
    area: 'dhanmondi-lake',
    category: 'Public Lot',
    address_text: 'Road 8A, Dhanmondi R/A, Dhaka 1209',
    latitude: 23.7466,
    longitude: 90.3738,
    distance: 2.0,
    vehicle_rates: [
      { rate_amount: '40', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '15', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 45, available_slots: 17 }],
  },
  {
    id: 20,
    name: 'Anam Rangs Plaza & Satmasjid Rd Parking',
    thana: 'dhanmondi',
    area: 'dhanmondi-lake',
    category: 'Mall Basement',
    address_text: 'Plot 61/A, Satmasjid Road, Road 6A, Dhanmondi 1209',
    latitude: 23.7418,
    longitude: 90.3749,
    distance: 2.1,
    vehicle_rates: [
      { rate_amount: '50', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '70', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
    ],
    availabilities: [{ total_slots: 48, available_slots: 11 }],
  },
  {
    id: 21,
    name: 'Metro Shopping Mall Basement Parking',
    thana: 'dhanmondi',
    area: 'dhanmondi-27',
    category: 'Mall Basement',
    address_text: 'Mirpur Road, Road 12A, Dhanmondi, Dhaka 1209',
    latitude: 23.7523,
    longitude: 90.3773,
    distance: 1.9,
    vehicle_rates: [
      { rate_amount: '50', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 60, available_slots: 22 }],
  },
  {
    id: 22,
    name: 'New Market & Gausia Municipal Parking Lot',
    thana: 'dhanmondi',
    area: 'new-market',
    category: 'On-Street Zone (DSCC)',
    address_text: 'Mirpur Rd, Near Gate 1, New Market, Dhaka 1205',
    latitude: 23.7332,
    longitude: 90.3837,
    distance: 2.7,
    vehicle_rates: [
      { rate_amount: '40', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 90, available_slots: 18 }],
  },

  // ── 4. TEJGAON, PANTHAPATH & FARMGATE (5) ───────────────────────
  {
    id: 5,
    name: 'Bashundhara City Shopping Mall Parking Complex',
    thana: 'tejgaon',
    area: 'panthapath',
    category: 'Multi-Level Garage',
    address_text: '13/Ka/1 Panthapath, Tejgaon, Dhaka 1215',
    latitude: 23.7513,
    longitude: 90.3906,
    distance: 1.5,
    vehicle_rates: [
      { rate_amount: '60', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '80', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 250, available_slots: 92 }],
  },
  {
    id: 23,
    name: 'Kawran Bazar TCB Bhaban & Trade Center Parking',
    thana: 'tejgaon',
    area: 'kawran-bazar',
    category: 'Commercial Garage',
    address_text: '1 Kawran Bazar C/A, Tejgaon, Dhaka 1215',
    latitude: 23.7507,
    longitude: 90.3933,
    distance: 1.6,
    vehicle_rates: [
      { rate_amount: '50', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '70', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 85, available_slots: 26 }],
  },
  {
    id: 24,
    name: 'Square Hospital & Panthapath Visitor Parking',
    thana: 'tejgaon',
    area: 'panthapath',
    category: 'Hospital Visitor Lot',
    address_text: '18/F Bir Uttam Qazi Nuruzzaman Sarak, West Panthapath, Dhaka 1205',
    latitude: 23.7529,
    longitude: 90.3816,
    distance: 1.7,
    vehicle_rates: [
      { rate_amount: '60', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '80', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
    ],
    availabilities: [{ total_slots: 75, available_slots: 19 }],
  },
  {
    id: 25,
    name: 'Farmgate Khamarbari & Flyover Parking Hub',
    thana: 'tejgaon',
    area: 'farmgate',
    category: 'Public Transit Lot',
    address_text: 'Kazi Nazrul Islam Ave, Farmgate, Dhaka 1215',
    latitude: 23.7568,
    longitude: 90.3904,
    distance: 1.4,
    vehicle_rates: [
      { rate_amount: '40', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 65, available_slots: 23 }],
  },
  {
    id: 26,
    name: 'Shanta Western Tower Parking (Tejgaon Link Rd)',
    thana: 'tejgaon',
    area: 'tejgaon-link',
    category: 'Commercial Garage',
    address_text: '186 Bir Uttam Mir Shawkat Sarak, Tejgaon I/A, Dhaka 1208',
    latitude: 23.7671,
    longitude: 90.4057,
    distance: 1.2,
    vehicle_rates: [
      { rate_amount: '70', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '90', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
    ],
    availabilities: [{ total_slots: 95, available_slots: 34 }],
  },

  // ── 5. MOTIJHEEL, PALTAN & OLD DHAKA (5) ────────────────────────
  {
    id: 4,
    name: 'City Centre Multi-Level Automated Garage (DSCC)',
    thana: 'motijheel',
    area: 'motijheel-ca',
    category: 'Multi-Level Garage',
    address_text: '90/1 Motijheel C/A (Dilkusha), Dhaka 1000',
    latitude: 23.7294,
    longitude: 90.4175,
    distance: 2.8,
    vehicle_rates: [
      { rate_amount: '80', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '100', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
      { rate_amount: '30', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 200, available_slots: 64 }],
  },
  {
    id: 27,
    name: 'Dilkusha & Shapla Chattar DSCC Parking Zone',
    thana: 'motijheel',
    area: 'motijheel-ca',
    category: 'On-Street Zone (DSCC)',
    address_text: 'Dilkusha Commercial Area, Motijheel, Dhaka 1000',
    latitude: 23.7272,
    longitude: 90.4195,
    distance: 3.0,
    vehicle_rates: [
      { rate_amount: '50', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 110, available_slots: 31 }],
  },
  {
    id: 28,
    name: 'Baitul Mukarram & Purana Paltan Parking Plaza',
    thana: 'motijheel',
    area: 'paltan',
    category: 'Public Lot',
    address_text: 'Topkhana Rd, Purana Paltan, Dhaka 1000',
    latitude: 23.7298,
    longitude: 90.4117,
    distance: 2.6,
    vehicle_rates: [
      { rate_amount: '50', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 90, available_slots: 28 }],
  },
  {
    id: 29,
    name: 'Kakrail & Ramna Civic Parking Bay',
    thana: 'motijheel',
    area: 'paltan',
    category: 'Public Lot',
    address_text: 'VIP Road, Kakrail Intersection, Dhaka 1000',
    latitude: 23.7388,
    longitude: 90.4024,
    distance: 2.2,
    vehicle_rates: [
      { rate_amount: '40', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '15', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 50, available_slots: 19 }],
  },
  {
    id: 30,
    name: 'Sadarghat & Bahadur Shah Park Public Parking',
    thana: 'motijheel',
    area: 'old-dhaka',
    category: 'On-Street Zone (DSCC)',
    address_text: 'Chittaranjan Ave, Sadarghat, Old Dhaka 1100',
    latitude: 23.7082,
    longitude: 90.4119,
    distance: 4.1,
    vehicle_rates: [
      { rate_amount: '40', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 70, available_slots: 16 }],
  },

  // ── 6. UTTARA & AIRPORT (6) ─────────────────────────────────────
  {
    id: 8,
    name: 'Rajlaxmi Complex Parking Zone (Uttara Sec 3)',
    thana: 'uttara',
    area: 'uttara-sec-3',
    category: 'Mall Basement',
    address_text: 'Dhaka-Mymensingh Hwy, Sector 3, Uttara, Dhaka 1230',
    latitude: 23.8640,
    longitude: 90.3989,
    distance: 4.5,
    vehicle_rates: [
      { rate_amount: '50', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '70', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 55, available_slots: 19 }],
  },
  {
    id: 31,
    name: 'Mascot Plaza Basement Parking (Uttara Sec 7)',
    thana: 'uttara',
    area: 'uttara-sec-7',
    category: 'Mall Basement',
    address_text: '107/A Sonargaon Janapath, Sector 7, Uttara, Dhaka 1230',
    latitude: 23.8750,
    longitude: 90.3980,
    distance: 4.9,
    vehicle_rates: [
      { rate_amount: '50', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '70', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
    ],
    availabilities: [{ total_slots: 70, available_slots: 26 }],
  },
  {
    id: 32,
    name: 'North Tower Commercial Garage (Uttara Sec 7)',
    thana: 'uttara',
    area: 'uttara-sec-7',
    category: 'Mall Basement',
    address_text: 'Plot 107, Sonargaon Janapath, Sector 7, Uttara, Dhaka 1230',
    latitude: 23.8736,
    longitude: 90.4001,
    distance: 4.8,
    vehicle_rates: [
      { rate_amount: '60', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 85, available_slots: 33 }],
  },
  {
    id: 33,
    name: 'Zamzam Tower Parking Bay (Uttara Sec 13)',
    thana: 'uttara',
    area: 'uttara-sec-13',
    category: 'Mall Basement',
    address_text: 'Sonargaon Janapath, Sector 13, Uttara, Dhaka 1230',
    latitude: 23.8713,
    longitude: 90.3894,
    distance: 5.1,
    vehicle_rates: [
      { rate_amount: '50', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 60, available_slots: 24 }],
  },
  {
    id: 34,
    name: 'Nikunja-2 Airport Road Park & Ride',
    thana: 'uttara',
    area: 'nikunja-airport',
    category: 'Park & Ride',
    address_text: 'Road 14, Nikunja-2, Airport Rd, Dhaka 1229',
    latitude: 23.8292,
    longitude: 90.4188,
    distance: 3.1,
    vehicle_rates: [
      { rate_amount: '50', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '70', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
    ],
    availabilities: [{ total_slots: 100, available_slots: 47 }],
  },
  {
    id: 35,
    name: 'Uttara North (Diabari) Metro Station Park & Ride',
    thana: 'uttara',
    area: 'uttara-sec-13',
    category: 'Park & Ride',
    address_text: 'Metro Rail Depot Rd, Diabari, Uttara, Dhaka 1230',
    latitude: 23.8768,
    longitude: 90.3547,
    distance: 5.8,
    vehicle_rates: [
      { rate_amount: '40', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '15', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 180, available_slots: 88 }],
  },

  // ── 7. MIRPUR (5) ───────────────────────────────────────────────
  {
    id: 9,
    name: 'Mirpur DOHS Avenue 3 Secure Parking',
    thana: 'mirpur',
    area: 'mirpur-dohs',
    category: 'Commercial Garage',
    address_text: 'Avenue 3, Road 12, Mirpur DOHS, Dhaka 1216',
    latitude: 23.8086,
    longitude: 90.3675,
    distance: 3.0,
    vehicle_rates: [
      { rate_amount: '50', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '70', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
    ],
    availabilities: [{ total_slots: 60, available_slots: 22 }],
  },
  {
    id: 36,
    name: 'Mirpur 10 Circle & Shah Ali Plaza Parking',
    thana: 'mirpur',
    area: 'mirpur-10',
    category: 'Mall Basement',
    address_text: 'Begum Rokeya Sarani, Mirpur 10, Dhaka 1216',
    latitude: 23.8069,
    longitude: 90.3687,
    distance: 2.9,
    vehicle_rates: [
      { rate_amount: '40', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 75, available_slots: 21 }],
  },
  {
    id: 37,
    name: 'Sony Square (Mirpur 1) Basement Parking',
    thana: 'mirpur',
    area: 'mirpur-1',
    category: 'Mall Basement',
    address_text: 'Plot 1, Zoo Road, Mirpur-1, Dhaka 1216',
    latitude: 23.7995,
    longitude: 90.3532,
    distance: 3.5,
    vehicle_rates: [
      { rate_amount: '50', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 95, available_slots: 37 }],
  },
  {
    id: 38,
    name: 'Mirpur 2 Sher-e-Bangla Stadium Public Lot',
    thana: 'mirpur',
    area: 'mirpur-2',
    category: 'Public Lot',
    address_text: 'Stadium Rd, Section 2, Mirpur, Dhaka 1216',
    latitude: 23.8020,
    longitude: 90.3615,
    distance: 3.2,
    vehicle_rates: [
      { rate_amount: '40', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '15', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 130, available_slots: 58 }],
  },
  {
    id: 39,
    name: 'Mirpur 11 & Pallabi Metro Corridor Parking',
    thana: 'mirpur',
    area: 'mirpur-dohs',
    category: 'Park & Ride',
    address_text: 'Mirpur 11 Bus Stand, Begum Rokeya Sarani, Dhaka 1216',
    latitude: 23.8235,
    longitude: 90.3647,
    distance: 3.8,
    vehicle_rates: [
      { rate_amount: '40', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '15', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 70, available_slots: 31 }],
  },

  // ── 8. BADDA, KURIL & BARIDHARA (4) ─────────────────────────────
  {
    id: 7,
    name: 'Jamuna Future Park Multi-Level Basement Bay',
    thana: 'badda',
    area: 'kuril-jamuna',
    category: 'Multi-Level Garage',
    address_text: 'KA-244, Kuril, Pragati Sarani, Dhaka 1229',
    latitude: 23.8139,
    longitude: 90.4256,
    distance: 2.2,
    vehicle_rates: [
      { rate_amount: '50', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '70', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 300, available_slots: 128 }],
  },
  {
    id: 40,
    name: 'Evercare Hospital & Bashundhara R/A Block D Parking',
    thana: 'badda',
    area: 'bashundhara-ra',
    category: 'Hospital Visitor Lot',
    address_text: 'Plot 81, Block E, Bashundhara R/A, Dhaka 1229',
    latitude: 23.8101,
    longitude: 90.4314,
    distance: 2.5,
    vehicle_rates: [
      { rate_amount: '60', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '80', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
    ],
    availabilities: [{ total_slots: 110, available_slots: 34 }],
  },
  {
    id: 41,
    name: 'Baridhara UN Road & Diplomatic Zone Parking',
    thana: 'badda',
    area: 'baridhara',
    category: 'Public Lot',
    address_text: 'UN Road, Block J, Baridhara, Dhaka 1212',
    latitude: 23.8026,
    longitude: 90.4220,
    distance: 1.4,
    vehicle_rates: [
      { rate_amount: '60', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '80', vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
    ],
    availabilities: [{ total_slots: 45, available_slots: 16 }],
  },
  {
    id: 42,
    name: 'Merul Badda Pragati Sarani Commercial Lot',
    thana: 'badda',
    area: 'merul-badda',
    category: 'Commercial Garage',
    address_text: 'Kha-224 Pragati Sarani, Merul Badda, Dhaka 1212',
    latitude: 23.7729,
    longitude: 90.4257,
    distance: 1.6,
    vehicle_rates: [
      { rate_amount: '40', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 55, available_slots: 22 }],
  },

  // ── 9. SHAHBAGH & RAMNA (2) ─────────────────────────────────────
  {
    id: 43,
    name: 'Shahbagh National Museum & BSMMU Visitor Parking',
    thana: 'shahbagh',
    area: 'shahbagh-square',
    category: 'Public Lot',
    address_text: 'Shahbagh Square, Ramna, Dhaka 1000',
    latitude: 23.7378,
    longitude: 90.3953,
    distance: 2.3,
    vehicle_rates: [
      { rate_amount: '40', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '15', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 80, available_slots: 27 }],
  },
  {
    id: 44,
    name: 'Dhaka University TSC & Suhrawardy Gate Parking',
    thana: 'shahbagh',
    area: 'du-tsc',
    category: 'Public Lot',
    address_text: 'TSC Circle, University of Dhaka, Dhaka 1000',
    latitude: 23.7322,
    longitude: 90.3959,
    distance: 2.5,
    vehicle_rates: [
      { rate_amount: '30', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '15', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 50, available_slots: 18 }],
  },

  // ── 10. MOHAMMADPUR & SHYAMOLI (2) ──────────────────────────────
  {
    id: 45,
    name: 'Tokyo Square & Japan Garden City Parking',
    thana: 'mohammadpur',
    area: 'mohammadpur-town-hall',
    category: 'Mall Basement',
    address_text: 'Ring Road, Mohammadpur, Dhaka 1207',
    latitude: 23.7658,
    longitude: 90.3584,
    distance: 2.8,
    vehicle_rates: [
      { rate_amount: '50', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 110, available_slots: 42 }],
  },
  {
    id: 46,
    name: 'Shyamoli Square Shopping Mall Basement Parking',
    thana: 'mohammadpur',
    area: 'shyamoli',
    category: 'Mall Basement',
    address_text: 'Mirpur Road, Shyamoli, Dhaka 1207',
    latitude: 23.7745,
    longitude: 90.3654,
    distance: 2.6,
    vehicle_rates: [
      { rate_amount: '50', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 85, available_slots: 31 }],
  },

  // ── 11. KHILGAON & MALIBAGH (2) ─────────────────────────────────
  {
    id: 47,
    name: 'Khilgaon Taltola City Corporation Market Parking',
    thana: 'khilgaon',
    area: 'khilgaon-taltola',
    category: 'Public Market Lot',
    address_text: 'Taltola Market Rd, Khilgaon, Dhaka 1219',
    latitude: 23.7516,
    longitude: 90.4223,
    distance: 2.4,
    vehicle_rates: [
      { rate_amount: '40', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '15', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 50, available_slots: 19 }],
  },
  {
    id: 48,
    name: 'Fortune Shopping Mall Parking (Mouchak / Malibagh)',
    thana: 'khilgaon',
    area: 'malibagh-mouchak',
    category: 'Mall Basement',
    address_text: '72 Outer Circular Rd, Malibagh, Dhaka 1217',
    latitude: 23.7463,
    longitude: 90.4126,
    distance: 2.1,
    vehicle_rates: [
      { rate_amount: '50', vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: '20', vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: 75, available_slots: 26 }],
  },
]

// 60+ Additional Real Dhaka Parking Locations (Total: 108 Real Dhaka Hubs)
const extraRealDhakaLocations = [
  // Gulshan (+6 -> 12)
  [49, 'The Westin Dhaka Basement Parking', 'gulshan', 'gulshan-2', 'Hotel Basement', 'Main Gulshan Ave, Plot 01, Road 45, Gulshan-2, Dhaka 1212', 23.7933, 90.4149, 80, 100, 30, 120, 42],
  [50, 'Renaissance Dhaka Gulshan Hotel Parking', 'gulshan', 'gulshan-1', 'Hotel Basement', '78 Gulshan Ave, Gulshan-1, Dhaka 1212', 23.7819, 90.4170, 80, 100, 30, 90, 31],
  [51, 'Amari Dhaka Basement Parking', 'gulshan', 'gulshan-2', 'Hotel Basement', '47 Road 41, Gulshan-2, Dhaka 1212', 23.7912, 90.4158, 70, 90, 25, 70, 22],
  [52, 'Unimart & Chef’s Table Gulshan-2 Parking', 'gulshan', 'gulshan-2', 'Mall Basement', 'Road 90, Gulshan-2, Dhaka 1212', 23.7955, 90.4177, 60, 80, 20, 110, 38],
  [53, 'United Hospital Visitor Parking Lot', 'gulshan', 'gulshan-2', 'Hospital Visitor Lot', 'Plot 15, Road 71, Gulshan-2, Dhaka 1212', 23.8047, 90.4156, 60, 80, 20, 130, 44],
  [54, 'Labaid / Gulshan-1 Link Rd Commercial Bay', 'gulshan', 'gulshan-1', 'Commercial Garage', 'Plot 16, Road 136, Gulshan-1, Dhaka 1212', 23.7795, 90.4188, 70, 90, 25, 50, 17],

  // Banani & Mohakhali (+5 -> 10)
  [55, 'Sheraton Dhaka (Banani) Basement Garage', 'banani', 'kemal-ataturk', 'Hotel Basement', '44 Kemal Ataturk Ave, Banani, Dhaka 1213', 23.7939, 90.4055, 80, 100, 30, 140, 48],
  [56, 'Abedin Tower & Kemal Ataturk Parking', 'banani', 'kemal-ataturk', 'Commercial Garage', '35 Kemal Ataturk Ave, Banani, Dhaka 1213', 23.7933, 90.4045, 70, 90, 25, 60, 19],
  [57, 'Banani Chairman Bari Public Parking', 'banani', 'banani-road-11', 'Public Lot', 'Airport Rd, Chairman Bari, Banani, Dhaka 1213', 23.7885, 90.4021, 50, 70, 20, 55, 21],
  [58, 'icddr,b / Mohakhali Health Complex Parking', 'banani', 'mohakhali', 'Hospital Visitor Lot', '68 Shaheed Tajuddin Ahmed Sarani, Mohakhali, Dhaka 1212', 23.7770, 90.4002, 40, 60, 15, 80, 29],
  [59, 'Titumir College & Mohakhali Bus Terminal Lot', 'banani', 'mohakhali', 'Public Transit Lot', 'AK Khandakar Rd, Mohakhali, Dhaka 1212', 23.7787, 90.4084, 40, 60, 15, 75, 24],

  // Dhanmondi & New Market (+6 -> 12)
  [60, 'Labaid Specialized Hospital Parking (Dhanmondi)', 'dhanmondi', 'dhanmondi-lake', 'Hospital Visitor Lot', 'House 06, Road 04, Dhanmondi, Dhaka 1205', 23.7412, 90.3827, 60, 80, 20, 95, 28],
  [61, 'Ibn Sina Hospital Parking (Dhanmondi 15)', 'dhanmondi', 'dhanmondi-lake', 'Hospital Visitor Lot', 'House 48, Road 9/A, Satmasjid Rd, Dhanmondi 1209', 23.7445, 90.3712, 50, 70, 20, 70, 21],
  [62, 'Genetic Plaza & Dhanmondi 27 Parking', 'dhanmondi', 'dhanmondi-27', 'Mall Basement', 'Plot 16, Road 27 (old), Dhanmondi, Dhaka 1209', 23.7538, 90.3749, 60, 80, 20, 55, 16],
  [63, 'Orchard Point Basement Parking (Road 7)', 'dhanmondi', 'dhanmondi-lake', 'Mall Basement', 'Plot 17, Road 7, Mirpur Rd, Dhanmondi 1205', 23.7438, 90.3820, 50, 70, 20, 50, 18],
  [64, 'Mascot / Science Lab City College Zone', 'dhanmondi', 'new-market', 'Public Lot', 'Mirpur Rd, Science Laboratory Intersection, Dhaka 1205', 23.7389, 90.3834, 40, 60, 15, 65, 23],
  [65, 'Nilkhet & Katabon Book Market Parking', 'dhanmondi', 'new-market', 'On-Street Zone (DSCC)', 'Nilkhet Rd, Near Dhaka University Gate, Dhaka 1205', 23.7336, 90.3861, 40, 60, 15, 70, 20],

  // Tejgaon, Panthapath & Farmgate (+6 -> 11)
  [66, 'BRB Hospital Basement Parking (Panthapath)', 'tejgaon', 'panthapath', 'Hospital Visitor Lot', '77/A East Rajabazar, West Panthapath, Dhaka 1215', 23.7524, 90.3835, 60, 80, 20, 80, 27],
  [67, 'Hotel Sonargaon (Pan Pacific) Parking', 'tejgaon', 'kawran-bazar', 'Hotel Basement', '107 Kazi Nazrul Islam Ave, Kawran Bazar, Dhaka 1215', 23.7495, 90.3941, 80, 100, 30, 180, 65],
  [68, 'SAARC Fountain & PetroBangla Zone Parking', 'tejgaon', 'kawran-bazar', 'On-Street Zone (DNCC)', 'Kawran Bazar C/A, Dhaka 1215', 23.7501, 90.3924, 50, 70, 20, 60, 19],
  [69, 'Bijoy Sarani & Bangabandhu Novo Theatre Lot', 'tejgaon', 'farmgate', 'Public Lot', 'Bijoy Sarani, Tejgaon, Dhaka 1215', 23.7634, 90.3887, 40, 60, 15, 120, 54],
  [70, 'Nakhalpara / Tejgaon Rail Crossing Hub', 'tejgaon', 'tejgaon-link', 'Public Lot', 'Shaheed Tajuddin Ahmed Sarani, Tejgaon, Dhaka 1208', 23.7652, 90.3992, 40, 60, 15, 50, 18],
  [71, 'Aarong Tejgaon Flagship Basement Parking', 'tejgaon', 'tejgaon-link', 'Mall Basement', 'Tejgaon-Gulshan Link Rd, Dhaka 1208', 23.7690, 90.4071, 50, 70, 20, 85, 32],

  // Motijheel, Paltan & Old Dhaka (+7 -> 12)
  [72, 'Bangladesh Bank & Sena Kalyan Bhaban Parking', 'motijheel', 'motijheel-ca', 'Commercial Garage', '195 Motijheel C/A, Dhaka 1000', 23.7263, 90.4209, 60, 80, 20, 110, 36],
  [73, 'Kamalapur Railway Station Public Parking', 'motijheel', 'motijheel-ca', 'Park & Ride', 'Atish Dipankar Rd, Kamalapur, Dhaka 1217', 23.7320, 90.4264, 40, 60, 15, 160, 59],
  [74, 'Bangabandhu National Stadium & Polton Lot', 'motijheel', 'paltan', 'Public Lot', 'Stadium Market, Purana Paltan, Dhaka 1000', 23.7282, 90.4133, 40, 60, 15, 130, 48],
  [75, 'Gulistan & Bangabhaban North Zone Parking', 'motijheel', 'paltan', 'On-Street Zone (DSCC)', 'Bangabandhu Ave, Gulistan, Dhaka 1000', 23.7252, 90.4114, 40, 60, 15, 85, 22],
  [76, 'Ahsan Manzil & Islampur Public Lot', 'motijheel', 'old-dhaka', 'Public Lot', 'Islampur Rd, Old Dhaka 1100', 23.7086, 90.4060, 40, 60, 15, 55, 14],
  [77, 'Lalbagh Fort Visitor Parking Zone', 'motijheel', 'old-dhaka', 'Public Lot', 'Lalbagh Rd, Old Dhaka 1211', 23.7189, 90.3881, 40, 60, 15, 70, 25],
  [78, 'Mitford Hospital & Babubazar Bridge Lot', 'motijheel', 'old-dhaka', 'Hospital Visitor Lot', 'Mitford Rd, Old Dhaka 1100', 23.7116, 90.4012, 40, 60, 15, 65, 18],

  // Uttara & Airport (+7 -> 13)
  [79, 'Hazrat Shahjalal Int’l Airport Multi-Level Car Park', 'uttara', 'nikunja-airport', 'Multi-Level Garage', 'Airport Rd, Kurmitola, Dhaka 1229', 23.8433, 90.4029, 80, 100, 30, 400, 145],
  [80, 'Le Méridien Dhaka Basement Garage', 'uttara', 'nikunja-airport', 'Hotel Basement', '79/A Commercial Area, Airport Rd, Nikunja-2, Dhaka 1229', 23.8315, 90.4170, 80, 100, 30, 150, 58],
  [81, 'Radisson Blu Water Garden Parking', 'uttara', 'nikunja-airport', 'Hotel Basement', 'Airport Rd, Dhaka Cantonment, Dhaka 1206', 23.8165, 90.4083, 80, 100, 30, 160, 62],
  [82, 'Uttara Sector 11 Zamzam & Milestone Zone', 'uttara', 'uttara-sec-13', 'Public Lot', 'Gareeb-E-Newaz Ave, Sector 11, Uttara, Dhaka 1230', 23.8758, 90.3897, 50, 70, 20, 65, 24],
  [83, 'Uttara Center Metro Station Park & Ride', 'uttara', 'uttara-sec-13', 'Park & Ride', 'Avenue 4, Sector 15, Uttara, Dhaka 1230', 23.8601, 90.3563, 40, 60, 15, 140, 66],
  [84, 'Jasimuddin Road / Uttara Sector 3 Hub', 'uttara', 'uttara-sec-3', 'Public Lot', 'Jasimuddin Ave, Sector 3, Uttara, Dhaka 1230', 23.8615, 90.4005, 50, 70, 20, 60, 21],
  [85, 'House Building & Azampur Market Parking', 'uttara', 'uttara-sec-7', 'Public Market Lot', 'Dhaka-Mymensingh Hwy, Azampur, Uttara, Dhaka 1230', 23.8687, 90.4009, 40, 60, 15, 75, 23],

  // Mirpur (+7 -> 12)
  [86, 'Bangladesh National Zoo Public Parking (Mirpur 1)', 'mirpur', 'mirpur-1', 'Public Lot', 'Chiriakhana Rd, Mirpur-1, Dhaka 1216', 23.8124, 90.3471, 40, 60, 15, 180, 76],
  [87, 'National Botanical Garden Visitor Lot', 'mirpur', 'mirpur-1', 'Public Lot', 'Botanical Garden Rd, Mirpur-1, Dhaka 1216', 23.8169, 90.3484, 40, 60, 15, 120, 52],
  [88, 'Mirpur 12 Metro Station Park & Ride', 'mirpur', 'mirpur-dohs', 'Park & Ride', 'Pallabi / Mirpur 12 Bus Stand, Dhaka 1216', 23.8286, 90.3640, 40, 60, 15, 110, 44],
  [89, 'Shewrapara Metro & Begum Rokeya Sarani Lot', 'mirpur', 'mirpur-10', 'Park & Ride', 'West Shewrapara, Mirpur, Dhaka 1216', 23.7916, 90.3752, 40, 60, 15, 70, 27],
  [90, 'Kazipara Metro Corridor Parking Bay', 'mirpur', 'mirpur-10', 'Park & Ride', 'Kazipara, Begum Rokeya Sarani, Mirpur, Dhaka 1216', 23.7985, 90.3728, 40, 60, 15, 65, 22],
  [91, 'Agargaon IDB Bhaban (BCS Computer City) Parking', 'mirpur', 'mirpur-10', 'Commercial Garage', 'E/8-A Begum Rokeya Sarani, Agargaon, Dhaka 1207', 23.7782, 90.3802, 50, 70, 20, 130, 46],
  [92, 'Liberation War Museum & Agargaon Civic Lot', 'mirpur', 'mirpur-10', 'Public Lot', 'F-11/A & F-11/B Civic Sector, Agargaon, Dhaka 1207', 23.7760, 90.3765, 40, 60, 15, 90, 38],

  // Badda, Kuril & Baridhara (+6 -> 10)
  [93, 'Bashundhara R/A North South University Gate Lot', 'badda', 'bashundhara-ra', 'Public Lot', 'Plot 15, Block B, Bashundhara R/A, Dhaka 1229', 23.8151, 90.4255, 50, 70, 20, 80, 29],
  [94, 'IUB & Grameenphone House Zone Parking', 'badda', 'bashundhara-ra', 'Commercial Garage', 'Plot 16, Block B, Bashundhara R/A, Dhaka 1229', 23.8156, 90.4275, 50, 70, 20, 75, 24],
  [95, 'Natun Bazar & Madani Ave (100 Feet) Lot', 'badda', 'baridhara', 'Public Lot', 'Madani Ave, Vatara / Natun Bazar, Dhaka 1212', 23.7976, 90.4239, 40, 60, 15, 65, 21],
  [96, 'Baridhara DOHS Convention Center Parking', 'badda', 'baridhara', 'Commercial Garage', 'Road 1, Baridhara DOHS, Dhaka 1206', 23.8123, 90.4121, 50, 70, 20, 95, 37],
  [97, 'Badda Link Road & Gulshan-Badda Bridge Lot', 'badda', 'merul-badda', 'Public Lot', 'Pragati Sarani, Middle Badda, Dhaka 1212', 23.7805, 90.4263, 40, 60, 15, 55, 17],
  [98, 'BRAC University Merul Badda Campus Zone', 'badda', 'merul-badda', 'Public Lot', 'Kha 224 Bir Uttam Rafiqul Islam Ave, Merul Badda, Dhaka 1212', 23.7723, 90.4244, 50, 70, 20, 80, 26],

  // Shahbagh & Ramna (+4 -> 6)
  [99, 'BIRDEM General Hospital Parking (Shahbagh)', 'shahbagh', 'shahbagh-square', 'Hospital Visitor Lot', '122 Kazi Nazrul Islam Ave, Shahbagh, Dhaka 1000', 23.7393, 90.3964, 50, 70, 20, 90, 27],
  [100, 'Dhaka Medical College Hospital Visitor Lot', 'shahbagh', 'du-tsc', 'Hospital Visitor Lot', 'Secretariat Rd, Dhaka 1000', 23.7258, 90.3976, 40, 60, 15, 110, 31],
  [101, 'Bangladesh Shilpakala Academy Parking (Segunbagicha)', 'shahbagh', 'shahbagh-square', 'Public Lot', '14/3 Segunbagicha, Ramna, Dhaka 1000', 23.7366, 90.4039, 40, 60, 15, 85, 34],
  [102, 'Banglamotor & Eskaton Garden Civic Parking', 'shahbagh', 'shahbagh-square', 'Public Lot', 'Kazi Nazrul Islam Ave, Banglamotor, Dhaka 1000', 23.7460, 90.3951, 50, 70, 20, 60, 19],

  // Mohammadpur & Shyamoli (+3 -> 5)
  [103, 'Tajmahal Road & Town Hall Market Lot', 'mohammadpur', 'mohammadpur-town-hall', 'Public Market Lot', 'Tajmahal Rd, Mohammadpur, Dhaka 1207', 23.7634, 90.3627, 40, 60, 15, 65, 22],
  [104, 'Suhrawardy Medical College & Hospital Lot', 'mohammadpur', 'shyamoli', 'Hospital Visitor Lot', 'Sher-e-Bangla Nagar, College Gate, Dhaka 1207', 23.7697, 90.3712, 40, 60, 15, 100, 34],
  [105, 'National Parliament (Jatiya Sangsad) South Plaza Lot', 'mohammadpur', 'shyamoli', 'Public Lot', 'Manik Mia Ave, Sher-e-Bangla Nagar, Dhaka 1207', 23.7615, 90.3788, 40, 60, 15, 140, 61],

  // Khilgaon & Malibagh (+3 -> 5)
  [106, 'Mouchak Market & Siddheshwari Zone Parking', 'khilgaon', 'malibagh-mouchak', 'Public Market Lot', 'Malibagh Moor, Outer Circular Rd, Dhaka 1217', 23.7453, 90.4119, 40, 60, 15, 60, 18],
  [107, 'Rampura TV Bhaban & Hatirjheel East Gate Lot', 'khilgaon', 'khilgaon-taltola', 'Public Lot', 'DIT Road, Rampura, Dhaka 1219', 23.7612, 90.4204, 40, 60, 15, 70, 25],
  [108, 'Bashabo & Khilgaon Railgate Community Parking', 'khilgaon', 'khilgaon-taltola', 'Public Lot', 'Khilgaon Chowdhurypara, Dhaka 1219', 23.7492, 90.4258, 40, 60, 15, 55, 20],
]

for (const [id, name, thana, area, category, address_text, latitude, longitude, carRate, suvRate, bikeRate, totalSlots, availSlots] of extraRealDhakaLocations) {
  dhakaFacilities.push({
    id,
    name,
    thana,
    area,
    category,
    address_text,
    latitude,
    longitude,
    distance: Number((1.0 + (id % 40) * 0.1).toFixed(1)),
    vehicle_rates: [
      { rate_amount: String(carRate), vehicle_type: { name: 'Car/Sedan', slug: 'car' } },
      { rate_amount: String(suvRate), vehicle_type: { name: 'SUV/4x4', slug: 'suv' } },
      { rate_amount: String(bikeRate), vehicle_type: { name: 'Motorbike', slug: 'bike' } },
    ],
    availabilities: [{ total_slots: totalSlots, available_slots: availSlots }],
  })
}

// Keep dhakaThanaOptions facility counts dynamically synced with dhakaFacilities
for (const opt of dhakaThanaOptions) {
  opt.facility_count = dhakaFacilities.filter((f) => f.thana === opt.id).length
}

/**
 * Generates Google Street View embed URL for a given coordinate.
 */
export function getStreetViewEmbedUrl(lat, lng) {
  const fLat = Number(lat)
  const fLng = Number(lng)
  if (isNaN(fLat) || isNaN(fLng)) return ''
  return `https://maps.google.com/maps?q=&layer=c&cbll=${fLat},${fLng}&cbp=11,0,0,0,0&output=svembed`
}

/**
 * Generates keyless Google Maps Satellite Embed URL for a given coordinate.
 */
export function getGoogleMapsEmbedUrl(lat, lng) {
  const fLat = Number(lat)
  const fLng = Number(lng)
  if (isNaN(fLat) || isNaN(fLng)) return ''
  return `https://maps.google.com/maps?q=${fLat},${fLng}&t=k&z=18&output=embed`
}

/**
 * Generates external Google Maps Street View URL.
 */
export function getGoogleMapsStreetViewUrl(lat, lng) {
  const fLat = Number(lat)
  const fLng = Number(lng)
  if (isNaN(fLat) || isNaN(fLng)) return 'https://www.google.com/maps'
  return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${fLat},${fLng}`
}

/**
 * Generates an authentic real-world aerial/street-level preview image URL for a facility.
 * Uses Google Street View Static API if VITE_GOOGLE_MAPS_API_KEY is configured;
 * otherwise computes the exact Esri World Imagery high-res satellite tile for the building's GPS coordinates.
 */
export function getFacilityPreviewImageUrl(lat, lng) {
  const fLat = Number(lat)
  const fLng = Number(lng)
  if (isNaN(fLat) || isNaN(fLng)) return ''

  const apiKey = import.meta.env?.VITE_GOOGLE_MAPS_API_KEY
  if (apiKey) {
    return `https://maps.googleapis.com/maps/api/streetview?size=640x360&location=${fLat},${fLng}&fov=95&pitch=5&key=${encodeURIComponent(apiKey)}`
  }

  // Exact Slippy Map tile coordinates at zoom 18 for Esri World Imagery
  const zoom = 18
  const n = Math.pow(2, zoom)
  const x = Math.floor(((fLng + 180) / 360) * n)
  const latRad = (fLat * Math.PI) / 180
  const y = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n)

  return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${zoom}/${y}/${x}`
}
