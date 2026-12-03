package com.app.auth;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

@Configuration
public class AuthSeed {
    @Bean
    BCryptPasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(); }

    @Bean
    CommandLineRunner seedDemoUser(AppUserRepository users, BCryptPasswordEncoder encoder) {
        return args -> {
            String email = "admin@motovance.com";
            if (!users.existsByEmailIgnoreCase(email)) {
                AppUser user = new AppUser();
                user.setEmail(email);
                user.setDisplayName("Motovance Administrator");
                user.setPasswordHash(encoder.encode("Motovance@2026"));
                user.setEnabled(true);
                user.setRole("ADMIN");
                users.save(user);
            } else {
                AppUser existing = users.findByEmailIgnoreCase(email).orElseThrow();
                if (!"ADMIN".equalsIgnoreCase(existing.getRole())) { existing.setRole("ADMIN"); users.save(existing); }
            }
        };
    }
}
