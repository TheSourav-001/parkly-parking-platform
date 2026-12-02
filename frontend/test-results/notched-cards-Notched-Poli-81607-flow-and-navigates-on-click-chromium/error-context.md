# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: notched-cards.spec.js >> Notched Policy Cards (#privacy) >> renders 4 notched cards with no overflow and navigates on click
- Location: e2e\notched-cards.spec.js:4:3

# Error details

```
Error: expect(received).toEqual(expected) // deep equality

- Expected  - 1
+ Received  + 3

- Array []
+ Array [
+   "Failed to load resource: the server responded with a status of 500 (Internal Server Error)",
+ ]
```

# Page snapshot

```yaml
- generic [ref=e3]:
  - banner:
    - generic [ref=e4]:
      - link "Parkly Home" [ref=e5] [cursor=pointer]:
        - /url: /
        - generic [ref=e9]: Parkly
      - navigation "Main Navigation" [ref=e10]:
        - link "Find Parking" [ref=e11] [cursor=pointer]:
          - /url: /#discovery
        - link "How It Works" [ref=e12] [cursor=pointer]:
          - /url: /#journey
        - link "Locations" [ref=e13] [cursor=pointer]:
          - /url: /#locations
        - link "For Operators" [ref=e14] [cursor=pointer]:
          - /url: /#operators
        - link "Support" [ref=e15] [cursor=pointer]:
          - /url: /#faq
      - generic [ref=e16]:
        - button "Search parking locations" [ref=e17] [cursor=pointer]
        - button "Switch to dark mode" [ref=e21] [cursor=pointer]:
          - generic [ref=e24]: Toggle theme
        - link "Sign In" [ref=e25] [cursor=pointer]:
          - /url: /login
        - link [ref=e26] [cursor=pointer]:
          - /url: /register
          - button "Get Started" [ref=e27]
  - main [ref=e29]:
    - generic [ref=e30]:
      - generic [ref=e32]:
        - note [ref=e33]:
          - generic [ref=e35]: Draft, subject to legal review
        - heading "Location & Data Use Disclosure" [level=1] [ref=e36]
        - paragraph [ref=e37]: Parkly believes in complete transparency. Here is exactly how device geolocation is requested, why manual location is always offered, and how payment data is handled.
        - generic [ref=e38]:
          - generic [ref=e39]: "Effective: November 23, 2026"
          - generic [aria-hidden] [ref=e40]: •
          - link "Privacy Policy" [ref=e41] [cursor=pointer]:
            - /url: /privacy
          - generic [aria-hidden] [ref=e42]: •
          - link "Terms of Service" [ref=e43] [cursor=pointer]:
            - /url: /terms
      - main [ref=e44]:
        - complementary [ref=e45]:
          - navigation "Disclosure sections" [ref=e46]:
            - paragraph [ref=e47]: SECTIONS
            - list [ref=e48]:
              - listitem [ref=e49]:
                - button "1. GPS Location Permission" [ref=e50] [cursor=pointer]
              - listitem [ref=e51]:
                - button "2. Manual Location Alternative" [ref=e52] [cursor=pointer]
              - listitem [ref=e53]:
                - button "3. Data Minimization & Storage" [ref=e54] [cursor=pointer]
              - listitem [ref=e55]:
                - button "4. Payment Credentials Security" [ref=e56] [cursor=pointer]
              - listitem [ref=e57]:
                - button "5. AI & External Map Boundaries" [ref=e58] [cursor=pointer]
              - listitem [ref=e59]:
                - button "6. User Rights & Data Deletion" [ref=e60] [cursor=pointer]
            - generic [ref=e61]:
              - heading "Privacy Questions?" [level=4] [ref=e62]
              - paragraph [ref=e63]: Our compliance team is available to answer any questions about your data rights.
              - link "Contact Privacy Team" [ref=e64] [cursor=pointer]:
                - /url: /contact
        - article [ref=e65]:
          - generic [ref=e66]:
            - heading "1. GPS Location Permission" [level=2] [ref=e67]
            - paragraph [ref=e68]:
              - text: When searching for nearby parking spots in Dhaka, Parkly offers an optional
              - strong [ref=e69]: "\"Current Location (GPS)\""
              - text: button.
            - list [ref=e70]:
              - listitem [ref=e71]:
                - strong [ref=e72]: "User-Initiated Only:"
                - text: Parkly never requests browser location silently on page load. The browser's permission prompt appears only when you explicitly click the GPS search action.
              - listitem [ref=e73]:
                - strong [ref=e74]: "Purpose:"
                - text: Geolocation coordinates (latitude and longitude) are used solely to sort registered parking hubs by straight-line proximity to your current position.
              - listitem [ref=e75]:
                - strong [ref=e76]: "No Continuous Tracking:"
                - text: Parkly does not run background tracking, track journeys across the city, or store historical location breadcrumbs.
          - generic [ref=e77]:
            - heading "2. Manual Location Alternative" [level=2] [ref=e78]
            - paragraph [ref=e79]: You are never required to share your device location to use Parkly.
            - list [ref=e80]:
              - listitem [ref=e81]:
                - text: Every search screen provides a
                - strong [ref=e82]: Manual Zone Selector
                - text: featuring official Dhaka commercial and civic parking hubs (Gulshan-1, Gulshan-2, Banani 11, Motijheel CBD, Dhanmondi 27, Panthapath, Uttara, Mirpur DOHS, and more).
              - listitem [ref=e83]: Denying browser GPS permission does not restrict your ability to browse facilities, compare pricing, review reported availability, or reserve parking spots.
          - generic [ref=e84]:
            - heading "3. Data Minimization & Storage" [level=2] [ref=e85]
            - paragraph [ref=e86]: "Parkly adheres to strict data minimization principles:"
            - list [ref=e87]:
              - listitem [ref=e88]:
                - strong [ref=e89]: "Browsing Without Accounts:"
                - text: You can explore registered facilities, map markers, pricing matrices, and reported slot counts completely anonymously without creating an account or providing personal details.
              - listitem [ref=e90]:
                - strong [ref=e91]: "Booking Data:"
                - text: "When reserving a spot, we collect only the minimal details necessary for administrative booking confirmation and parking staff invoice verification: driver name, contact phone, vehicle type, and requested duration."
              - listitem [ref=e92]:
                - strong [ref=e93]: "No Secondary Data Monetization:"
                - text: We do not sell user data, telemetry, or contact records to advertisers or third-party data brokers.
          - generic [ref=e94]:
            - heading "4. Payment Credentials Security" [level=2] [ref=e95]
            - paragraph [ref=e96]:
              - strong [ref=e97]: Parkly never stores, logs, or processes raw payment credentials.
            - list [ref=e98]:
              - listitem [ref=e99]: We do not store credit/debit card numbers, CVV/CVC codes, card expiration dates, or bank login credentials on our servers.
              - listitem [ref=e100]: All checkout transactions in production are redirected to certified PCI-DSS compliant payment gateways (e.g., SSLCOMMERZ). Parkly receives only an authorized transaction reference token and verification status.
              - listitem [ref=e101]:
                - text: During the current prototype release, payments operate strictly in
                - strong [ref=e102]: sandbox mode
                - text: . No financial accounts are connected or charged.
          - generic [ref=e103]:
            - heading "5. AI & External Map Boundaries" [level=2] [ref=e104]
            - paragraph [ref=e105]: "Parkly integrates with Google Gemini for natural-language query parsing and map tile providers for spatial visualization:"
            - list [ref=e106]:
              - listitem [ref=e107]:
                - strong [ref=e108]: "Gemini Natural Language Queries:"
                - text: When using the natural-language search bar ("Ask Parkly AI"), only your typed search query is processed to extract structured intent (e.g. "Gulshan-2", "SUV", "2 hours"). Your precise GPS coordinates, identity, and personal records are never passed to the LLM.
              - listitem [ref=e109]:
                - strong [ref=e110]: "Grounded Records Only:"
                - text: The AI never invents parking facilities or slots. All displayed facilities and rates come directly from verified records in Parkly's database.
          - generic [ref=e111]:
            - heading "6. User Rights & Data Deletion" [level=2] [ref=e112]
            - paragraph [ref=e113]: "In accordance with digital data protection principles, users may:"
            - list [ref=e114]:
              - listitem [ref=e115]: Review all historical bookings associated with their account in their user profile.
              - listitem [ref=e116]:
                - text: Request deletion of their contact messages, operator enquiries, or subscriber status by contacting our support desk at
                - link "support@parkly.com.bd" [ref=e117] [cursor=pointer]:
                  - /url: mailto:support@parkly.com.bd
                - text: .
  - contentinfo [ref=e118]:
    - 'generic "Artistic landscape illustration: rolling green hills under soft sky" [ref=e119]':
      - generic [ref=e122]:
        - paragraph [ref=e123]: DHAKA-FIRST SMART MOBILITY
        - heading "Find your spot. Park with confidence." [level=2] [ref=e125]
        - paragraph [ref=e126]: Registered parking across Dhaka, with fees calculated on the server.
        - button "Find Parking" [ref=e128] [cursor=pointer]
    - generic [ref=e133]:
      - generic [ref=e134]:
        - generic [ref=e135]:
          - generic [ref=e136]:
            - img "Parkly" [ref=e137]
            - generic [ref=e138]: Parkly
          - paragraph [ref=e139]: Dhaka-first parking discovery and booking. Reported availability, server-calculated fees, digital invoices.
          - generic [ref=e140]:
            - link "support@parkly.com.bd" [ref=e145] [cursor=pointer]:
              - /url: mailto:support@parkly.com.bd
            - generic [ref=e146]: +880 1700-000000
        - generic [ref=e150]:
          - heading "Platform Coverage Updates" [level=3] [ref=e151]
          - paragraph [ref=e152]: Receive notifications when verified parking hubs open in new Dhaka zones.
          - generic [ref=e154]:
            - textbox "Email address for platform updates" [ref=e155]:
              - /placeholder: Enter your email
            - button "Subscribe to updates" [ref=e156] [cursor=pointer]: Subscribe
      - generic [ref=e158]:
        - navigation "Platform navigation" [ref=e159]:
          - heading "PLATFORM" [level=4] [ref=e160]
          - list [ref=e161]:
            - listitem [ref=e162]:
              - link "Find Parking" [ref=e163] [cursor=pointer]:
                - /url: /#find-parking
            - listitem [ref=e164]:
              - link "How It Works" [ref=e165] [cursor=pointer]:
                - /url: /#journey
            - listitem [ref=e166]:
              - link "Vehicle Classes & Pricing" [ref=e167] [cursor=pointer]:
                - /url: /#pricing
            - listitem [ref=e168]:
              - link "Dhaka Coverage" [ref=e169] [cursor=pointer]:
                - /url: /#locations
        - navigation "Operator services and partner links" [ref=e170]:
          - heading "FOR OPERATORS" [level=4] [ref=e171]
          - list [ref=e172]:
            - listitem [ref=e173]:
              - link "List Your Parking" [ref=e174] [cursor=pointer]:
                - /url: /operators/enquiry
            - listitem [ref=e175]:
              - link "Operator & Admin Login" [ref=e176] [cursor=pointer]:
                - /url: /login
            - listitem [ref=e177]:
              - link "Operator FAQ" [ref=e178] [cursor=pointer]:
                - /url: /#faq
        - navigation "Customer support and assistance" [ref=e179]:
          - heading "SUPPORT" [level=4] [ref=e180]
          - list [ref=e181]:
            - listitem [ref=e182]:
              - link "Help & FAQ" [ref=e183] [cursor=pointer]:
                - /url: /#faq
            - listitem [ref=e184]:
              - link "Contact Support" [ref=e185] [cursor=pointer]:
                - /url: /contact
            - listitem [ref=e186]:
              - link "Report a Facility Issue" [ref=e187] [cursor=pointer]:
                - /url: /contact?topic=report_discrepancy
        - navigation "Legal policies and compliance" [ref=e188]:
          - heading "LEGAL & TRUST" [level=4] [ref=e189]
          - list [ref=e190]:
            - listitem [ref=e191]:
              - link "Privacy Policy" [ref=e192] [cursor=pointer]:
                - /url: /privacy
            - listitem [ref=e193]:
              - link "Terms of Service" [ref=e194] [cursor=pointer]:
                - /url: /terms
            - listitem [ref=e195]:
              - link "Cancellation & Refund" [ref=e196] [cursor=pointer]:
                - /url: /cancellation-policy
            - listitem [ref=e197]:
              - link "Location & Data Use" [ref=e198] [cursor=pointer]:
                - /url: /location-and-data-use
      - generic [ref=e200]:
        - generic [ref=e201]:
          - paragraph [ref=e202]: © 2026 Parkly Technologies. All rights reserved.
          - paragraph [ref=e203]: Availability is reported by operators and may not be real-time. Staff verify the invoice upon entry. Payments are in sandbox mode during the prototype.
        - button "Scroll back to top of page" [ref=e205] [cursor=pointer]:
          - generic [ref=e206]: Back to top
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test'
  2  | 
  3  | test.describe('Notched Policy Cards (#privacy)', () => {
  4  |   test('renders 4 notched cards with no overflow and navigates on click', async ({ page }) => {
  5  |     const errors = []
  6  |     page.on('console', (msg) => {
  7  |       if (msg.type() === 'error' && !msg.text().includes('401 (Unauthorized)')) {
  8  |         errors.push(msg.text())
  9  |       }
  10 |     })
  11 |     page.on('pageerror', (err) => errors.push(err.message))
  12 | 
  13 |     await page.setViewportSize({ width: 1440, height: 900 })
  14 |     await page.goto('/')
  15 |     await page.waitForLoadState('domcontentloaded')
  16 | 
  17 |     const section = page.locator('#privacy')
  18 |     await section.scrollIntoViewIfNeeded()
  19 | 
  20 |     const cards = section.locator('.notched-card')
  21 |     await expect(cards).toHaveCount(4)
  22 | 
  23 |     // Verify no horizontal overflow
  24 |     const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  25 |     expect(hasOverflow).toBe(false)
  26 | 
  27 |     // Click first card -> navigates to /location-and-data-use
  28 |     await cards.first().click()
  29 |     await expect(page).toHaveURL(/\/location-and-data-use/)
  30 | 
> 31 |     expect(errors).toEqual([])
     |                    ^ Error: expect(received).toEqual(expected) // deep equality
  32 |   })
  33 | })
  34 | 
```