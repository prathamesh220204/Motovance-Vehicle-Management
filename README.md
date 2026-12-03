# Motovance Fleet Operations — Upgrade 2

This upgrade extends the existing Motovance project with Driver Management, Vehicle Assignment, Trip Management, Vehicle Inspection, Fuel Management, Expense Tracking, Invoice Management and Cost Analytics. Existing vehicle, insurance, service, notification and authentication code is retained.

## Technology
- Java 17, Spring Boot 3.5.6, Spring Data JPA, JDBC template
- React 18 + Vite
- MySQL 8+

## Important database migration
1. Back up `drivedesk_db` before changing anything.
2. Keep `spring.jpa.hibernate.ddl-auto=update`.
3. Run `database/operations_upgrade.sql` against the existing `drivedesk_db`. It adds tables and a nullable `vehicle.owner_user_id`; it does not delete existing rows.
4. Existing vehicles with `owner_user_id IS NULL` remain visible to the administrator. To assign legacy records to a particular user after reviewing ownership, run an explicit update, e.g. `UPDATE vehicle SET owner_user_id=<user id> WHERE vehicle_id IN (...);`. Do not assign all legacy rows automatically if multiple accounts will use the app.

## Backend setup
1. Set MySQL credentials in `backend/src/main/resources/application.properties`. Never commit real passwords.
2. Import `backend/pom.xml` as an Existing Maven Project in Eclipse.
3. Run `com.app.VehicleManagementApplication`.
4. Admin seed for a fresh database: `admin@motovance.com` / `Motovance@2026`. Change this password after first login.

## Frontend setup
1. Open a terminal in `frontend`.
2. Run `npm install`.
3. Run `npm run dev`.
4. Open `http://localhost:5173`.

## New API
All new routes require `X-Auth-Token` from the existing login flow:
- `GET/POST /api/operations/drivers`
- `GET/POST /api/operations/assignments`
- `GET/POST /api/operations/trips`
- `GET/POST /api/operations/inspections`
- `GET/POST /api/operations/fuel`
- `GET/POST /api/operations/expenses`
- `GET/POST /api/operations/invoices`
- `GET /api/operations/analytics/summary`
- `DELETE /api/operations/{resource}/{id}`

The generic CRUD endpoint also supports PUT for updates. Resource names are the exact names above.

## Access model
New operation rows are stamped with the authenticated user's database ID. Non-admin users can list, update and delete only their own rows. Admin users can see all rows. Vehicle and driver references are checked against the current user's access before an operational record is saved.

## Notes and limitations
- Cost analytics currently calculates recorded fuel spend, other expense spend, fuel litres, trips, inspections and invoice value. Invoice totals are displayed separately and are not added to operating cost, to avoid double-counting vendor bills already entered as expenses.
- Cost-per-kilometre is not shown until odometer data is complete and consistent.
- Trip/assignment records use vehicle and driver IDs; the UI displays those IDs for existing table rows.
- The earlier project authentication uses a stored bearer-like token in `X-Auth-Token`; use HTTPS, secure cookie/session hardening, rate limiting, verified email delivery for password reset, and a security review before public production deployment.
- The backend and frontend must both be running. This package has not been executed against your personal MySQL data. Test with a database backup first.
