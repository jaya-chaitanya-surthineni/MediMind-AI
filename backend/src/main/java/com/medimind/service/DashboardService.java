package com.medimind.service;

import com.medimind.dto.Dtos.*;
import com.medimind.entity.*;
import com.medimind.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@RequiredArgsConstructor
public class DashboardService {
    private final DocumentRepository docs;
    private final HealthParameterRepository params;
    private final AiSummaryRepository summaries;
    private final DocumentService documentService;
    private final TrendService trends;

    @Transactional(readOnly = true)
    public DashboardDto get(Long userId) {
        List<MedicalDocument> all = docs.findByUserIdOrderByUploadedAtDesc(userId);
        List<HealthParameter> allParams = params.findByUserIdOrderByMeasuredOnDescIdDesc(userId);

        Map<String, HealthParameter> latest = new LinkedHashMap<>();
        Map<String, Integer> counts = new HashMap<>();
        for (HealthParameter p : allParams) {
            latest.putIfAbsent(p.getNormalizedName(), p);
            counts.merge(p.getNormalizedName(), 1, Integer::sum);
        }
        List<HealthParameter> abnormal = latest.values().stream().filter(p -> TrendService.abnormal(p.getStatus())).toList();

        List<SummarySnippet> snippets = summaries.findTop5ByUserIdOrderByCreatedAtDesc(userId).stream().limit(3)
                .map(s -> new SummarySnippet(s.getDocument().getId(), s.getDocument().getTitle(),
                        s.getSummaryText().length() > 240 ? s.getSummaryText().substring(0, 240) + "..." : s.getSummaryText(),
                        s.getSource(), s.getCreatedAt())).toList();

        List<TrendSeries> preview = counts.entrySet().stream().filter(e -> e.getValue() >= 2)
                .sorted((a, b) -> a.getValue().equals(b.getValue()) ? a.getKey().compareTo(b.getKey()) : Integer.compare(b.getValue(), a.getValue()))
                .limit(3).map(e -> trends.series(userId, e.getKey(), null, null)).toList();

        return new DashboardDto(all.size(),
                all.stream().filter(d -> d.getStatus() == ProcessingStatus.PROCESSED).count(),
                allParams.size(), abnormal.size(),
                all.stream().limit(5).map(documentService::toDto).toList(),
                abnormal.stream().limit(8).map(Mappers::param).toList(),
                latest.values().stream().limit(8).map(Mappers::param).toList(),
                snippets, preview);
    }
}
