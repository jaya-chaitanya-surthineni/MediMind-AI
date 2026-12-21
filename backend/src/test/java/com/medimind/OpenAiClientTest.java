package com.medimind;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.medimind.ai.AiModels.*;
import com.medimind.ai.OpenAiClient;
import com.medimind.config.AppProperties;
import com.medimind.entity.ParamStatus;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/** Runs OpenAiClient against a local fake HTTP server to verify parsing and output validation. */
class OpenAiClientTest {
    private HttpServer server;
    private final ObjectMapper mapper = new ObjectMapper();

    @AfterEach void stop() { if (server != null) server.stop(0); }

    private OpenAiClient clientReturning(String modelJson) throws Exception {
        String envelope = mapper.writeValueAsString(Map.of("choices", List.of(Map.of("message", Map.of("content", modelJson)))));
        server = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
        server.createContext("/chat/completions", ex -> {
            byte[] b = envelope.getBytes(StandardCharsets.UTF_8);
            ex.getResponseHeaders().add("Content-Type", "application/json");
            ex.sendResponseHeaders(200, b.length);
            ex.getResponseBody().write(b);
            ex.close();
        });
        server.start();
        AppProperties p = new AppProperties();
        p.getOpenai().setApiKey("test-key");
        p.getOpenai().setBaseUrl("http://localhost:" + server.getAddress().getPort());
        return new OpenAiClient(p, mapper);
    }

    private final SummaryInput input = new SummaryInput("T", "LAB_REPORT", "Hemoglobin 11.2",
            List.of(new ParamFact("Hemoglobin", 11.2, "g/dL", 12.0, 15.5, ParamStatus.LOW, 1),
                    new ParamFact("WBC", 6.0, "10^3/uL", 4.0, 11.0, ParamStatus.NORMAL, 1)));

    @Test
    void validSummaryIsParsedAndInventedParametersAreDropped() throws Exception {
        OpenAiClient c = clientReturning("""
                {"summary":"Your hemoglobin is a little under the range printed in the report.",
                 "terms":[{"term":"Hemoglobin","meaning":"Carries oxygen."}],
                 "abnormalExplanations":[{"name":"Hemoglobin","explanation":"Below the report range; discuss with your doctor."},
                                         {"name":"Made Up Test","explanation":"should be dropped"},
                                         {"name":"WBC","explanation":"normal values must not be listed as abnormal"}],
                 "uncertainty":"Extracted automatically."}""");
        SummaryResult r = c.summarize(input);
        assertFalse(r.simulated());
        assertEquals(1, r.abnormal().size());
        assertEquals("Hemoglobin", r.abnormal().get(0).name());
    }

    @Test
    void responseWithMedicationAdviceIsRejected() throws Exception {
        OpenAiClient c = clientReturning("{\"summary\":\"You should stop taking your medication.\",\"abnormalExplanations\":[]}");
        assertThrows(AiException.class, () -> c.summarize(input));
    }

    @Test
    void nonJsonOrEmptyOutputIsRejected() throws Exception {
        assertThrows(AiException.class, () -> clientReturning("not json at all").summarize(input));
        stop();
        assertThrows(AiException.class, () -> clientReturning("{\"summary\":\"\"}").summarize(input));
    }

    @Test
    void chatCitationsOutsideTheRetrievedExcerptsAreRemoved() throws Exception {
        OpenAiClient c = clientReturning("""
                {"answer":"From your records: hemoglobin was 11.2 g/dL.",
                 "sources":[{"documentId":5,"page":1},{"documentId":999,"page":3}],"insufficientInformation":false}""");
        ChatResult r = c.chat(new ChatInput("hemoglobin?", List.of(new Excerpt(5L, "Doc", 1, "Hemoglobin 11.2")), List.of()));
        assertEquals(1, r.sources().size());
        assertEquals(5L, r.sources().get(0).documentId());
    }
}
