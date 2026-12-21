package com.medimind.repository;

import com.medimind.entity.*;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface HealthParameterRepository extends JpaRepository<HealthParameter, Long> {
    List<HealthParameter> findByUserIdOrderByMeasuredOnDescIdDesc(Long userId);
    List<HealthParameter> findByUserIdAndNormalizedNameOrderByMeasuredOnAscIdAsc(Long userId, String normalizedName);
    List<HealthParameter> findByDocumentIdOrderByIdAsc(Long documentId);
    long countByDocumentId(Long documentId);
    long countByDocumentIdAndStatusIn(Long documentId, List<ParamStatus> statuses);
    void deleteByDocumentId(Long documentId);
    void deleteByUserId(Long userId);
}
