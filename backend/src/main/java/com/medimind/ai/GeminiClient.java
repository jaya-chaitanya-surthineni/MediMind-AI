
package com.medimind.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.medimind.ai.AiModels.*;
import com.medimind.config.AppProperties;
import com.medimind.entity.ParamStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.*;
import java.util.regex.Pattern;

@Component
public class GeminiClient {

    private static final int MAX_DOC_CHARS = 12000;

    private static final Pattern MED_CHANGE = Pattern.compile(
        "(?i)\\b(stop|discontinue|increase|decrease|double|skip|start)\\b.{0,40}\\b(medication|medicine|dose|dosage|tablet|pill|insulin)\\b"
    );

    private final AppProperties props;
    private final ObjectMapper mapper;
    private final RestClient client;

    public GeminiClient(AppProperties props, ObjectMapper mapper) {
        this.props = props;
        this.mapper = mapper;

        SimpleClientHttpRequestFactory factory =
            new SimpleClientHttpRequestFactory();

        factory.setConnectTimeout(10000);
        factory.setReadTimeout(60000);

        this.client = RestClient.builder()
            .requestFactory(factory)
            .baseUrl(props.getGemini().getBaseUrl())
            .build();
    }

    public boolean isConfigured() {
        String key = props.getGemini().getApiKey();
        return key != null && !key.isBlank();
    }

    public SummaryResult summarize(SummaryInput in) {

        StringBuilder user = new StringBuilder();

        user.append("Document title: ").append(in.title())
            .append("\nDocument type: ").append(in.docType())
            .append("\n\n");

        user.append("Extracted facts and report reference ranges:\n");

        for (ParamFact p : in.params()) {
            user.append("- ").append(p.name())
                .append(": ").append(p.value())
                .append(" ").append(p.unit() == null ? "" : p.unit())
                .append(" | reference low=").append(p.refLow())
                .append(" high=").append(p.refHigh())
                .append(" | status=").append(p.status())
                .append(" | page ").append(p.page())
                .append("\n");
        }

        String text = in.text().length() > MAX_DOC_CHARS
            ? in.text().substring(0, MAX_DOC_CHARS)
            : in.text();

        user.append("\nDocument:\n").append(text);

        JsonNode n = complete(Prompts.SUMMARY_SYSTEM, user.toString());

        String summary = clean(n.path("summary").asText(""), 2000);

        if (summary.isBlank()) {
            throw new AiException("Missing summary");
        }

        List<Term> terms = new ArrayList<>();

        for (JsonNode t : n.path("terms")) {
            String term = clean(t.path("term").asText(""), 120);
            String meaning = clean(t.path("meaning").asText(""), 300);

            if (!term.isBlank() && !meaning.isBlank() && terms.size() < 10) {
                terms.add(new Term(term, meaning));
            }
        }

        Map<String, String> abnormalNames = new HashMap<>();

        for (ParamFact p : in.params()) {
            if (p.status() == ParamStatus.LOW ||
                p.status() == ParamStatus.HIGH) {
                abnormalNames.put(
                    p.name().toLowerCase(Locale.ROOT), p.name()
                );
            }
        }

        List<Explanation> abnormal = new ArrayList<>();

        for (JsonNode e : n.path("abnormalExplanations")) {
            String canonical = abnormalNames.get(
                clean(e.path("name").asText(""), 120)
                    .toLowerCase(Locale.ROOT)
            );

            String explanation = clean(
                e.path("explanation").asText(""), 800
            );

            if (canonical != null && !explanation.isBlank()) {
                abnormal.add(new Explanation(canonical, explanation));
            }
        }

        String uncertainty = clean(
            n.path("uncertainty").asText(""), 1000
        );

        if (uncertainty.isBlank()) {
            uncertainty =
                "Automatically extracted values may contain errors. Compare with the original report.";
        }

        rejectMedicationAdvice(
            summary,
            uncertainty,
            abnormal.stream().map(Explanation::explanation).toList()
        );

        return new SummaryResult(
            summary, terms, abnormal, uncertainty,
            false, props.getGemini().getModel(), null
        );
    }

