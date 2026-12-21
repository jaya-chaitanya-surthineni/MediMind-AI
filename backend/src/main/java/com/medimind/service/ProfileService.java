package com.medimind.service;

import com.medimind.dto.Dtos.ProfileDto;
import com.medimind.entity.PatientProfile;
import com.medimind.entity.User;
import com.medimind.exception.ApiException;
import com.medimind.repository.PatientProfileRepository;
import com.medimind.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
@RequiredArgsConstructor
public class ProfileService {
    private final PatientProfileRepository profiles;
    private final UserRepository users;
    private final AuditService audit;

    @Transactional
    public ProfileDto get(Long userId) { return toDto(find(userId)); }

    @Transactional
    public ProfileDto update(Long userId, ProfileDto d) {
        PatientProfile p = find(userId);
        p.setDateOfBirth(d.dateOfBirth()); p.setSex(blank(d.sex()));
        p.setMedicalHistory(blank(d.medicalHistory())); p.setMedications(blank(d.medications())); p.setAllergies(blank(d.allergies()));
        p.setEmergencyContactName(blank(d.emergencyContactName())); p.setEmergencyContactPhone(blank(d.emergencyContactPhone()));
        p.setUpdatedAt(Instant.now());
        audit.log(userId, "PROFILE_UPDATE", "PatientProfile", p.getId(), null);
        return toDto(profiles.save(p));
    }

    private PatientProfile find(Long userId) {
        return profiles.findByUserId(userId).orElseGet(() -> {
            User u = users.findById(userId).orElseThrow(() -> new ApiException.Unauthorized("Authentication required."));
            PatientProfile p = new PatientProfile();
            p.setUser(u);
            return profiles.save(p);
        });
    }

    private static String blank(String s) { return s == null || s.isBlank() ? null : s.strip(); }

    private static ProfileDto toDto(PatientProfile p) {
        return new ProfileDto(p.getDateOfBirth(), p.getSex(), p.getMedicalHistory(), p.getMedications(), p.getAllergies(),
                p.getEmergencyContactName(), p.getEmergencyContactPhone());
    }
}
