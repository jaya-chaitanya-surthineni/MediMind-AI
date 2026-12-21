package com.medimind.service;

import com.medimind.dto.Dtos.AuditDto;
import com.medimind.entity.AuditLog;
import com.medimind.repository.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Records who did what. Details never contain document content or health values. */
@Service
@RequiredArgsConstructor
public class AuditService {
    private final AuditLogRepository repo;

    @Transactional
    public void log(Long userId, String action, String entityType, Long entityId, String detail) {
        AuditLog a = new AuditLog();
        a.setUserId(userId); a.setAction(action); a.setEntityType(entityType); a.setEntityId(entityId);
        a.setDetail(detail == null ? null : (detail.length() > 300 ? detail.substring(0, 300) : detail));
        repo.save(a);
    }

    @Transactional(readOnly = true)
    public List<AuditDto> recent(Long userId) {
        return repo.findTop50ByUserIdOrderByCreatedAtDescIdDesc(userId).stream()
                .map(a -> new AuditDto(a.getAction(), a.getEntityType(), a.getEntityId(), a.getDetail(), a.getCreatedAt())).toList();
    }
}