    public ChatResult chat(ChatInput in) {

        StringBuilder user = new StringBuilder();

        for (ChatTurn t : in.history()) {
            user.append(t.role()).append(": ")
                .append(clean(t.content(), 600)).append("\n");
        }

        user.append("\nRetrieved medical records:\n");

        Set<String> allowed = new HashSet<>();

        for (Excerpt e : in.excerpts()) {
            user.append("[documentId=").append(e.documentId())
                .append(" title=\"").append(e.title())
                .append("\" page=").append(e.page()).append("]\n")
                .append(e.text()).append("\n\n");

            allowed.add(e.documentId() + ":" + e.page());
        }

        user.append("\nQuestion: ").append(in.question());

        JsonNode n = complete(Prompts.CHAT_SYSTEM, user.toString());

        String answer = clean(n.path("answer").asText(""), 4000);

        if (answer.isBlank()) {
            throw new AiException("Missing answer");
        }

        rejectMedicationAdvice(answer);

        List<SourceRef> sources = new ArrayList<>();
        Set<String> seen = new HashSet<>();

        for (JsonNode s : n.path("sources")) {

            String key = s.path("documentId").asLong(-1)
                + ":" + s.path("page").asInt(-1);

            if (!allowed.contains(key) || !seen.add(key)) {
                continue;
            }

            in.excerpts().stream()
                .filter(e -> (e.documentId() + ":" + e.page()).equals(key))
                .findFirst()
                .ifPresent(e -> sources.add(
                    new SourceRef(e.documentId(), e.title(), e.page())
                ));
        }

        return new ChatResult(
            answer, sources,
            n.path("insufficientInformation").asBoolean(false),
            false, props.getGemini().getModel()
        );
    }

    


private JsonNode complete(String system, String user) {

    String prompt =
        "SYSTEM INSTRUCTIONS:\n" + system +
        "\n\nUSER REQUEST:\n" + user;

    Map<String, Object> body = Map.of(
        "model", props.getGemini().getModel(),
        "input", prompt,
        "store", false,
        "response_format", Map.of(
            "type", "text",
            "mime_type", "application/json"
        )
    );

    JsonNode response = client.post()
        .uri("/interactions")
        .header("x-goog-api-key", props.getGemini().getApiKey())
        .contentType(MediaType.APPLICATION_JSON)
        .body(body)
        .retrieve()
        .body(JsonNode.class);

    String content = "";

    if (response != null) {

        content = response.path("output_text").asText("");

        if (content.isBlank()) {
            for (JsonNode step : response.path("steps")) {
                if ("model_output".equals(step.path("type").asText())) {
                    for (JsonNode part : step.path("content")) {
                        if ("text".equals(part.path("type").asText())) {
                            content = part.path("text").asText("");
                        }
                    }
                }
            }
        }
    }

    try {
        JsonNode parsed = mapper.readTree(content);

        if (parsed == null || !parsed.isObject()) {
            throw new AiException(
                "Gemini response was not a JSON object"
            );
        }

        return parsed;

    } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
        throw new AiException(
            "Gemini response was not valid JSON", e
        );
    }
}

    

    private static void rejectMedicationAdvice(String... texts) {
        for (String t : texts) {
            if (MED_CHANGE.matcher(t).find()) {
                throw new AiException("Response contained medication advice");
            }
        }
    }

    private static void rejectMedicationAdvice(
        String a, String b, List<String> others
    ) {
        rejectMedicationAdvice(a, b);
        rejectMedicationAdvice(others.toArray(new String[0]));
    }

    static String clean(String s, int max) {
        String c = s == null ? ""
            : s.replaceAll("[\\p{Cntrl}&&[^\\n\\t]]", "").strip();

        return c.length() > max ? c.substring(0, max) : c;
    }
}
