# UniRide

This document summarizes the UniRide mobile application for use-case and design reporting. It contains:

- A concise application overview and feature list
- Primary actors and use cases
- Suggested diagrams (use-case, class, activity) with PlantUML examples
- Mapping of key domain classes to source files
- Testing, deployment and release checklist

Use this file as the canonical reference when preparing a report containing UML diagrams, sequence/activity diagrams, and functional descriptions.

**Project Type**: React Native (Expo) mobile app for ride-sharing between university users (drivers and riders).

## 1. Application Overview

UniRide enables students and staff to create trips, find and request seats on trips, manage bookings, chat about trips, and track active trips in real time. The app supports driver and rider roles, booking lifecycle (request → accept/decline → in-progress → completed), SOS/emergency reporting, and admin views.

## 2. Key Features

- Authentication and registration with role selection (driver / rider)
- Create and manage trips (driver)
- Browse and filter available trips (rider)
- Request and accept bookings, booking status tracking
- Live trip tracking (map view)
- Notifications and push notifications
- SOS/emergency reporting
- Admin dashboard for oversight

## 3. Primary Actors

- Passenger (Rider)
- Driver
- Admin
- System (notification subsystem, location/tracking service, database)

## 4. Primary Use Cases (high level)

- Authenticate (Login / Register)
- Create Trip (Driver creates a trip offering seats)
- Search Trips (Rider searches / filters trips)
- Request Booking (Rider requests a seat)
- Manage Requests (Driver accepts/declines requests)
- Book Trip (Confirmed booking becomes active)
- Track Trip (Rider or Driver views live location)
- Chat (Participants exchange messages per trip)
- Send SOS (User raises emergency alert)
- Admin: View statistics and manage users/trips

When preparing a use-case diagram for your report, represent the actors above and link them to the high-level use cases.

## 5. Use Case Diagram (PlantUML)

Copy the following PlantUML into an online renderer or local PlantUML tool to generate the use-case diagram.

```plantuml
@startuml
left to right direction
actor Rider
actor Driver
actor Admin
rectangle "UniRide System" {
   Rider -- (Search Trips)
   Rider -- (Request Booking)
   Rider -- (Track Trip)
   Rider -- (Chat)
   Rider -- (Send SOS)

   Driver -- (Create Trip)
   Driver -- (Manage Requests)
   Driver -- (Track Trip)
   Driver -- (Chat)

   Admin -- (View Dashboard)
}
@enduml
```

## 6. Domain Classes (conceptual)

Suggested core domain classes for a class diagram and their main attributes/relationships:

- User
   - id, name, email, role (RIDER/DRIVER/ADMIN), phone
   - relationships: owns `Vehicle` (if driver), has many `Booking`, sends `ChatMessage`

- Vehicle
   - id, driverId, make, model, seats, plate
   - relationships: belongs to `User`

- Trip
   - id, driverId, origin, destination, departureTime, seatsAvailable, status
   - relationships: has many `Booking`, has many `ChatMessage`

- Booking
   - id, tripId, riderId, status (REQUESTED/ACCEPTED/REJECTED/CANCELLED/COMPLETED), createdAt
   - relationships: references `Trip` and `User`


- Location / TrackingPoint
   - tripId, lat, lng, timestamp

- Notification
   - id, userId, type, payload, read

### Class Diagram (PlantUML)

```plantuml
@startuml
class User {
   +id
   +name
   +email
   +role
}
class Vehicle {
   +id
   +driverId
   +make
   +model
}
class Trip {
   +id
   +driverId
   +origin
   +destination
}
class Booking {
   +id
   +tripId
   +riderId
   +status
}
class ChatMessage {
   +id
   +tripId
   +senderId
   +message
}

User "1" -- "*" Vehicle : owns
User "1" -- "*" Booking : requests
Trip "1" -- "*" Booking : has
Trip "1" -- "*" ChatMessage : has
User "1" -- "*" ChatMessage : sends
@enduml
```

## 7. Activity Diagram Examples

Below are two sample activity flows: booking lifecycle and creating a trip.

