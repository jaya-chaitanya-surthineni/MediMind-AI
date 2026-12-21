package com.medimind.controller;

import com.medimind.dto.Dtos.*;
import com.medimind.entity.DocumentType;
import com.medimind.security.AuthUser;
import com.medimind.service.DocumentService;
import com.medimind.service.DocumentService.FileDownload;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.core.io.Resource;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/documents")
@RequiredArgsConstructor
public class DocumentController {
    private final DocumentService documents;

    @GetMapping
    public List<DocumentDto> list(@AuthenticationPrincipal AuthUser me,
                                  @RequestParam(required = false) DocumentType type,
                                  @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                  @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return documents.list(me.id(), type, from, to);
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public DocumentDto upload(@AuthenticationPrincipal AuthUser me,
                              @RequestParam("file") MultipartFile file,
                              @RequestParam(required = false) String title,
                              @RequestParam(defaultValue = "LAB_REPORT") DocumentType docType,
                              @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate reportDate,
                              @RequestParam(defaultValue = "false") boolean consent) throws IOException {
        return documents.upload(me.id(), file, title, docType, reportDate, consent);
    }

    @GetMapping("/{id}")
    public DocumentDto get(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) { return documents.get(me.id(), id); }

    @GetMapping("/{id}/analysis")
    public AnalysisDto analysis(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) { return documents.analysis(me.id(), id); }

    @PostMapping("/{id}/summary")
    public SummaryDto regenerate(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) { return documents.regenerateSummary(me.id(), id); }

    @GetMapping("/{id}/file")
    public ResponseEntity<Resource> file(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        FileDownload f = documents.file(me.id(), id);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(f.filename()).build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .contentType(MediaType.parseMediaType(f.contentType())).body(f.resource());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        documents.delete(me.id(), id);
        return ResponseEntity.noContent().build();
    }
}
