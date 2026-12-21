package com.medimind.service;

import com.medimind.dto.Dtos.*;
import com.medimind.entity.MedicalDocument;
import com.medimind.entity.User;
import com.medimind.exception.ApiException;
import com.medimind.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AccountService {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final AuditService audit;
    private final FileStorageService storage;
    private final ChatMessageRepository chatMessages;
    private final ChatSessionRepository chatSessions;
    private final AiSummaryRepository summaries;
    private final HealthParameterRepository params;
    private final ExtractedMedicalDataRepository extracted;
    private final DocumentRepository docs;
    private final PatientProfileRepository profiles;
    private final AuditLogRepository auditLogs;

    @Transactional(readOnly = true)
    public UserDto me(Long userId) { return AuthService.toDto(find(userId)); }

    @Transactional
    public UserDto updateName(Long userId, AccountUpdate r) {
        User u = find(userId);
        u.setFullName(r.fullName().trim());
        return AuthService.toDto(users.save(u));
    }

    @Transactional
    public void changePassword(Long userId, PasswordChange r) {
        User u = find(userId);
        if (!encoder.matches(r.currentPassword(), u.getPasswordHash())) throw new ApiException.BadRequest("Current password is incorrect.");
        u.setPasswordHash(encoder.encode(r.newPassword()));
        users.save(u);
        audit.log(userId, "PASSWORD_CHANGE", "User", userId, null);
    }

    @Transactional
    public UserDto updatePrivacy(Long userId, PrivacyUpdate r) {
        User u = find(userId);
        u.setAiProcessingConsent(r.aiProcessingConsent());
        audit.log(userId, "PRIVACY_UPDATE", "User", userId, "aiProcessingConsent=" + r.aiProcessingConsent());
        return AuthService.toDto(users.save(u));
    }

    /** Permanently erases the account and every record, file, chat and audit entry belonging to it. */
    @Transactional
    public void delete(Long userId, DeleteAccountRequest r) {
        User u = find(userId);
        if (!encoder.matches(r.password(), u.getPasswordHash())) throw new ApiException.BadRequest("Password is incorrect.");
        List<MedicalDocument> mine = docs.findByUserIdOrderByUploadedAtDesc(userId);
        chatMessages.deleteBySessionUserId(userId);
        chatSessions.deleteByUserId(userId);
        summaries.deleteByUserId(userId);
        params.deleteByUserId(userId);
        extracted.deleteByDocumentUserId(userId);
        docs.deleteAll(mine);
        storage.deleteAll(userId);
        profiles.deleteByUserId(userId);
        auditLogs.deleteByUserId(userId);
        users.delete(u);
    }

    private User find(Long id) {
        return users.findById(id).orElseThrow(() -> new ApiException.Unauthorized("Authentication required."));
    }
}
