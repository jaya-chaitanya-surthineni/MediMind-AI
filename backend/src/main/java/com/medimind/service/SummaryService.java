package com.medimind.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.medimind.ai.AiModels.*;
import com.medimind.ai.AiService;
import com.medimind.dto.Dtos.SummaryDto;
import com.medimind.entity.*;
import com.medimind.exception.ApiException;
import com.medimind.repository.AiSummaryRepository;
import com.medimind.repository.ExtractedMedicalDataRepository;
import com.medimind.repository.HealthParameterRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class SummaryService {
    private final AiSummaryRepository summaries;
    private final ExtractedMedicalDataRepository extracted;
    private final HealthParameterRepository params;
    private final AiService ai;
    private final JsonUtil json;
    private final AuditService audit;

    @Transactional
    public SummaryDto generate(User user, MedicalDocument doc) {
        ExtractedMedicalData ex = extracted.findByDocumentId(doc.getId())
                .orElseThrow(() -> new ApiException.BadRequest("This document has no extracted text yet."));
        List<ParamFact> facts = params.findByDocumentIdOrderByIdAsc(doc.getId()).stream()
                .map(p -> new ParamFact(p.getName(), p.getValueNumeric(), p.getUnit(), p.getRefLow(), p.getRefHigh(), p.getStatus(), p.getPageNumber()))
                .toList();
        SummaryResult r = ai.summarize(user.isAiProcessingConsent(),
                new SummaryInput(doc.getTitle(), doc.getDocType().name(), ex.getRawText().replace('\f', '\n'), facts));
        SummaryDto dto = save(user, doc, r);
        audit.log(user.getId(), "SUMMARY_GENERATED", "MedicalDocument", doc.getId(), r.simulated() ? "simulated" : "openai");
        return dto;
    }

    /** Replaces any previous summary of the document with the given result. */
    @Transactional
    public SummaryDto save(User user, MedicalDocument doc, SummaryResult r) {
        summaries.deleteByDocumentId(doc.getId());
        AiSummary s = new AiSummary();
        s.setDocument(doc); s.setUser(user);
        s.setSummaryText(r.summary());
        s.setTermsJson(json.write(r.terms()));
        s.setAbnormalJson(json.write(r.abnormal()));
        s.setUncertainty(r.uncertainty());
        s.setSource(r.simulated() ? SummarySource.SIMULATED : SummarySource.OPENAI);
        s.setModel(r.model());
        s.setFallbackReason(r.fallbackReason());
        return toDto(summaries.save(s), doc.getId());
    }

    @Transactional(readOnly = true)
    public Optional<SummaryDto> latest(Long documentId) {
        return summaries.findFirstByDocumentIdOrderByCreatedAtDesc(documentId).map(s -> toDto(s, documentId));
    }

    SummaryDto toDto(AiSummary s, Long documentId) {
        return new SummaryDto(s.getId(), documentId, s.getSummaryText(),
                json.readList(s.getTermsJson(), new TypeReference<List<Term>>() {}),
                json.readList(s.getAbnormalJson(), new TypeReference<List<Explanation>>() {}),
                s.getUncertainty(), s.getSource(), s.getSource() == SummarySource.SIMULATED, s.getModel(),
                s.getFallbackReason(), s.getCreatedAt());
    }
}
