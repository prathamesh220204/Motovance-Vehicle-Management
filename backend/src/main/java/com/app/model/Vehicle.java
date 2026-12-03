package com.app.model;

import java.util.ArrayList;
import java.util.List;
import jakarta.persistence.*;

@Entity
public class Vehicle {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "vehicle_id")
    private Long vehicleId;
    @Column(name = "vehicle_name")
    private String vehicleName;
    @Column(name = "vehicle_number", unique = true, nullable = false)
    private String vehicleNumber;
    @Column(name = "vehicle_type")
    private String vehicleType;
    private Double price;

    @com.fasterxml.jackson.annotation.JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_user_id")
    private com.app.auth.AppUser owner;

    @OneToOne(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "insurance_id")
    private Insurance insurance;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "vehicle_id")
    private List<ServiceRecord> serviceRecord = new ArrayList<>();

    public Long getVehicleId() { return vehicleId; }
    public void setVehicleId(Long vehicleId) { this.vehicleId = vehicleId; }
    public String getVehicleName() { return vehicleName; }
    public void setVehicleName(String vehicleName) { this.vehicleName = vehicleName; }
    public String getVehicleNumber() { return vehicleNumber; }
    public void setVehicleNumber(String vehicleNumber) { this.vehicleNumber = vehicleNumber; }
    public String getVehicleType() { return vehicleType; }
    public void setVehicleType(String vehicleType) { this.vehicleType = vehicleType; }
    public com.app.auth.AppUser getOwner() { return owner; }
    public void setOwner(com.app.auth.AppUser owner) { this.owner = owner; }
    public Double getPrice() { return price; }
    public void setPrice(Double price) { this.price = price; }
    public Insurance getInsurance() { return insurance; }
    public void setInsurance(Insurance insurance) { this.insurance = insurance; }
    public List<ServiceRecord> getServiceRecord() { return serviceRecord; }
    public void setServiceRecord(List<ServiceRecord> serviceRecord) { this.serviceRecord = serviceRecord == null ? new ArrayList<>() : serviceRecord; }
}
