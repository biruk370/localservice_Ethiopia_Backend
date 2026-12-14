# NestOption Backend API Documentation & Thunder Client Testing Guide

This document provides complete documentation and a step-by-step Thunder Client testing guide for the `localserviceethiopia` NestJS backend.

---

## 1. Server Configuration & Dev Setup

* **Base URL:** `http://localhost:3000` (configurable via `PORT` in `.env`)
* **Global Prefix:** None (mounted directly at root `/`)
* **Database:** PostgreSQL container managed by `docker-compose.yml` (`nestoption-db`)
* **Development OTP Code:** `1234` (expires in 5 minutes)
* **Initial Seeded Service Categories:**
  * `cat_plumber` — Plumber (Typical: 400 ETB)
  * `cat_electrician` — Electrician (Typical: 500 ETB)
  * `cat_carpenter` — Carpenter (Typical: 600 ETB)
  * `cat_painter` — Painter (Typical: 450 ETB)
  * `cat_cleaner` — Deep Cleaning (Typical: 350 ETB)

---

## 2. Security & Business Rules

1. **Authentication:**
   * Global `JwtAuthGuard` secures all endpoints unless explicitly marked `@Public()`.
   * Passwords hashed using Argon2.
   * Phone numbers are normalized (e.g. `0911223344` -> `+251911223344`).
2. **Customer Privacy Masking:**
   * Incoming requests for providers display masked customer contact details:
     * Phone: e.g. `+251 **** 44`
     * Address: `"Masked until quotation is accepted"`
   * Full customer contact information is only revealed to a provider once the customer explicitly accepts their quotation.
3. **Quotation & Booking Flow:**
   * Providers cannot submit quotations for their own requests.
   * Accepting a quotation executes a transactional flow:
     * Marks quotation as `accepted`.
     * Marks request as `accepted`.
     * Automatically declines all other competing quotations.
     * Generates an immutable `Booking` record with snapshots of names, phones, service title, agreed price, and address.
4. **Booking Lifecycle & Permissions:**
   * `confirmed` -> `inProgress`: Provider only.
   * `inProgress` -> `completionRequested`: Provider only.
   * `completionRequested` -> `completed`: Customer only.
   * `cancelled`: Either party, before completion.
   * Ratings can only be submitted on `completed` bookings.

---

## 3. Complete API Endpoint Reference

### Auth Module (`/auth`)

#### 1. Register User / Provider
* **Method:** `POST /auth/register`
* **Auth:** Public
* **Request Body:**
```json
{
  "fullName": "Dawit Kebede",
  "phone": "+251911223344",
  "email": "dawit@example.com",
  "subCity": "Bole",
  "password": "Password123!",
  "bio": "Certified plumber and contractor",
  "activateProvider": true,
  "initialSkills": [
    {
      "categoryId": "cat_plumber",
      "experienceDetails": "6 years residential plumbing",
      "skillTags": ["PPR piping", "Sanitary installation"],
      "startingPriceEtb": 450
    }
  ]
}
```

#### 2. Request Login OTP Challenge
* **Method:** `POST /auth/login`
* **Auth:** Public
* **Request Body:**
```json
{
  "phone": "+251911223344",
  "password": "Password123!"
}
```
* **Response:**
```json
{
  "challengeToken": "uuid-v4-challenge-token",
  "expiresInSeconds": 300
}
```

#### 3. Verify Login OTP
* **Method:** `POST /auth/verify-otp`
* **Auth:** Public
* **Request Body:**
```json
{
  "challengeToken": "uuid-v4-challenge-token",
  "otp": "1234"
}
```
* **Response:**
```json
{
  "accessToken": "eyJhbGciOi...",
  "refreshToken": "uuid-v4-refresh-token",
  "user": {
    "id": "uuid-v4-user-id",
    "fullName": "Dawit Kebede",
    "phone": "+251911223344",
    "email": "dawit@example.com",
    "subCity": "Bole",
    "isProviderActive": true,
    "rating": 5.0,
    "reviewCount": 0,
    "completedJobs": 0
  }
}
```

#### 4. Refresh Access Token
* **Method:** `POST /auth/refresh`
* **Auth:** Public
* **Request Body:**
```json
{
  "refreshToken": "uuid-v4-refresh-token"
}
```

