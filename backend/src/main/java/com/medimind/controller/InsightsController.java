package com.medimind.controller;

import com.medimind.dto.Dtos.*;
import com.medimind.security.AuthUser;
import com.medimind.service.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

/** Dashboard, trends and chat endpoints (thin controllers; logic lives in services). */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class InsightsController {
    private final DashboardService dashboard;
    private final TrendService trends;
    private final ChatService chat;

    @GetMapping("/dashboard")
    public DashboardDto dashboard(@AuthenticationPrincipal AuthUser me) { return dashboard.get(me.id()); }

    @GetMapping("/trends/parameters")
    public List<TrendOption> trendOptions(@AuthenticationPrincipal AuthUser me) { return trends.options(me.id()); }

    @GetMapping("/trends")
    public TrendSeries trend(@AuthenticationPrincipal AuthUser me, @RequestParam String name,
                             @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                             @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return trends.series(me.id(), name, from, to);
    }

    @GetMapping("/chat/sessions")
    public List<ChatSessionDto> sessions(@AuthenticationPrincipal AuthUser me) { return chat.sessions(me.id()); }

    @GetMapping("/chat/sessions/{id}/messages")
    public List<ChatMessageDto> messages(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) { return chat.messages(me.id(), id); }

    @DeleteMapping("/chat/sessions/{id}")
    public ResponseEntity<Void> deleteSession(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        chat.deleteSession(me.id(), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/chat/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public ChatReplyDto send(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody ChatSendRequest r) { return chat.send(me.id(), r); }
}
