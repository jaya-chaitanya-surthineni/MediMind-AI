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

/** Calls the OpenAI Chat Completions API (server side only) and validates the structured JSON it returns. */
@Component
public class OpenAiClient {
    private static final int MAX_DOC_CHARS = 12000;
    private static final Pattern MED_CHANGE = Pattern.compile(
            "(?i)\\b(stop|discontinue|increase|decrease|double|skip|start)\\b.{0,40}\\b(medication|medicine|dose|dosage|tablet|pill|insulin)\\b");

    private final AppProperties props;
    private final ObjectMapper mapper;
    private final RestClient client;

    public OpenAiClient(AppProperties props, ObjectMapper mapper) {
        this.props = props;
        this.mapper = mapper;
        SimpleClientHttpRequestFactory f = new SimpleClientHttpRequestFactory();
        f.setConnectTimeout(10_000);
        f.setReadTimeout(60_000);
        this.client = RestClient.builder().requestFactory(f).baseUrl(props.getOpenai().getBaseUrl()).build();
    }

    public boolean isConfigured() {
        String k = props.getOpenai().getApiKey();
        return k != null && !k.isBlank();
    }

    public SummaryResult summarize(SummaryInput in) {
        StringBuilder user = new StringBuilder();
        user.append("Document title: ").append(in.title()).append("\nDocument type: ").append(in.docType()).append("\n\n");
        user.append("Facts parsed from the document (status computed only from the report's own reference range):\n");
        for (ParamFact p : in.params()) {
            user.append("- ").append(p.name()).append(": ").append(p.value()).append(' ').append(p.unit() == null ? "" : p.unit())
                .append(" | reference low=").append(p.refLow()).append(" high=").append(p.refHigh())
                .append(" | status=").append(p.status()).append(" | page ").append(p.page()).append('\n');
        }
        String text = in.text().length() > MAX_DOC_CHARS ? in.text().substring(0, MAX_DOC_CHARS) : in.text();
        user.append("\n<document>\n").append(text).append("\n</document>");

        JsonNode n = complete(Prompts.SUMMARY_SYSTEM, user.toString());
        String summary = clean(n.path("summary").asText(""), 2000);
        if (summary.isBlank()) throw new AiException("Missing summary");

        List<Term> terms = new ArrayList<>();
        for (JsonNode t : n.path("terms")) {
            String term = clean(t.path("term").asText(""), 120), meaning = clean(t.path("meaning").asText(""), 300);
            if (!term.isBlank() && !meaning.isBlank() && terms.size() < 10) terms.add(new Term(term, meaning));
        }
        Map<String, String> abnormalNames = new HashMap<>();
        for (ParamFact p : in.params()) {
            if (p.status() == ParamStatus.LOW || p.status() == ParamStatus.HIGH) abnormalNames.put(p.name().toLowerCase(Locale.ROOT), p.name());
        }
        List<Explanation> abnormal = new ArrayList<>();
        for (JsonNode e : n.path("abnormalExplanations")) {
            String canonical = abnormalNames.get(clean(e.path("name").asText(""), 120).toLowerCase(Locale.ROOT));
            String expl = clean(e.path("explanation").asText(""), 800);
            if (canonical != null && !expl.isBlank()) abnormal.add(new Explanation(canonical, expl));   // drops invented names
        }
        String uncertainty = clean(n.path("uncertainty").asText(""), 1000);
        if (uncertainty.isBlank()) uncertainty = "Numbers were extracted automatically and may contain errors; please compare with the original report.";

        rejectMedicationAdvice(summary, uncertainty, abnormal.stream().map(Explanation::explanation).toList());
        return new SummaryResult(summary, terms, abnormal, uncertainty, false, props.getOpenai().getModel(), null);
    }

    public ChatResult chat(ChatInput in) {
        StringBuilder user = new StringBuilder();
        for (ChatTurn t : in.history()) user.append(t.role()).append(": ").append(clean(t.content(), 600)).append('\n');
        user.append("\n<records>\n");
        Set<String> allowed = new HashSet<>();
        for (Excerpt e : in.excerpts()) {
            user.append("[documentId=").append(e.documentId()).append(" title=\"").append(e.title()).append("\" page=")
                .append(e.page()).append("]\n").append(e.text()).append("\n\n");
            allowed.add(e.documentId() + ":" + e.page());
        }
        user.append("</records>\n\nQuestion: ").append(in.question());

        JsonNode n = complete(Prompts.CHAT_SYSTEM, user.toString());
        String answer = clean(n.path("answer").asText(""), 4000);
        if (answer.isBlank()) throw new AiException("Missing answer");
        rejectMedicationAdvice(answer);

        List<SourceRef> sources = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (JsonNode s : n.path("sources")) {
            String key = s.path("documentId").asLong(-1) + ":" + s.path("page").asInt(-1);
            if (!allowed.contains(key) || !seen.add(key)) continue;   // only citations that were actually retrieved
            in.excerpts().stream().filter(e -> (e.documentId() + ":" + e.page()).equals(key)).findFirst()
                .ifPresent(e -> sources.add(new SourceRef(e.documentId(), e.title(), e.page())));
        }
        return new ChatResult(answer, sources, n.path("insufficientInformation").asBoolean(false), false, props.getOpenai().getModel());
    }

    private JsonNode complete(String system, String user) {
        Map<String, Object> body = Map.of(
                "model", props.getOpenai().getModel(),
                "temperature", 0.2,
                "response_format", Map.of("type", "json_object"),
                "messages", List.of(Map.of("role", "system", "content", system), Map.of("role", "user", "content", user)));
        JsonNode resp = client.post().uri("/chat/completions")
                .header("Authorization", "Bearer " + props.getOpenai().getApiKey())
                .contentType(MediaType.APPLICATION_JSON).body(body).retrieve().body(JsonNode.class);
        String content = resp == null ? "" : resp.path("choices").path(0).path("message").path("content").asText("");
        try {
            JsonNode parsed = mapper.readTree(content);
            if (!parsed.isObject()) throw new AiException("AI response was not a JSON object");
            return parsed;
        } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
            throw new AiException("AI response was not valid JSON", e);
        }
    }

    private static void rejectMedicationAdvice(String... texts) {
        for (String t : texts) if (MED_CHANGE.matcher(t).find()) throw new AiException("Response contained medication advice");
    }

    private static void rejectMedicationAdvice(String a, String b, List<String> others) {
        rejectMedicationAdvice(a, b);
        rejectMedicationAdvice(others.toArray(new String[0]));
    }

    static String clean(String s, int max) {
        String c = s == null ? "" : s.replaceAll("[\\p{Cntrl}&&[^\\n\\t]]", "").strip();
        return c.length() > max ? c.substring(0, max) : c;
    }
}
