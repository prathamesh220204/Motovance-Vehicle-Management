
package com.app.auth;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = {
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
    "https://motovance-frontend.onrender.com"
})
public class AuthController {

    private final AppUserRepository users;
    private final BCryptPasswordEncoder encoder;
    private final JavaMailSender mailSender;

    @Value("${motovance.mail.from}")
    private String mailFrom;

    public AuthController(
            AppUserRepository users,
            BCryptPasswordEncoder encoder,
            JavaMailSender mailSender) {

        this.users = users;
        this.encoder = encoder;
        this.mailSender = mailSender;
    }

    // ================= REGISTER =================

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest r) {

        if (r == null || blank(r.email())
                || blank(r.password()) || blank(r.displayName())) {

            return ResponseEntity.badRequest().body(
                    Map.of("message",
                            "Name, email and password are required."));
        }

        if (r.password().length() < 8) {
            return ResponseEntity.badRequest().body(
                    Map.of("message",
                            "Password must contain at least 8 characters."));
        }

        if (users.existsByEmailIgnoreCase(r.email().trim())) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(
                    Map.of("message",
                            "An account with this email already exists."));
        }

        AppUser u = new AppUser();

        u.setEmail(r.email().trim().toLowerCase());
        u.setDisplayName(r.displayName().trim());
        u.setPasswordHash(encoder.encode(r.password()));
        u.setRole("USER");
        u.setEnabled(true);

        users.save(u);

        return ResponseEntity.status(HttpStatus.CREATED).body(
                Map.of("message",
                        "Registration successful. Please sign in."));
    }

    // ================= LOGIN =================

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest r) {

        if (r == null || blank(r.email()) || blank(r.password())) {
            return ResponseEntity.badRequest().body(
                    Map.of("message",
                            "Email and password are required."));
        }

        AppUser u = users.findByEmailIgnoreCase(r.email().trim())
                .orElse(null);

        if (u == null || !u.isEnabled()
                || !encoder.matches(r.password(), u.getPasswordHash())) {

            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(
                    Map.of("message",
                            "Email or password is incorrect."));
        }

        String token = UUID.randomUUID().toString();

        u.setSessionToken(token);
        u.setSessionExpiresAt(LocalDateTime.now().plusHours(12));

        users.save(u);

        return ResponseEntity.ok(Map.of(
                "message", "Login successful",
                "token", token,
                "email", u.getEmail(),
                "displayName", u.getDisplayName(),
                "role", u.getRole()
        ));
    }

    // ================= FORGOT PASSWORD =================

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgot(@RequestBody EmailRequest r) {

        if (r == null || blank(r.email())) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Email is required."));
        }

        AppUser u = users.findByEmailIgnoreCase(r.email().trim())
                .orElse(null);

        // Do not disclose whether an email is registered.
        if (u == null) {
            return ResponseEntity.ok(Map.of(
                    "message",
                    "If the account exists, a reset code has been sent to the registered email."
            ));
        }

        // Generate six-digit reset code.
        String code = String.format(
                "%06d",
                new SecureRandom().nextInt(1_000_000)
        );

        // Save reset code with 10-minute expiry.
        u.setResetCode(code);
        u.setResetCodeExpiresAt(
                LocalDateTime.now().plusMinutes(10));

        users.save(u);

        try {

            // Prepare email.
            SimpleMailMessage message = new SimpleMailMessage();

            message.setFrom(mailFrom);
            message.setTo(u.getEmail());

            message.setSubject(
                    "Motovance - Password Reset Code");

            message.setText(
                    "Hello " + u.getDisplayName() + ",\n\n"
                    + "Your Motovance password reset code is:\n\n"
                    + code + "\n\n"
                    + "This code expires in 10 minutes.\n\n"
                    + "If you did not request this password reset, "
                    + "please ignore this email.\n\n"
                    + "Regards,\n"
                    + "Motovance Team"
            );

            // Send email using Gmail SMTP.
            mailSender.send(message);

            return ResponseEntity.ok(Map.of(
                    "message",
                    "Password reset code sent successfully. Please check your email."
            ));

        } catch (MailException e) {

            // Clear code if email sending fails.
            u.setResetCode(null);
            u.setResetCodeExpiresAt(null);

            users.save(u);

            System.err.println(
                    "Motovance email sending failed: "
                    + e.getMessage());

            return ResponseEntity.status(
                    HttpStatus.SERVICE_UNAVAILABLE).body(
                    Map.of("message",
                            "Unable to send reset email. Please try again later."));
        }
    }

    // ================= RESET PASSWORD =================

    @PostMapping("/reset-password")
    public ResponseEntity<?> reset(@RequestBody ResetRequest r) {

        if (r == null || blank(r.email())
                || blank(r.code()) || blank(r.newPassword())) {

            return ResponseEntity.badRequest().body(
                    Map.of("message",
                            "Email, reset code and new password are required."));
        }

        if (r.newPassword().length() < 8) {
            return ResponseEntity.badRequest().body(
                    Map.of("message",
                            "Password must contain at least 8 characters."));
        }

        AppUser u = users.findByEmailIgnoreCase(r.email().trim())
                .orElse(null);

        if (u == null
                || u.getResetCode() == null
                || !u.getResetCode().equals(r.code())
                || u.getResetCodeExpiresAt() == null
                || u.getResetCodeExpiresAt().isBefore(LocalDateTime.now())) {

            return ResponseEntity.badRequest().body(
                    Map.of("message",
                            "Invalid or expired reset code."));
        }

        // Update password.
        u.setPasswordHash(encoder.encode(r.newPassword()));

        // Clear reset code after successful password change.
        u.setResetCode(null);
        u.setResetCodeExpiresAt(null);

        // Invalidate existing login session.
        u.setSessionToken(null);
        u.setSessionExpiresAt(null);

        users.save(u);

        return ResponseEntity.ok(Map.of(
                "message",
                "Password changed. Please sign in again."));
    }

    // ================= LOGOUT =================

    @PostMapping("/logout")
    public ResponseEntity<?> logout(
            @RequestHeader(value = "X-Auth-Token",
                    required = false) String token) {

        users.findAll().stream()
                .filter(u -> token != null
                        && token.equals(u.getSessionToken()))
                .findFirst()
                .ifPresent(u -> {
                    u.setSessionToken(null);
                    u.setSessionExpiresAt(null);
                    users.save(u);
                });

        return ResponseEntity.ok(
                Map.of("message", "Signed out."));
    }

    // ================= COMMON METHOD =================

    private boolean blank(String s) {
        return s == null || s.isBlank();
    }

    // ================= REQUEST RECORDS =================

    public record LoginRequest(
            String email,
            String password) {
    }

    public record RegisterRequest(
            String displayName,
            String email,
            String password) {
    }

    public record EmailRequest(
            String email) {
    }

    public record ResetRequest(
            String email,
            String code,
            String newPassword) {
    }
}
