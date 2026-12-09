# Organizer Data Completeness & Consistency Summary

- **Single Dev Store Invariant:** Events created in `/organizer/events/create` appear immediately in `/organizer/events`, `/organizer/assignments`, and `/organizer/analytics` (`organizerDevFixtures.ts`).
- **Zone-to-Publish Link:** Publishing in `EventDetailsPage.tsx` reads live `GET /zone/getAll/{eventId}` count and blocks publishing when zone count is zero.
- **Negative Inventory Integrity:** `OrganizerAnalyticsPage.tsx` preserves negative `available` figures verbatim with visual warning indicators instead of clamping to zero.
