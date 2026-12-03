# Motovance deployment preparation

This package removes local IDE metadata, frontend node_modules, and Maven target output.
It does not modify business logic or database migrations.

## Before making the repository public or deploying

1. Rotate the MySQL password that was present in the original uploaded archive.
2. Do not commit production database or SMTP credentials. Configure DB_URL, DB_USERNAME,
   DB_PASSWORD, MAIL_HOST, MAIL_PORT, MAIL_USERNAME, MAIL_PASSWORD, and MAIL_FROM
   in the backend host's environment-variable settings.
3. Review CORS allowlists in the backend controllers. The supplied code currently lists
   localhost frontend origins; add the exact deployed frontend origin.
4. Review WebSocket allowed origins in NotificationSocketConfig; it currently allows
   localhost origins only. Add the deployed frontend origin.
5. Complete and test SMTP delivery. AuthController currently prints password-reset codes
   to the backend console as a fallback; do not expose this behavior in production.
6. Review AuthSeed: a default administrator account/password is seeded for a fresh database.
   Change or disable the demo credential before public launch.
7. Use a separate production database. Back up the existing drivedesk_db before migration.
   Do not run migrations against production until the backup and schema have been checked.
8. Configure the frontend VITE_API_BASE_URL to the deployed backend URL.
9. Test login, registration, role access, password reset, CRUD for every module,
   scheduled reminders, WebSocket notifications, and admin user deletion.

## Project layout

- backend/ : Spring Boot 3.5.6, Java 17, Maven
- frontend/ : React 18, Vite
- database/ : database creation and additive operations migration SQL

## Local development

Backend: set local DB credentials using DB_URL, DB_USERNAME, DB_PASSWORD, then run
`mvn spring-boot:run` from backend/.

Frontend: set `VITE_API_BASE_URL=http://localhost:8080` in frontend/.env.local,
then run `npm install` and `npm run dev` from frontend/.
