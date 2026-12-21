package com.medimind;

import com.medimind.ai.AiModels.*;
import com.medimind.ai.AiService;
import com.medimind.ai.GeminiClient;
import com.medimind.entity.ParamStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AiServiceTest {

    @Mock
    GeminiClient gemini;

    AiService service;

    final SummaryInput input = new SummaryInput(
            "T",
            "LAB_REPORT",
            "text",
            List.of(new ParamFact(
                    "Hemoglobin", 11.2, "g/dL",
                    12.0, 15.5, ParamStatus.LOW, 1
            ))
    );

    final SummaryResult real = new SummaryResult(
            "real summary", List.of(), List.of(),
            "u", false, "gemini-test", null
    );

    @BeforeEach
    void setUp() {
        service = new AiService(gemini);
    }

    @Test
    void usesGeminiWhenConfiguredAndUserConsents() {
        when(gemini.isConfigured()).thenReturn(true);
        when(gemini.summarize(any())).thenReturn(real);

        SummaryResult r = service.summarize(true, input);

        assertFalse(r.simulated());
        assertEquals("real summary", r.summary());
    }

    @Test
    void neverCallsGeminiWithoutUserConsent() {
        SummaryResult r = service.summarize(false, input);

        assertTrue(r.simulated());
        assertTrue(r.fallbackReason().contains("privacy settings"));

        verify(gemini, never()).summarize(any());
    }

    @Test
    void fallsBackWithoutGeminiApiKey() {
        when(gemini.isConfigured()).thenReturn(false);

        SummaryResult r = service.summarize(true, input);

        assertTrue(r.simulated());
        assertTrue(r.summary().contains("SIMULATED"));
        assertTrue(r.fallbackReason().contains("API key"));

        verify(gemini, never()).summarize(any());
    }

    @Test
    void fallsBackWhenGeminiFails() {
        when(gemini.isConfigured()).thenReturn(true);
        when(gemini.summarize(any()))
                .thenThrow(new AiException("invalid"));

        SummaryResult r = service.summarize(true, input);

        assertTrue(r.simulated());
        assertEquals(1, r.abnormal().size());
    }

    @Test
    void chatWithNoMatchingRecordsDoesNotCallGemini() {
        when(gemini.isConfigured()).thenReturn(true);

        ChatResult r = service.chat(
                true,
                new ChatInput("anything", List.of(), List.of())
        );

        assertTrue(r.insufficientInformation());
        assertTrue(r.sources().isEmpty());

        verify(gemini, never()).chat(any());
    }

    @Test
    void chatFallsBackToSimulatedExcerptsOnFailure() {
        when(gemini.isConfigured()).thenReturn(true);
        when(gemini.chat(any()))
                .thenThrow(new RuntimeException("boom"));

        ChatResult r = service.chat(
                true,
                new ChatInput(
                        "hemoglobin?",
                        List.of(new Excerpt(
                                5L, "Doc", 1, "Hemoglobin 11.2 g/dL"
                        )),
                        List.of()
                )
        );

        assertTrue(r.simulated());
        assertEquals(5L, r.sources().get(0).documentId());
    }
}