
package com.app.notification;

import com.app.model.ServiceRecord;
import com.app.model.Vehicle;
import com.app.repository.VehicleRepository;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.Set;

@Component
public class FleetReminderScheduler {

    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");

    // Upcoming insurance reminder milestones.
    private static final Set<Long> INSURANCE_REMINDER_DAYS =
            Set.of(30L, 14L, 7L, 4L, 3L, 2L, 1L, 0L);

    // Upcoming service reminder milestones.
    private static final Set<Long> SERVICE_REMINDER_DAYS =
            Set.of(7L, 4L, 3L, 2L, 1L, 0L);

    private final VehicleRepository vehicles;
    private final NotificationRepository notifications;
    private final com.app.auth.AppUserRepository users;
    private final MailDeliveryService mail;

    public FleetReminderScheduler(
            VehicleRepository vehicles,
            NotificationRepository notifications,
            com.app.auth.AppUserRepository users,
            MailDeliveryService mail) {

        this.vehicles = vehicles;
        this.notifications = notifications;
        this.users = users;
        this.mail = mail;
    }

    // Run shortly after startup, then every 60 seconds.
    @Scheduled(fixedRate = 60000, initialDelay = 5000)
    @Transactional
    public void scan() {

        LocalDate today = LocalDate.now(ZONE);

        System.out.println(
                "[Motovance] Scanning fleet reminders for " + today
        );

        for (Vehicle vehicle : vehicles.findAll()) {

            Long ownerId = vehicle.getOwner() == null
                    ? null
                    : vehicle.getOwner().getId();

            // ---------------- INSURANCE REMINDERS ----------------

            if (vehicle.getInsurance() != null
                    && vehicle.getInsurance().getExpiryDate() != null
                    && !vehicle.getInsurance().getExpiryDate().isBlank()) {

                try {

                    LocalDate due = LocalDate.parse(
                            vehicle.getInsurance().getExpiryDate().trim()
                    );

                    long days = ChronoUnit.DAYS.between(today, due);

                    if (shouldCreateReminder(days, INSURANCE_REMINDER_DAYS)) {

                        boolean overdue = days < 0;

                        String title = overdue
                                ? "Insurance expired"
                                : "Insurance expiring soon";

                        String message = vehicle.getVehicleNumber()
                                + " insurance "
                                + (overdue
                                ? "expired on " + due
                                : "expires on " + due
                                  + " (" + days + " days left)");

                        String key = "insurance:"
                                + vehicle.getVehicleId()
                                + ":" + due
                                + ":" + (overdue ? "overdue" : days);

                        create(
                                ownerId,
                                vehicle,
                                "INSURANCE",
                                title,
                                message,
                                key
                        );
                    }

                } catch (Exception ex) {

                    System.err.println(
                            "[Motovance] Insurance reminder failed for vehicle "
                            + vehicle.getVehicleNumber()
                            + ": " + ex.getMessage()
                    );
                }
            }

            // ---------------- SERVICE REMINDERS ----------------

            if (vehicle.getServiceRecord() == null) {
                continue;
            }

            for (ServiceRecord service : vehicle.getServiceRecord()) {

                String nextServiceDate = service.getNextServiceDate();

                if (nextServiceDate == null || nextServiceDate.isBlank()) {
                    continue;
                }

                try {

                    LocalDate due = LocalDate.parse(
                            nextServiceDate.trim()
                    );

                    long days = ChronoUnit.DAYS.between(today, due);

                    if (shouldCreateReminder(days, SERVICE_REMINDER_DAYS)) {

                        boolean overdue = days < 0;

                        String title = overdue
                                ? "Service overdue"
                                : "Service due soon";

                        String message = vehicle.getVehicleNumber()
                                + " service is "
                                + (overdue
                                ? "overdue since " + due
                                : "due on " + due
                                  + " (" + days + " days left)");

                        String key = "service:"
                                + vehicle.getVehicleId()
                                + ":" + service.getServiceId()
                                + ":" + due
                                + ":" + (overdue ? "overdue" : days);

                        create(
                                ownerId,
                                vehicle,
                                "SERVICE",
                                title,
                                message,
                                key
                        );
                    }

                } catch (Exception ex) {

                    System.err.println(
                            "[Motovance] Service reminder failed for vehicle "
                            + vehicle.getVehicleNumber()
                            + ": " + ex.getMessage()
                    );
                }
            }
        }
    }

    // Check whether a date has reached a configured reminder milestone.
    private boolean shouldCreateReminder(
            long days,
            Set<Long> reminderDays) {

        return days < 0 || reminderDays.contains(days);
    }

    // ---------------- SAVE AND DELIVER NOTIFICATION ----------------

    private void create(
            Long ownerId,
            Vehicle vehicle,
            String type,
            String title,
            String message,
            String dedupeKey) {

        // Prevent duplicate notifications during repeated scheduler scans.
        if (notifications.existsByDedupeKey(dedupeKey)) {
            return;
        }

        Notification notification = new Notification();

        notification.setOwnerUserId(ownerId);
        notification.setVehicleId(vehicle.getVehicleId());
        notification.setType(type);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setDedupeKey(dedupeKey);

        notifications.save(notification);

        System.out.println(
                "[Motovance] Notification saved: " + title
                + " | vehicle=" + vehicle.getVehicleNumber()
                + " | owner=" + ownerId
        );

        // Send WebSocket and email only when a real owner exists.
        if (ownerId != null) {

            NotificationSocketConfig.PushHandler.send(
                    ownerId,
                    "{\"event\":\"notification\"}"
            );

            users.findById(ownerId).ifPresent(user ->
                    mail.send(
                            user.getEmail(),
                            "Motovance fleet reminder: " + title,
                            message + "\nVehicle: "
                                    + vehicle.getVehicleNumber()
                    )
            );
        }
    }
}
