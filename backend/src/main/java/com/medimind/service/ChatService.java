package com.medimind.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.medimind.ai.AiModels.*;
import com.medimind.ai.AiService;
import com.medimind.dto.Dtos.*;
import com.medimind.entity.*;
import com.medimind.exception.ApiException;
import com.medimind.repository.ChatMessageRepository;
import com.medimind.repository.ChatSessionRepository;
import com.medimind.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class ChatService {
    public static final String DISCLAIMER = "This is general educational information based on your uploaded records. "
            + "It is not a diagnosis or medical advice. Please talk to a qualified clinician about your results and any symptoms.";
    static final String URGENT = "If you think you may be having a medical emergency (for example chest pain, trouble breathing, "
            + "stroke symptoms, or thoughts of harming yourself), contact your local emergency number or go to the nearest emergency "
            + "department now.\n\n";
    private static final Pattern EMERGENCY = Pattern.compile(
            "(?i)chest pain|can'?t breathe|cannot breathe|trouble breathing|stroke|overdose|suicid|kill myself|severe bleeding|unconscious|heart attack");

    private final ChatSessionRepository sessions;
    private final ChatMessageRepository messages;
    private final UserRepository users;
    private final RetrievalService retrieval;
    private final AiService ai;
    private final JsonUtil json;
    private final AuditService audit;

    @Transactional(readOnly = true)
    public List<ChatSessionDto> sessions(Long userId) {
        return sessions.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(s -> new ChatSessionDto(s.getId(), s.getTitle(), s.getCreatedAt())).toList();
    }

    @Transactional(readOnly = true)
    public List<ChatMessageDto> messages(Long userId, Long sessionId) {
        ownedSession(userId, sessionId);
        return messages.findBySessionIdOrderByCreatedAtAscIdAsc(sessionId).stream().map(this::toDto).toList();
    }

    @Transactional
    public void deleteSession(Long userId, Long sessionId) {
        ChatSession s = ownedSession(userId, sessionId);
        messages.deleteBySessionId(sessionId);
        sessions.delete(s);
    }

    @Transactional
    public ChatReplyDto send(Long userId, ChatSendRequest req) {
        User user = users.findById(userId).orElseThrow(() -> new ApiException.Unauthorized("Authentication required."));
        String question = req.message().strip();
        ChatSession session;
        List<ChatTurn> history = List.of();
        if (req.sessionId() == null) {
            session = new ChatSession();
            session.setUser(user);
            session.setTitle(question.length() > 60 ? question.substring(0, 60) + "..." : question);
            session = sessions.save(session);
        } else {
            session = ownedSession(userId, req.sessionId());
            List<ChatMessage> prev = messages.findBySessionIdOrderByCreatedAtAscIdAsc(session.getId());
            history = prev.subList(Math.max(0, prev.size() - 6), prev.size()).stream()
                    .map(m -> new ChatTurn(m.getRole().name().toLowerCase(), m.getContent())).toList();
        }
        ChatMessage um = save(session, MessageRole.USER, question, List.of(), false);

        List<Excerpt> excerpts = retrieval.retrieve(userId, question);
        ChatResult r = ai.chat(user.isAiProcessingConsent(), new ChatInput(question, excerpts, history));
       boolean emergency = EMERGENCY.matcher(question).find();

boolean medicalQuestion = Pattern.compile(
        "(?i)\\b(health|medical|doctor|symptom|disease|blood|hemoglobin|"
        + "glucose|cholesterol|diabetes|medicine|medication|treatment|"
        + "diagnosis|test result|lab report|medical report|fever|pain|"
        + "heart|kidney|liver|thyroid|vitamin)\\b"
).matcher(question).find();

String answer = (emergency ? URGENT : "")
        + r.answer()
        + (emergency || medicalQuestion || !r.sources().isEmpty()
        ? "\n\n" + DISCLAIMER : "");
        ChatMessage am = save(session, MessageRole.ASSISTANT, answer, r.sources(), r.simulated());
        audit.log(userId, "CHAT_MESSAGE", "ChatSession", session.getId(), r.simulated() ? "simulated" : "openai");
        return new ChatReplyDto(session.getId(), toDto(um), toDto(am));
    }

    private ChatMessage save(ChatSession s, MessageRole role, String content, List<SourceRef> sources, boolean simulated) {
        ChatMessage m = new ChatMessage();
        m.setSession(s); m.setRole(role); m.setContent(content); m.setSimulated(simulated);
        m.setSourcesJson(json.write(sources));
        return messages.save(m);
    }

    private ChatSession ownedSession(Long userId, Long id) {
        return sessions.findByIdAndUserId(id, userId).orElseThrow(() -> new ApiException.NotFound("Conversation not found."));
    }

    private ChatMessageDto toDto(ChatMessage m) {
        return new ChatMessageDto(m.getId(), m.getRole(), m.getContent(),
                json.readList(m.getSourcesJson(), new TypeReference<List<SourceRef>>() {}), m.isSimulated(), m.getCreatedAt());
    }
}
