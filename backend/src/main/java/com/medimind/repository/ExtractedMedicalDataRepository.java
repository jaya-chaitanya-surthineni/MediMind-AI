package com.medimind.repository;

import com.medimind.entity.*;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ExtractedMedicalDataRepository extends JpaRepository<ExtractedMedicalData, Long> {
    Optional<ExtractedMedicalData> findByDocumentId(Long documentId);
    List<ExtractedMedicalData> findByDocumentUserId(Long userId);
    void deleteByDocumentId(Long documentId);
    void deleteByDocumentUserId(Long userId);
}