Booking lifecycle (rider requests a seat)

```plantuml
@startuml
start
:Search trips;
if (Trip available?) then (yes)
   :Request booking;
   -> Driver: Review request
   if (Driver accepts?) then (yes)
      :Booking confirmed;
      :Start tracking when trip begins;
   else (no)
      :Request declined; notify rider;
   endif
else (no)
   :Show no results;
endif
stop
@enduml
```

Create Trip (driver)

```plantuml
@startuml
start
:Open create-trip screen;
:Enter route, time, seats, price;
:Save trip;
if (Valid data?) then (yes)
   :Persist trip to DB; notify nearby riders;
else (no)
   :Show validation errors;
endif
stop
@enduml
```

## 8. Mapping to Source Code (key files)

Use the following file locations to locate implementation code and to extract attributes/behavior for your diagrams and report.

- App routes and screens: [app/](app/)
   - Entry & auth screens: [app/login.tsx](app/login.tsx), [app/register.tsx](app/register.tsx)
   - Main tab layout & screens: [app/(tabs)/index.tsx](app/(tabs)/index.tsx), [app/(tabs)/create-trip.tsx](app/(tabs)/create-trip.tsx)
   - Trip details and live tracking: [trip/[id].tsx](trip/[id].tsx), [live-tracking/[tripId].tsx](live-tracking/[tripId].tsx)

- UI components: [components/](components/) and [src/components/](src/components/)

- Services / business logic: [services/](services/)
   - `trip-service.ts` — trip creation, queries
   - `booking-service.ts` — booking lifecycle operations
   - `location-service.ts` — location updates and tracking

- Data layer: [lib/supabase.ts](lib/supabase.ts), [lib/supabase-queries.ts](lib/supabase-queries.ts)

- Hooks: [hooks/use-location-tracker.ts](hooks/use-location-tracker.ts), [hooks/use-push-notifications.ts](hooks/use-push-notifications.ts)

- Types and domain definitions: [types/domain.ts](types/domain.ts)

When building class diagrams, inspect the types in `types/domain.ts` and the service method signatures to extract attributes and relationships.

## 9. Example: Extracting a Use Case for the Report

For each use case include:

- Title and brief description
- Primary actor(s)
- Pre-conditions
- Main flow (step-by-step)
- Alternative flows (errors, cancellations)
- Post-conditions

Example: "Request Booking"

- Actor: Rider
- Pre-condition: Rider is authenticated and viewing a trip
- Main flow: Rider taps "Request" → system creates booking with status REQUESTED → driver receives notification → driver accepts → booking status becomes ACCEPTED → rider notified
- Alternative: Driver declines → booking status REJECTED

## 10. Testing, Deployment & Release Checklist

- Run linters and type checks: `npm run lint`, `npm run tsc` (or equivalent)
- Run local app: `npm install` then `expo start`
- Verify core flows manually: auth, create trip, request/accept booking, chat, tracking, SOS
- Generate diagrams with PlantUML and include PNG/SVG exports in the report
- Prepare screenshots for each key screen: login, create trip, trip list, booking request, tracking map, chat
- Release notes: list major features, known issues, migration steps (if DB changes)

## 11. Appendix — Helpful commands

```bash
# install
npm install

# start dev server (Expo)
npx expo start

# type check
npm run tsc

# lint
npm run lint
```

---

ype definitions into a JSON schema for the class diagram

Which of these would you like me to do next?
# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Supabase setup

If users can register but do not appear in the admin approvals list, apply the
database migration below in the Supabase SQL editor:

- [supabase/migrations/20260516_profiles_trigger.sql](supabase/migrations/20260516_profiles_trigger.sql)

That migration creates the `public.profiles` trigger that inserts a profile row
for every new auth user, plus the RLS policies the app expects.

After applying it, verify with:

```sql
select id, email, role, is_admin, is_verified, created_at
from public.profiles
order by created_at desc
limit 20;
```

If needed, promote your existing admin row so `role = 'admin'` and
`is_admin = true`.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
