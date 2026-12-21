package com.medimind;

import com.medimind.ai.AiModels.*;
import com.medimind.ai.SimulatedAiClient;
import com.medimind.entity.ParamStatus;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class SimulatedAiClientTest {
    private final SimulatedAiClient sim = new SimulatedAiClient();

    @Test
    void summaryIsLabelledSimulatedAndExplainsOnlyAbnormalValues() {
        SummaryResult r = sim.summarize(new SummaryInput("T", "LAB_REPORT", "x", List.of(
                new ParamFact("Hemoglobin", 11.4, "g/dL", 12.0, 15.5, ParamStatus.LOW, 1),
                new ParamFact("WBC", 6.8, "10^3/uL", 4.0, 11.0, ParamStatus.NORMAL, 1))), "demo");
        assertTrue(r.simulated());
        assertTrue(r.summary().startsWith("[SIMULATED"));
        assertEquals(1, r.abnormal().size());
        assertTrue(r.abnormal().get(0).explanation().contains("not by itself show a medical condition"));
        assertEquals("demo", r.fallbackReason());
    }

    @Test
    void chatReturnsOnlyProvidedExcerptsAsSources() {
        ChatResult r = sim.chat(new ChatInput("q", List.of(new Excerpt(7L, "Doc", 2, "Hemoglobin 11.4 g/dL")), List.of()), "demo");
        assertTrue(r.simulated());
        assertEquals(2, r.sources().get(0).page());
    }
}
