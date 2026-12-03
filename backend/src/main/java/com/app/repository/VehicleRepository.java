package com.app.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import com.app.model.Vehicle;

public interface VehicleRepository extends JpaRepository<Vehicle, Long> {

    // Fetch the related collections while the repository query is active.
    // This prevents Jackson from trying to initialize lazy service records
    // after the Hibernate session has closed.
    @Override
    @EntityGraph(attributePaths = {"insurance", "serviceRecord", "owner"})
    List<Vehicle> findAll();

    @Override
    @EntityGraph(attributePaths = {"insurance", "serviceRecord", "owner"})
    Optional<Vehicle> findById(Long id);

    boolean existsByVehicleNumberIgnoreCase(String vehicleNumber);
    @EntityGraph(attributePaths = {"insurance", "serviceRecord", "owner"})
    List<Vehicle> findByOwner_Id(Long ownerId);
}
