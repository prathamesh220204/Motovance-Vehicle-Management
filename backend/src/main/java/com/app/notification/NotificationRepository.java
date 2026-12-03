package com.app.notification;
import java.util.*; import org.springframework.data.jpa.repository.JpaRepository;
public interface NotificationRepository extends JpaRepository<Notification,Long>{ boolean existsByDedupeKey(String key); List<Notification> findByOwnerUserIdOrderByCreatedAtDesc(Long id); Optional<Notification> findByIdAndOwnerUserId(Long id,Long owner); }
