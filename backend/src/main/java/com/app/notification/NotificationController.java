package com.app.notification;
import com.app.auth.*; import org.springframework.web.bind.annotation.*; import org.springframework.http.*; import java.util.*;
@RestController @RequestMapping("/api/notifications") @CrossOrigin(origins={"http://localhost:5173","http://127.0.0.1:5173","http://localhost:5174","http://localhost:4173"})
public class NotificationController {
 private final NotificationRepository repo; private final UserAccessService access;
 public NotificationController(NotificationRepository r,UserAccessService a){repo=r;access=a;}
 @GetMapping public List<Notification> list(@RequestHeader("X-Auth-Token") String token){AppUser u=access.require(token); if(access.isAdmin(u))return repo.findAll().stream().sorted(Comparator.comparing(Notification::getCreatedAt).reversed()).toList(); return repo.findByOwnerUserIdOrderByCreatedAtDesc(u.getId());}
 @PutMapping("/{id}/read") public ResponseEntity<?> read(@RequestHeader("X-Auth-Token") String token,@PathVariable Long id){AppUser u=access.require(token); Notification n=repo.findById(id).orElseThrow(); if(!access.isAdmin(u)&&!Objects.equals(n.getOwnerUserId(),u.getId()))return ResponseEntity.notFound().build();n.setRead(true);repo.save(n);return ResponseEntity.ok(Map.of("message","Marked as read"));}
 @PutMapping("/read-all") public ResponseEntity<?> readAll(@RequestHeader("X-Auth-Token") String token){AppUser u=access.require(token);List<Notification> rows=access.isAdmin(u)?repo.findAll():repo.findByOwnerUserIdOrderByCreatedAtDesc(u.getId());rows.forEach(n->n.setRead(true));repo.saveAll(rows);return ResponseEntity.ok(Map.of("message","All notifications marked as read"));}
}
