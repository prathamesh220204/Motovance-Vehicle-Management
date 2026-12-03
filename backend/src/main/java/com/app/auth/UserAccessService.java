package com.app.auth;

import java.time.LocalDateTime;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UserAccessService {
    private final AppUserRepository users;
    public UserAccessService(AppUserRepository users) { this.users = users; }
    public AppUser require(String token) {
        if (token == null || token.isBlank()) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please sign in.");
        AppUser user = users.findAll().stream().filter(u -> token.equals(u.getSessionToken())).findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session expired. Please sign in again."));
        if (user.getSessionExpiresAt() == null || user.getSessionExpiresAt().isBefore(LocalDateTime.now()))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session expired. Please sign in again.");
        return user;
    }
    public boolean isAdmin(AppUser user) { return "ADMIN".equalsIgnoreCase(user.getRole()); }
    public void assertCanAccess(AppUser user, com.app.model.Vehicle vehicle) {
        if (!isAdmin(user) && (vehicle.getOwner() == null || !vehicle.getOwner().getId().equals(user.getId())))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Vehicle not found.");
    }
}
