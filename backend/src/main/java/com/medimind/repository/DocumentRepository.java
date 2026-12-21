package com.medimind.repository;

import com.medimind.entity.*;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DocumentRepository extends JpaRepository<MedicalDocument, Long> {
    List<MedicalDocument> findByUserIdOrderByUploadedAtDesc(Long userId);
    Optional<MedicalDocument> findByIdAndUserId(Long id, Long userId);
    long countByUserId(Long userId);
    long countByUserIdAndStatus(Long userId, ProcessingStatus status);
}
