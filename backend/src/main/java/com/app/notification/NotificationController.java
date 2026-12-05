package com.app.notification;

import com.app.auth.AppUser;
import com.app.auth.UserAccessService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@RestController
@RequestMapping("/api/notifications")
@CrossOrigin(origins = {
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:4173",
        "https://motovance-frontend.onrender.com"
})
public class NotificationController {

    private final NotificationRepository repo;
    private final UserAccessService access;
    private final FleetReminderScheduler scheduler;

    public NotificationController(NotificationRepository repo,
                                  UserAccessService access,
                                  FleetReminderScheduler scheduler) {
        this.repo = repo;
        this.access = access;
        this.scheduler = scheduler;
    }

    @GetMapping
    public List<Notification> list(@RequestHeader("X-Auth-Token") String token) {
        AppUser user = access.require(token);
        if (access.isAdmin(user)) {
            return repo.findAll().stream()
                    .sorted(Comparator.comparing(Notification::getCreatedAt).reversed())
                    .toList();
        }
        return repo.findByOwnerUserIdOrderByCreatedAtDesc(user.getId());
    }

    // The empty-state Get Started button uses this to run a reminder check immediately.
    @PostMapping("/check")
    public ResponseEntity<?> checkNow(@RequestHeader("X-Auth-Token") String token) {
        access.require(token);
        scheduler.scan();
        return ResponseEntity.ok(Map.of(
                "message", "Reminder check completed. Alerts are created when a vehicle's insurance or next service date reaches a reminder window."
        ));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<?> read(@RequestHeader("X-Auth-Token") String token,
                                  @PathVariable Long id) {
        AppUser user = access.require(token);
        Notification notification = repo.findById(id).orElseThrow();
        if (!access.isAdmin(user)
                && !Objects.equals(notification.getOwnerUserId(), user.getId())) {
            return ResponseEntity.notFound().build();
        }
        notification.setRead(true);
        repo.save(notification);
        return ResponseEntity.ok(Map.of("message", "Marked as read"));
    }

    @PutMapping("/read-all")
    public ResponseEntity<?> readAll(@RequestHeader("X-Auth-Token") String token) {
        AppUser user = access.require(token);
        List<Notification> rows = access.isAdmin(user)
                ? repo.findAll()
                : repo.findByOwnerUserIdOrderByCreatedAtDesc(user.getId());
        rows.forEach(notification -> notification.setRead(true));
        repo.saveAll(rows);
        return ResponseEntity.ok(Map.of("message", "All notifications marked as read"));
    }
}
