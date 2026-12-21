package com.medimind.repository;

import com.medimind.entity.*;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AiSummaryRepository extends JpaRepository<AiSummary, Long> {
    Optional<AiSummary> findFirstByDocumentIdOrderByCreatedAtDesc(Long documentId);
    List<AiSummary> findTop5ByUserIdOrderByCreatedAtDesc(Long userId);
    void deleteByDocumentId(Long documentId);
    void deleteByUserId(Long userId);
}
