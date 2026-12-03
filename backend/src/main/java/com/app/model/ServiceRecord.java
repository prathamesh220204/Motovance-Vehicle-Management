package com.app.model;

import jakarta.persistence.*;

@Entity
public class ServiceRecord {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long serviceId;
    private String serviceDate;
    private String serviceType;
    private Double serviceCost;
    private String nextServiceDate;

    public Long getServiceId() { return serviceId; }
    public void setServiceId(Long serviceId) { this.serviceId = serviceId; }
    public String getServiceDate() { return serviceDate; }
    public void setServiceDate(String serviceDate) { this.serviceDate = serviceDate; }
    public String getServiceType() { return serviceType; }
    public void setServiceType(String serviceType) { this.serviceType = serviceType; }
    public String getNextServiceDate() { return nextServiceDate; }
    public void setNextServiceDate(String value) { this.nextServiceDate = value; }
    public Double getServiceCost() { return serviceCost; }
    public void setServiceCost(Double serviceCost) { this.serviceCost = serviceCost; }
}
