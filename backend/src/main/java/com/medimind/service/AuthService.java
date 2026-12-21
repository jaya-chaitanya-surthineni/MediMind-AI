package com.medimind.service;

import com.medimind.dto.Dtos.*;
import com.medimind.entity.PatientProfile;
import com.medimind.entity.User;
import com.medimind.exception.ApiException;
import com.medimind.repository.PatientProfileRepository;
import com.medimind.repository.UserRepository;
import com.medimind.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
@RequiredArgsConstructor
public class AuthService {
    private final UserRepository users;
    private final PatientProfileRepository profiles;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final AuditService audit;

    @Transactional
    public AuthResponse register(RegisterRequest r) {
        if (!r.consent()) throw new ApiException.BadRequest("You must accept the terms and consent to the processing of your health records.");
        String email = r.email().trim().toLowerCase();
        if (users.existsByEmailIgnoreCase(email)) throw new ApiException.Conflict("An account with this email already exists.");
        User u = new User();
        u.setEmail(email);
        u.setPasswordHash(encoder.encode(r.password()));
        u.setFullName(r.fullName().trim());
        u.setAiProcessingConsent(r.aiConsent());
        u.setConsentAcceptedAt(Instant.now());
        users.save(u);
        PatientProfile p = new PatientProfile();
        p.setUser(u);
        profiles.save(p);
        audit.log(u.getId(), "REGISTER", "User", u.getId(), "aiConsent=" + r.aiConsent());
        return new AuthResponse(jwt.create(u), toDto(u));
    }

    @Transactional
    public AuthResponse login(LoginRequest r) {
        User u = users.findByEmailIgnoreCase(r.email().trim()).orElse(null);
        if (u == null || !encoder.matches(r.password(), u.getPasswordHash())) {
            if (u != null) audit.log(u.getId(), "LOGIN_FAILED", "User", u.getId(), null);
            throw new ApiException.Unauthorized("Invalid email or password.");
        }
        audit.log(u.getId(), "LOGIN", "User", u.getId(), null);
        return new AuthResponse(jwt.create(u), toDto(u));
    }

    public static UserDto toDto(User u) {
        return new UserDto(u.getId(), u.getEmail(), u.getFullName(), u.getRole(), u.isAiProcessingConsent(), u.getConsentAcceptedAt());
    }
}
