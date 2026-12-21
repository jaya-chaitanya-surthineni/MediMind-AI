package com.medimind.service;

import com.medimind.dto.Dtos.*;
import com.medimind.entity.*;
import com.medimind.exception.ApiException;
import com.medimind.extraction.FileValidator;
import com.medimind.extraction.MedicalDataExtractor;
import com.medimind.extraction.MedicalDataExtractor.ParsedParameter;
import com.medimind.extraction.TextExtractionService;
import com.medimind.extraction.TextExtractionService.ExtractionResult;
import com.medimind.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class DocumentService {
    private final DocumentRepository docs;
    private final ExtractedMedicalDataRepository extracted;
    private final HealthParameterRepository params;
    private final AiSummaryRepository summaries;
    private final UserRepository users;
    private final FileStorageService storage;
    private final TextExtractionService textExtraction;
    private final MedicalDataExtractor parser;
    private final SummaryService summaryService;
    private final AuditService audit;

    public record FileDownload(Resource resource, String filename, String contentType) {}

    @Transactional
    public DocumentDto upload(Long userId, MultipartFile file, String title, DocumentType type, LocalDate reportDate, boolean consent)
            throws IOException {
        if (!consent) throw new ApiException.BadRequest("Please confirm your consent to process this document.");
        FileValidator.Checked chk = FileValidator.validate(file);
        User user = users.findById(userId).orElseThrow(() -> new ApiException.Unauthorized("Authentication required."));

        MedicalDocument d = new MedicalDocument();
        d.setUser(user);
        d.setTitle(title == null || title.isBlank() ? stripExt(chk.safeName()) : title.strip().substring(0, Math.min(200, title.strip().length())));
        d.setDocType(type == null ? DocumentType.LAB_REPORT : type);
        d.setOriginalFilename(chk.safeName());
        d.setContentType(chk.contentType());
        d.setSizeBytes(chk.bytes().length);
        d.setStatus(ProcessingStatus.PROCESSING);
        d.setReportDate(reportDate);
        d.setStoredFilename(storage.save(userId, chk.bytes(), chk.ext()));
        d = docs.save(d);
        audit.log(userId, "DOCUMENT_UPLOAD", "MedicalDocument", d.getId(), "type=" + d.getDocType() + " size=" + d.getSizeBytes());

        try {
            ExtractionResult ex = textExtraction.extract(chk.bytes(), chk.ext());
            storeExtraction(d, ex.pages(), ex.method());
            d.setStatus(ProcessingStatus.PROCESSED);
            docs.save(d);
            try {
                summaryService.generate(user, d);
            } catch (Exception e) {   // the document is still usable without a summary
                log.warn("Summary generation failed for document {}: {}", d.getId(), e.getClass().getSimpleName());
            }
        } catch (Exception | LinkageError e) {
            log.warn("Processing failed for document {}: {}", d.getId(), e.toString());
            d.setStatus(ProcessingStatus.FAILED);
            d.setStatusMessage(e instanceof ApiException ? e.getMessage()
                    : "We could not read this document. Try a clearer scan or a text-based PDF.");
            docs.save(d);
        }
        return toDto(d);
    }

    /** Saves raw text + parsed parameters for a document (also used by the demo-data seeder). */
    @Transactional
    public void storeExtraction(MedicalDocument d, List<String> pages, String method) {
        String full = String.join("\f", pages);
        ExtractedMedicalData e = new ExtractedMedicalData();
        e.setDocument(d); e.setRawText(full); e.setExtractionMethod(method); e.setPageCount(pages.size());
        extracted.save(e);
        d.setPageCount(pages.size());
        if (d.getReportDate() == null) parser.detectReportDate(full).ifPresent(d::setReportDate);
        LocalDate measured = d.getReportDate() != null ? d.getReportDate() : LocalDate.now();
        for (ParsedParameter p : parser.parse(pages)) {
            HealthParameter h = new HealthParameter();
            h.setUser(d.getUser()); h.setDocument(d);
            h.setName(p.name()); h.setNormalizedName(p.normalizedName());
            h.setValueNumeric(p.value()); h.setUnit(p.unit()); h.setRefLow(p.refLow()); h.setRefHigh(p.refHigh());
            h.setStatus(p.status()); h.setPageNumber(p.page()); h.setSourceLine(p.sourceLine()); h.setMeasuredOn(measured);
            params.save(h);
        }
        docs.save(d);
    }

    @Transactional(readOnly = true)
    public List<DocumentDto> list(Long userId, DocumentType type, LocalDate from, LocalDate to) {
        return docs.findByUserIdOrderByUploadedAtDesc(userId).stream()
                .filter(d -> type == null || d.getDocType() == type)
                .filter(d -> from == null || (effectiveDate(d) != null && !effectiveDate(d).isBefore(from)))
                .filter(d -> to == null || (effectiveDate(d) != null && !effectiveDate(d).isAfter(to)))
                .map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public DocumentDto get(Long userId, Long id) { return toDto(owned(userId, id)); }

    @Transactional(readOnly = true)
    public AnalysisDto analysis(Long userId, Long id) {
        MedicalDocument d = owned(userId, id);
        ExtractedMedicalData ex = extracted.findByDocumentId(id).orElse(null);
        List<String> pages = ex == null ? List.of() : Arrays.asList(ex.getRawText().split("\f", -1));
        return new AnalysisDto(toDto(d), summaryService.latest(id).orElse(null),
                params.findByDocumentIdOrderByIdAsc(id).stream().map(Mappers::param).toList(), pages,
                ex == null ? null : ex.getExtractionMethod());
    }

    @Transactional
    public SummaryDto regenerateSummary(Long userId, Long id) {
        MedicalDocument d = owned(userId, id);
        if (d.getStatus() != ProcessingStatus.PROCESSED) throw new ApiException.BadRequest("This document has not been processed successfully.");
        User user = users.findById(userId).orElseThrow(() -> new ApiException.Unauthorized("Authentication required."));
        return summaryService.generate(user, d);
    }

    @Transactional(readOnly = true)
    public FileDownload file(Long userId, Long id) {
        MedicalDocument d = owned(userId, id);
        Resource r = d.getStoredFilename() == null ? null : storage.load(userId, d.getStoredFilename());
        if (r == null) throw new ApiException.NotFound("The original file is not available for this record.");
        audit.log(userId, "DOCUMENT_DOWNLOAD", "MedicalDocument", id, null);
        return new FileDownload(r, d.getOriginalFilename(), d.getContentType());
    }

    @Transactional
    public void delete(Long userId, Long id) {
        MedicalDocument d = owned(userId, id);
        summaries.deleteByDocumentId(id);
        params.deleteByDocumentId(id);
        extracted.deleteByDocumentId(id);
        storage.delete(userId, d.getStoredFilename());
        docs.delete(d);
        audit.log(userId, "DOCUMENT_DELETE", "MedicalDocument", id, null);
    }

    MedicalDocument owned(Long userId, Long id) {
        // 404 (not 403) so the existence of other patients' records is never revealed
        return docs.findByIdAndUserId(id, userId).orElseThrow(() -> new ApiException.NotFound("Document not found."));
    }

    DocumentDto toDto(MedicalDocument d) {
        return new DocumentDto(d.getId(), d.getTitle(), d.getDocType(), d.getOriginalFilename(), d.getContentType(), d.getSizeBytes(),
                d.getStatus(), d.getStatusMessage(), d.getReportDate(), d.getUploadedAt(), d.getPageCount(),
                params.countByDocumentId(d.getId()),
                params.countByDocumentIdAndStatusIn(d.getId(), List.of(ParamStatus.LOW, ParamStatus.HIGH)),
                summaries.findFirstByDocumentIdOrderByCreatedAtDesc(d.getId()).isPresent(), d.getStoredFilename() != null);
    }

    private static LocalDate effectiveDate(MedicalDocument d) {
        return d.getReportDate() != null ? d.getReportDate() : d.getUploadedAt().atZone(java.time.ZoneOffset.UTC).toLocalDate();
    }

    private static String stripExt(String n) {
        int i = n.lastIndexOf('.');
        String s = i > 0 ? n.substring(0, i) : n;
        return s.isBlank() ? "Medical document" : s;
    }
}
