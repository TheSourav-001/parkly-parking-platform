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
