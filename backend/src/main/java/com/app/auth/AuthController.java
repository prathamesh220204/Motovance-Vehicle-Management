package com.app.auth;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:5174", "http://127.0.0.1:5174", "http://localhost:4173", "http://127.0.0.1:4173"})
public class AuthController {
    private final AppUserRepository users; private final BCryptPasswordEncoder encoder;
    public AuthController(AppUserRepository users, BCryptPasswordEncoder encoder) { this.users=users; this.encoder=encoder; }

    @PostMapping("/register") public ResponseEntity<?> register(@RequestBody RegisterRequest r) {
        if (r==null || blank(r.email()) || blank(r.password()) || blank(r.displayName())) return ResponseEntity.badRequest().body(Map.of("message","Name, email and password are required."));
        if (r.password().length()<8) return ResponseEntity.badRequest().body(Map.of("message","Password must contain at least 8 characters."));
        if (users.existsByEmailIgnoreCase(r.email().trim())) return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message","An account with this email already exists."));
        AppUser u=new AppUser(); u.setEmail(r.email().trim().toLowerCase()); u.setDisplayName(r.displayName().trim()); u.setPasswordHash(encoder.encode(r.password())); u.setRole("USER"); u.setEnabled(true); users.save(u);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("message","Registration successful. Please sign in."));
    }
    @PostMapping("/login") public ResponseEntity<?> login(@RequestBody LoginRequest r) {
        if (r==null || blank(r.email()) || blank(r.password())) return ResponseEntity.badRequest().body(Map.of("message","Email and password are required."));
        AppUser u=users.findByEmailIgnoreCase(r.email().trim()).orElse(null);
        if(u==null || !u.isEnabled() || !encoder.matches(r.password(),u.getPasswordHash())) return ResponseEntity.status(401).body(Map.of("message","Email or password is incorrect."));
        String token=UUID.randomUUID().toString(); u.setSessionToken(token); u.setSessionExpiresAt(LocalDateTime.now().plusHours(12)); users.save(u);
        return ResponseEntity.ok(Map.of("message","Login successful","token",token,"email",u.getEmail(),"displayName",u.getDisplayName(),"role",u.getRole()));
    }
    @PostMapping("/forgot-password") public ResponseEntity<?> forgot(@RequestBody EmailRequest r) {
        if(r==null || blank(r.email())) return ResponseEntity.badRequest().body(Map.of("message","Email is required."));
        AppUser u=users.findByEmailIgnoreCase(r.email().trim()).orElse(null);
        // Always return the same response to avoid disclosing whether an email is registered.
        if(u!=null) { String code=String.format("%06d",new SecureRandom().nextInt(1_000_000)); u.setResetCode(code); u.setResetCodeExpiresAt(LocalDateTime.now().plusMinutes(10)); users.save(u); System.out.println("Motovance password reset code for "+u.getEmail()+": "+code+" (configure SMTP before production)"); }
        return ResponseEntity.ok(Map.of("message","If the account exists, a reset code has been generated. Check the registered email or the development backend console."));
    }
    @PostMapping("/reset-password") public ResponseEntity<?> reset(@RequestBody ResetRequest r) {
        if(r==null || blank(r.email()) || blank(r.code()) || blank(r.newPassword())) return ResponseEntity.badRequest().body(Map.of("message","Email, reset code and new password are required."));
        if(r.newPassword().length()<8) return ResponseEntity.badRequest().body(Map.of("message","Password must contain at least 8 characters."));
        AppUser u=users.findByEmailIgnoreCase(r.email().trim()).orElse(null);
        if(u==null || u.getResetCode()==null || !u.getResetCode().equals(r.code()) || u.getResetCodeExpiresAt()==null || u.getResetCodeExpiresAt().isBefore(LocalDateTime.now())) return ResponseEntity.status(400).body(Map.of("message","Invalid or expired reset code."));
        u.setPasswordHash(encoder.encode(r.newPassword())); u.setResetCode(null); u.setResetCodeExpiresAt(null); u.setSessionToken(null); u.setSessionExpiresAt(null); users.save(u);
        return ResponseEntity.ok(Map.of("message","Password changed. Please sign in again."));
    }
    @PostMapping("/logout") public ResponseEntity<?> logout(@RequestHeader(value="X-Auth-Token",required=false) String token) { users.findAll().stream().filter(u->token!=null && token.equals(u.getSessionToken())).findFirst().ifPresent(u->{u.setSessionToken(null);u.setSessionExpiresAt(null);users.save(u);}); return ResponseEntity.ok(Map.of("message","Signed out.")); }
    private boolean blank(String s){return s==null||s.isBlank();}
    public record LoginRequest(String email,String password){} public record RegisterRequest(String displayName,String email,String password){} public record EmailRequest(String email){} public record ResetRequest(String email,String code,String newPassword){}
}
