MOTOVANCE NOTIFICATION FIX

Files included:
- backend/src/main/java/com/app/notification/Notification.java
- backend/src/main/java/com/app/notification/FleetReminderScheduler.java
- backend/src/main/java/com/app/notification/NotificationController.java
- backend/src/main/java/com/app/notification/NotificationSocketConfig.java
- frontend/src/App.jsx

What this fixes:
1. Quotes the MySQL reserved `read` column in Hibernate mapping. No table/data deletion is required.
2. Scheduler starts its first scan shortly after backend startup, checks insurance/service reminder dates every 60 seconds, and no longer skips owner-less vehicles (admins can see those).
3. Adds authenticated POST /api/notifications/check for the Check reminders now and empty-state Get Started actions.
4. Adds the Render frontend origin to notification HTTP CORS and WebSocket origins.
5. Browser alert button requests permission, displays a test alert when granted, and reports blocked/unsupported status. New alerts are displayed while the Motovance page is open.

INSTALLATION
1. Make a backup of your current project.
2. Copy the included files into the matching paths in your existing project, replacing only those files. Keep your existing style.css, Operations.jsx, database, and other project files.
3. Commit and push the changes to GitHub.
4. Wait for Render to deploy both frontend and backend.
5. Open Motovance in Chrome, sign in, open Notifications, and click Enable browser alerts. Allow the permission prompt.
6. Click Check reminders now. A reminder is created only when a saved insurance expiry date is 30, 7, or 2 days away or overdue, or a next service date is 7, 2, or 0 days away or overdue.

IMPORTANT
- Do not drop or recreate fleet_notifications. Existing data is preserved.
- For browser alerts, the site must be open in a browser tab and notification permission must be Granted. This implementation does not provide push alerts after the tab/browser is closed.
- Ensure backend CORS config already allows https://motovance-frontend.onrender.com (the notification controller and WebSocket config in this patch also include it).
