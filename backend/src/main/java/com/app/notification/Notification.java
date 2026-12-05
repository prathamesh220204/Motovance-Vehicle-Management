package com.app.notification;
import jakarta.persistence.*;
import java.time.LocalDateTime;
@Entity @Table(name="fleet_notifications", uniqueConstraints=@UniqueConstraint(columnNames={"dedupe_key"}))
public class Notification {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @Column(nullable=false,length=140) private String title;
 @Column(nullable=false,length=700) private String message;
 @Column(nullable=false,length=30) private String type;
 @Column(name="dedupe_key",nullable=false,unique=true,length=220) private String dedupeKey;
 private Long vehicleId; private Long ownerUserId;
 @Column(name="`read`", nullable=false) private boolean read=false;
 private LocalDateTime createdAt=LocalDateTime.now();
 public Long getId(){return id;} public String getTitle(){return title;} public void setTitle(String v){title=v;} public String getMessage(){return message;} public void setMessage(String v){message=v;} public String getType(){return type;} public void setType(String v){type=v;} public String getDedupeKey(){return dedupeKey;} public void setDedupeKey(String v){dedupeKey=v;} public Long getVehicleId(){return vehicleId;} public void setVehicleId(Long v){vehicleId=v;} public Long getOwnerUserId(){return ownerUserId;} public void setOwnerUserId(Long v){ownerUserId=v;} public boolean isRead(){return read;} public void setRead(boolean v){read=v;} public LocalDateTime getCreatedAt(){return createdAt;}
}