#### 5. Logout
* **Method:** `POST /auth/logout`
* **Auth:** Bearer JWT
* **Request Body:**
```json
{
  "refreshToken": "uuid-v4-refresh-token"
}
```

---

### Categories Module (`/categories`)

#### 1. List All Categories
* **Method:** `GET /categories`
* **Auth:** Public
* **Response:** Array of `ServiceCategory` items.

---

### Users & Providers Module (`/users`, `/providers`)

#### 1. Get Current User Profile
* **Method:** `GET /users/me`
* **Auth:** Bearer JWT

#### 2. Update Profile
* **Method:** `PATCH /users/me`
* **Auth:** Bearer JWT
* **Request Body:**
```json
{
  "fullName": "Dawit K.",
  "subCity": "Kirkos",
  "bio": "Updated bio details",
  "isProviderActive": true
}
```

#### 3. Search Service Providers
* **Method:** `GET /providers?categoryId=&subCity=&query=`
* **Auth:** Bearer JWT

#### 4. Get Provider Public Profile & Portfolio
* **Method:** `GET /providers/:id`
* **Auth:** Bearer JWT

---

### Skills Module

#### 1. List User Skills
* **Method:** `GET /users/:id/skills`
* **Auth:** Bearer JWT

#### 2. Add Skill
* **Method:** `POST /users/me/skills`
* **Auth:** Bearer JWT
* **Request Body:**
```json
{
  "categoryId": "cat_electrician",
  "categoryName": "Electrician",
  "startingPriceEtb": 500,
  "experienceDetails": "Commercial and residential wiring",
  "skillTags": ["Circuit breakers", "Generator wiring"]
}
```

#### 3. Update Skill
* **Method:** `PUT /users/me/skills/:id`
* **Auth:** Bearer JWT

#### 4. Delete Skill
* **Method:** `DELETE /users/me/skills/:id`
* **Auth:** Bearer JWT

---

### Portfolio Module

#### 1. List User Portfolio
* **Method:** `GET /users/:id/portfolio`
* **Auth:** Bearer JWT

#### 2. Create Portfolio Post
* **Method:** `POST /users/me/portfolio`
* **Auth:** Bearer JWT
* **Request Body:**
```json
{
  "categoryId": "cat_plumber",
  "categoryName": "Plumber",
  "title": "Apartment Water Line Installation",
  "skillTag": "PPR piping",
  "description": "Full bathroom piping replacement and pressure testing",
  "subCity": "Bole",
  "duration": "2 days",
  "completedDate": "2026-02-15T08:00:00.000Z",
  "approxCostEtb": 4200
}
```

#### 3. Delete Portfolio Post
* **Method:** `DELETE /users/me/portfolio/:id`
* **Auth:** Bearer JWT

---

### Service Requests Module (`/service-requests`)

#### 1. Create Service Request
* **Method:** `POST /service-requests`
* **Auth:** Bearer JWT
* **Request Body:**
```json
{
  "categoryId": "cat_plumber",
  "title": "Kitchen faucet leaking constantly",
  "description": "Water leaking through lower cabinet",
  "subCity": "Bole",
  "addressDetails": "Near Medhanialem Mall, House 304",
  "preferredDate": "2026-12-20T10:00:00.000Z",
  "preferredProviderId": null,
  "budgetHintEtb": 1200
}
```

#### 2. List My Requests
* **Method:** `GET /service-requests/mine`
* **Auth:** Bearer JWT

#### 3. Get Incoming Matching Requests (Providers)
* **Method:** `GET /service-requests/incoming`
* **Auth:** Bearer JWT
* *Note:* Returns open requests in provider's categories. Phone and address are masked.

#### 4. Get Request Detail
* **Method:** `GET /service-requests/:id`
* **Auth:** Bearer JWT

#### 5. Cancel Service Request
* **Method:** `PATCH /service-requests/:id/cancel`
* **Auth:** Bearer JWT

---

### Quotations Module (`/quotations`, `/service-requests/:id/quotations`)

