# F06 - Admin Telegram bot: access control and alerts
Size: M · Depends on: none (used by F03, F04, F07, F09, F11)

**Story:** As an admin, I want to receive alerts and give commands on Telegram so that I can run the lab without a dashboard.

**Split:** Part A = website side (internal endpoints, admin table, alert helper). Part B = n8n side (docker-compose, Caddy, DuckDNS, workflows, setup guide).

**Settings (environment only):** `FIRST_ADMIN_PHONE` (the number allowed to become first admin; use your own number for testing, then 0703 635 9661 before launch), `INTERNAL_API_SECRET`, `N8N_ALERT_WEBHOOK_URL`.

**Acceptance criteria**
1. Given `FIRST_ADMIN_PHONE` is set, When someone presses Start, taps "Share my phone number", and the shared contact is their own with a number that matches, Then their Telegram account is stored as an approved admin. (Part A tested; bot flow in Part B.)
2. Given a contact that belongs to someone else, a different number, or `FIRST_ADMIN_PHONE` not set, Then nothing is stored and the bot gives a generic refusal.
3. Given a Telegram user who is not approved, When they send any command, Then nothing is executed and they get a refusal.
4. Given a new booking (F03), Then every approved admin receives an alert with Booking ID, patient name and phone, tests, visit type and location link. If n8n is down the booking is not blocked and a delivery failure is logged.
5. Given an n8n workflow fails, Then approved admins get an error alert within 5 minutes and the failure is logged as a system event.
6. Given an approved admin sends an unknown command, Then the bot replies with the list of valid commands (text supplied by the app).
7. Given a request to any `/api/internal/*` endpoint without the correct secret, Then it is refused with 401.
