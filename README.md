<div align="center">
  <img src="frontend/public/logo.png" alt="Parkly Logo" width="84" />
  <h1>Parkly — AI-Powered Smart Parking Platform</h1>
  <p><strong>Dhaka-first parking discovery, live operator-reported availability, and online bay reservation.</strong></p>

  <p>
    <img src="https://img.shields.io/badge/Frontend-Vue%203%20%2B%20Vite-42b883?style=flat-square" alt="Vue 3 + Vite" />
    <img src="https://img.shields.io/badge/Backend-Laravel%2012-ff2d20?style=flat-square" alt="Laravel 12" />
    <img src="https://img.shields.io/badge/Database-MySQL%20%2F%20SQLite-00758f?style=flat-square" alt="Database" />
    <img src="https://img.shields.io/badge/License-MIT-0e7a66?style=flat-square" alt="License" />
  </p>
</div>

---

## 01 · Project Identity
- **Project Name:** Parkly
- **Tagline:** Find your space. Park with confidence.
- **Repository:** [TheSourav-001/parkly-parking-platform](https://github.com/TheSourav-001/parkly-parking-platform)
- **Documentation:** [Design & Architecture Specs](docs/parking-details-spec.md)

---

## 02 · Project Overview
**Parkly** is a full-stack parking discovery, reservation, and AI-assisted guidance platform tailored for Dhaka's commercial and public parking hubs.

- **Problem Statement:** Drivers in Dhaka face unpredictable parking availability, unclear hourly rates, and zero advance bay reservation.
- **Objectives:** Provide accurate, database-backed facility discovery across Dhaka's zones, vehicle-specific pricing, operator-reported slot availability, and seamless online booking.
- **Target Users:** Daily commuters, families, corporate visitors, parking operators, and platform administrators.

---

## 03 · Product Experience
Parkly supports both **Light Mode** (frosted mint/white glass surfaces over a subtle green grid) and **Dark Mode** (deep navy/teal surfaces):
- **Homepage & Discovery:** Split map + Direct Search / Ask Parkly AI tabs, Dhaka zone coverage, and featured hubs.
- **Parking Details (`/parking/:id`):** Deep-teal hero card with live availability donut gauge, 1+3 photo gallery with lightbox, interactive map, Hourly/Daily/Monthly rates, amenities, entry specs, reviews (`/parking/:id/reviews`), and FAQ accordion.
- **Booking & Payment (`/booking/:facilityId`):** Multi-step reservation flow with vehicle selection, duration, review, SSLCOMMERZ payment, and confirmation.
- **Ask Parkly AI (`/ask-parkly`):** Multi-language (Bangla, English, Banglish) voice-enabled assistant with **Send My Location** GPS discovery and automatic multi-provider LLM failover.

### Operator dashboard local preview
Run the frontend in Vite development mode and open `http://localhost:5173/operator` to inspect the dashboard shell without signing in. For a populated visual preview, open `http://localhost:5173/operator?preview=1`; this opt-in development-only mode uses clearly labeled sample data, disables saves, and does not send operator API requests. Without preview mode, operator API requests remain protected and require an active operator session. Production builds keep the authentication and active-operator route checks and never use preview data.

---

## 04 · System Architecture

### 1. High-Level System Architecture
```text
+-----------------------------------------------------------------------+
|                       Driver / Operator Browser                       |
|        Vue 3 SPA  |  Pinia Stores  |  Leaflet Map  |  Voice/GPS       |
+-----------------------------------+-----------------------------------+
                                    | HTTPS / REST + Sanctum Cookies
                                    v
+-----------------------------------------------------------------------+
|                         Laravel 12 REST API                           |
|  Auth & CORS  |  Facilities & Rates  |  Bookings  |  Reviews  | Proxy |
+-------+-------------------+-------------------+---------------+-------+
        |                   |                   |               |
        v                   v                   v               v
+---------------+   +---------------+   +---------------+   +-----------+
| MySQL/SQLite  |   | Google Places |   |  SSLCOMMERZ   |   |  AI LLMs   |
|  12+ Tables   |   | Photos/Phone  |   |   Checkout    |   | Groq/OAI  |
+---------------+   +---------------+   +---------------+   +-----------+
```
- **Frontend SPA (`frontend/`):** Vue 3 Composition API, Pinia stores (`auth`, `parking`, `searchFilters`, `facilityDetails`, `reviews`), and Axios client (`withCredentials: true`).
- **Backend API (`backend/`):** Laravel 12 REST API under `/api/v1`, Sanctum stateful cookie authentication, Eloquent ORM, and server-side caching (`Cache::remember`).
- **External Integrations:** Leaflet + Esri/Google map tiles, OpenStreetMap/Google Places server-side proxy, multi-provider AI failover, and SSLCOMMERZ checkout.

### 2. Database ER Diagram
```mermaid
erDiagram
  USERS ||--o{ BOOKINGS : places
  USERS ||--o{ REVIEWS : writes
  LOCATIONS ||--o{ PARKING_FACILITIES : contains
  PARKING_FACILITIES ||--o{ FACILITY_VEHICLE_RATES : defines
  PARKING_FACILITIES ||--o{ FACILITY_AVAILABILITIES : tracks
  PARKING_FACILITIES ||--o{ FACILITY_PHOTOS : stores
  PARKING_FACILITIES ||--o{ REVIEWS : receives
  VEHICLE_TYPES ||--o{ FACILITY_VEHICLE_RATES : prices
  VEHICLE_TYPES ||--o{ BOOKINGS : classifies
  BOOKINGS ||--o| PAYMENTS : settles
  BOOKINGS ||--o| INVOICES : generates
```

### 3. Booking & Payment Sequence
```mermaid
sequenceDiagram
  actor Driver
  participant FE as Vue 3 Frontend
  participant API as Laravel 12 API
  participant GW as SSLCOMMERZ
  Driver->>FE: Select facility, vehicle & duration
  FE->>API: POST /api/v1/bookings (server-side price & slot check)
  API-->>FE: Booking created + payment session
  FE->>GW: Redirect to tokenized checkout
  GW-->>API: IPN / Callback verification
  API-->>FE: Booking confirmed & invoice ready
```

### 4. Parkly AI Architecture
```text
[User Query / Voice / GPS]
          |
          v
[Dhaka Zone & Intent Grounding (108 Hubs)]
          |
          v
[Cost-Optimal Router + Key Cooldown Failover]
   |-- Simple Query  --> Groq (gpt-oss-20b) --> Gemini Flash-Lite --> OpenAI
   |-- Complex Query --> OpenAI (gpt-4o-mini) --> Groq (gpt-oss-120b) --> Gemini
   |-- All Keys Busy --> Pollinations Free LLM --> Deterministic Grounded Reply
```
- **Query Grounding:** Matches Bangla, English, and Banglish queries against Dhaka's 108 registered parking hubs before calling any LLM.
- **Cost-Optimal Routing & Failover:** Simple/short queries route to ultra-low-cost `Groq openai/gpt-oss-20b` first; complex queries route to `OpenAI gpt-4o-mini` / `Groq openai/gpt-oss-120b`. Any `429`/`402`/`401`/`403` puts that key on cooldown and switches automatically to the next key/provider.

---

## 04.1 · Official Project Structure
```text
parkly-parking-platform/
├── README.md
├── docs/
│   └── parking-details-spec.md        # Exact UI & design token specification
├── backend/                           # Laravel 12 API
│   ├── app/
│   │   ├── Console/Commands/          # PurgeDemoReviews, SyncFacilityContacts
│   │   ├── Http/Controllers/Api/      # ParkingFacilityController, ReviewController, BookingController, etc.
│   │   ├── Models/                    # ParkingFacility, VehicleType, FacilityPhoto, Review, Booking, etc.
│   │   └── Services/                  # GooglePlacePhotosService
│   ├── config/                        # cors.php, sanctum.php, services.php
│   ├── database/
│   │   ├── migrations/                # Locations, Facilities, Vehicle Hierarchy, Photos, Reviews, Bookings
│   │   └── seeders/                   # ParkingFacilitySeeder, DemoReviewSeeder
│   ├── routes/api.php                 # /api/v1/* endpoints
│   └── tests/Feature/                 # PHPUnit feature tests
└── frontend/                          # Vue 3 + Vite + Pinia SPA
    ├── public/images/                 # Facility, policy, and vehicle assets
    └── src/
        ├── components/
        │   ├── chat/                  # ParklyChatInterface.vue
        │   ├── common/                # AppSplashScreen.vue, RouteErrorBoundary.vue
        │   ├── home/                  # SearchWidget.vue, HeroSection.vue, etc.
        │   ├── icons/                 # SpriteIcons.vue, Icon.vue
        │   ├── layout/                # Navbar.vue, SiteFooter.vue
        │   └── parking/               # ParklyMap.vue
        ├── composables/               # useStreetImagery.js
        ├── data/                      # dhakaFacilities.js, vehicleCategories.js
        ├── router/index.js            # SPA routes (/parking/:id, /parking/:id/reviews, /ask-parkly, etc.)
        ├── services/                  # api.js, facilityService.js, parklyAiService.js
        ├── stores/                    # auth.js, parking.js, searchFilters.js, facilityDetails.js, reviews.js
        ├── style.css                  # Global theme tokens, green grid, glassmorphism
        ├── test/                      # Vitest unit & lifecycle tests
        └── views/                     # ParkingDetailsView.vue, ParkingReviewsView.vue, AskParklyView.vue, etc.
```

### 5. User Journey Flowchart
```mermaid
flowchart LR
  A[Select Location / GPS] --> B[Discover Parking]
  B --> C[View Facility Details]
  C --> D[Select Vehicle & Duration]
  D --> E[Review Booking]
  E --> F[Secure Payment]
  F --> G[Booking Confirmation]
```

### 6. Use Case Diagram
```mermaid
flowchart LR
  Driver((Driver)) --> D1[Search & Filter Parking]
  Driver --> D2[Ask Parkly AI]
  Driver --> D3[Book & Pay Online]
  Driver --> D4[Write Reviews]
  Operator((Operator)) --> O1[Update Slot Availability]
  Operator --> O2[Manage Vehicle Rates]
  Admin((Admin)) --> A1[Verify Facilities & Rates]
  Admin --> A2[Monitor Bookings & Users]
```

### 7. Deployment Architecture
```mermaid
flowchart TB
  CDN[Static Assets / Vite Build] --> SPA[Vue 3 SPA]
  SPA -->|HTTPS + CORS| NGINX[Web Server]
  NGINX --> PHP[Laravel 12 PHP-FPM]
  PHP --> DB[(Managed MySQL)]
  PHP --> CACHE[(Cache / Session)]
```

---

## 05 · Technical Stack
| Category | Technologies |
| :--- | :--- |
| **Frontend** | Vue 3, Vite 8, Vue Router, Pinia, Tailwind CSS, Leaflet |
| **Backend** | PHP 8.2+, Laravel 12, Laravel Sanctum |
| **Database** | MySQL / SQLite, Eloquent ORM |
| **Authentication** | Sanctum SPA Cookie/Session, Google OAuth |
| **AI Integration** | Groq, OpenAI (`gpt-4o-mini`), Google Gemini, Pollinations |
| **Maps & Imagery** | Leaflet, Esri/Google Tiles, OpenStreetMap, Google Places Proxy |
| **Payment** | SSLCOMMERZ |
| **Testing** | Vitest (Frontend), PHPUnit (Backend) |

---

## 06 · Core Features (Implemented)
- **User Features:** Dhaka hierarchy search (`District → Thana → Area`), interactive map with `P` pins, full Facility Details page, 17 Bangladesh vehicle categories, online booking & payment, profile & booking history, and facility reviews.
- **AI Features:** Conversational Bangla/English/Banglish assistant, Web Speech API voice input, **Send My Location** GPS parking discovery, and automatic API key/provider failover.
- **Operator & Admin Features:** Facility verification, vehicle-wise capacity & rate management, and availability updates.

---

## 07 · Database & API Overview
Key endpoints under `/api/v1`:
- `GET /facilities` & `GET /facilities/search` — filter by coordinates, radius, vehicle slug, or text.
- `GET /parking-facilities/{id}` — eager-loaded facility details, rates, availability, and photos (30s cache).
- `GET /parking-facilities/{id}/photos/{photo}` — server-side Google Places photo proxy (`Cache-Control: public, max-age=86400`).
- `GET /parking-facilities/{id}/reviews` & `GET /parking-facilities/{id}/reviews/summary` — paginated reviews and rating distribution.
- `POST /parking-facilities/{id}/reviews` — authenticated review submission (requires completed booking).
- `POST /bookings`, `POST /payments/*` — server-validated booking and payment lifecycle.

---

## 08 · Installation & Local Setup

### Prerequisites
- PHP 8.2+, Composer
- Node.js 20+, npm
- MySQL or SQLite

### 1. Backend Setup
```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan db:seed --class=ParkingFacilitySeeder
php artisan serve
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### 3. Production Build & Tests
```bash
# Frontend tests & build
cd frontend
npm test
npm run build

# Backend tests
php backend/artisan test
```

---

## 09 · Security & Quality
- **Authentication & CORS:** Laravel Sanctum stateful SPA cookies with explicit `CORS_ALLOWED_ORIGINS` and `SANCTUM_STATEFUL_DOMAINS`.
- **Server-Side Truth:** All booking totals, slot availability checks, and Google Places API keys remain strictly server-side.
- **Input Sanitization:** FormRequest validation and HTML tag stripping on user-submitted reviews.

---

## 10 · Project Management & License
- **Implemented:** Discovery, Map, Parking Details, Review System, Booking & Payment, Parkly AI Chat, Light/Dark Themes.
- **License:** MIT License.

---

## 11 · Development Team & Contributors
| Developer | GitHub |
| :--- | :--- |
| **Sourav Dipto Apu** | [@TheSourav-001](https://github.com/TheSourav-001) |
| **Oynndrila Singh Purkayestha** | [@oynndrilasinghpurkayestha](https://github.com/oynndrilasinghpurkayestha) |
| **Md. Saiful Islam** | — |

## Scheduled Tasks (Check-in Reminders)
Run the Laravel scheduler every minute via cron or manually in development:
```bash
php artisan schedule:run
```