#### 1. Submit Quotation
* **Method:** `POST /service-requests/:id/quotations`
* **Auth:** Bearer JWT
* **Request Body:**
```json
{
  "priceEtb": 950,
  "estimatedDuration": "2 hours",
  "notes": "Includes labor and minor sealant supplies"
}
```

#### 2. View Quotations for Request (Customer Only)
* **Method:** `GET /service-requests/:id/quotations`
* **Auth:** Bearer JWT

#### 3. View My Submitted Quotations (Provider Only)
* **Method:** `GET /quotations/mine`
* **Auth:** Bearer JWT

#### 4. Accept Quotation
* **Method:** `POST /quotations/:id/accept`
* **Auth:** Bearer JWT
* *Note:* Triggers transactional booking creation, updates request to accepted, and declines others.

---

### Bookings Module (`/bookings`, `/providers/:id/reviews`)

#### 1. List Bookings
* **Method:** `GET /bookings?as=customer` or `GET /bookings?as=provider`
* **Auth:** Bearer JWT

#### 2. Get Booking Detail
* **Method:** `GET /bookings/:id`
* **Auth:** Bearer JWT

#### 3. Update Booking Status
* **Method:** `PATCH /bookings/:id/status`
* **Auth:** Bearer JWT
* **Request Body:**
```json
{
  "status": "inProgress",
  "providerNote": "Arrived on-site and began diagnosis"
}
```

#### 4. Rate Completed Booking
* **Method:** `POST /bookings/:id/rating`
* **Auth:** Bearer JWT
* **Request Body:**
```json
{
  "rating": 5,
  "review": "Very punctual, neat work and polite attitude!"
}
```

#### 5. List Provider Reviews
* **Method:** `GET /providers/:id/reviews`
* **Auth:** Bearer JWT

---

### Negotiations Module

#### 1. Fetch Thread Messages
* **Method:** `GET /service-requests/:id/providers/:providerId/messages`
* **Auth:** Bearer JWT

#### 2. Send Message / Price Proposal
* **Method:** `POST /service-requests/:id/providers/:providerId/messages`
* **Auth:** Bearer JWT
* **Request Body:**
```json
{
  "message": "Can you do 850 ETB including replacement valve?",
  "proposedPriceEtb": 850,
  "bookingId": null
}
```

#### 3. Approve Proposed Price
* **Method:** `PATCH /negotiation-messages/:id/approve`
* **Auth:** Bearer JWT
* *Note:* Can only be approved by the counterparty, not by the sender.

---

## 4. End-to-End Thunder Client Testing Sequence

1. **Register Customer:** `POST /auth/register` with customer details. Save returned `accessToken` as `{{customerToken}}`.
2. **Register Provider:** `POST /auth/register` with `activateProvider: true` and initial `cat_plumber` skill. Save `accessToken` as `{{providerToken}}` and `user.id` as `{{providerId}}`.
3. **Create Request (Customer):** `POST /service-requests` with category `cat_plumber`. Save returned `id` as `{{requestId}}`.
4. **Verify Masking (Provider):** `GET /service-requests/incoming` with `{{providerToken}}`. Confirm `customerPhone` contains `****` and `addressDetails` is `"Masked until quotation is accepted"`.
5. **Submit Quotation (Provider):** `POST /service-requests/{{requestId}}/quotations` with `{{providerToken}}`. Save `id` as `{{quotationId}}`.
6. **Accept Quotation (Customer):** `POST /quotations/{{quotationId}}/accept` with `{{customerToken}}`. Verify response status is `confirmed`, full customer phone is shown, and save returned `id` as `{{bookingId}}`.
7. **Verify Unmasking (Provider):** `GET /service-requests/{{requestId}}` with `{{providerToken}}`. Confirm phone and address are now completely unmasked.
8. **Advance Booking Status (Provider):** `PATCH /bookings/{{bookingId}}/status` with `{ "status": "inProgress" }`, then `{ "status": "completionRequested" }`.
9. **Complete Booking (Customer):** `PATCH /bookings/{{bookingId}}/status` with `{ "status": "completed" }`.
10. **Rate Service (Customer):** `POST /bookings/{{bookingId}}/rating` with `{ "rating": 5, "review": "Great service!" }`.
