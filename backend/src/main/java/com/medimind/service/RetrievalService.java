package com.medimind.service;

import com.medimind.ai.AiModels.Excerpt;
import com.medimind.entity.ExtractedMedicalData;
import com.medimind.entity.HealthParameter;
import com.medimind.entity.MedicalDocument;
import com.medimind.repository.ExtractedMedicalDataRepository;
import com.medimind.repository.HealthParameterRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

/** Keyword retrieval over ONE patient's own records (always filtered by user id). */
@Service
@RequiredArgsConstructor
public class RetrievalService {
    private static final Set<String> STOP = Set.of("the", "and", "what", "was", "were", "are", "how", "is", "my", "me", "for",
            "with", "this", "that", "from", "have", "has", "about", "can", "you", "does", "did", "tell", "your", "show", "last",
            "please", "any", "into", "when", "which", "than", "report", "reports", "result", "results", "mean", "means");
    private static final int MAX_EXCERPTS = 6, TOP_CHUNKS = 4, LINES_PER_CHUNK = 10;

    private final ExtractedMedicalDataRepository extracted;
    private final HealthParameterRepository params;

    private record Scored(Excerpt excerpt, int score, Instant uploadedAt) {}

    @Transactional(readOnly = true)
    public List<Excerpt> retrieve(Long userId, String question) {
        Set<String> tokens = tokens(question);
        if (tokens.isEmpty()) return List.of();
        List<Excerpt> out = new ArrayList<>(parameterHistory(userId, question.toLowerCase(Locale.ROOT)));

        List<Scored> scored = new ArrayList<>();
        for (ExtractedMedicalData d : extracted.findByDocumentUserId(userId)) {
            MedicalDocument doc = d.getDocument();
            String[] pages = d.getRawText().split("\f", -1);
            for (int i = 0; i < pages.length; i++) {
                for (String chunk : chunks(pages[i])) {
                    String low = chunk.toLowerCase(Locale.ROOT);
                    int score = 0;
                    for (String t : tokens) if (low.contains(t)) score++;
                    if (score > 0) scored.add(new Scored(new Excerpt(doc.getId(), doc.getTitle(), i + 1, chunk), score, doc.getUploadedAt()));
                }
            }
        }
        scored.sort(Comparator.comparingInt(Scored::score).reversed().thenComparing(Scored::uploadedAt, Comparator.reverseOrder()));
        for (Scored s : scored.stream().limit(TOP_CHUNKS).toList()) if (out.size() < MAX_EXCERPTS) out.add(s.excerpt());
        return out;
    }

    /** If the question names a measured parameter, add a compact history so trend questions can be answered. */
    private List<Excerpt> parameterHistory(Long userId, String lowerQuestion) {
        Map<String, List<HealthParameter>> byName = new LinkedHashMap<>();
        for (HealthParameter p : params.findByUserIdOrderByMeasuredOnDescIdDesc(userId)) {
            byName.computeIfAbsent(p.getNormalizedName(), k -> new ArrayList<>()).add(p);
        }
        List<Excerpt> result = new ArrayList<>();
        for (var e : byName.entrySet()) {
            String first = e.getKey().split(" ")[0];
            if (!(lowerQuestion.contains(e.getKey()) || (first.length() >= 5 && lowerQuestion.contains(first)))) continue;
            List<HealthParameter> list = e.getValue();
            StringBuilder sb = new StringBuilder("History of " + list.get(0).getName() + " from your reports (newest first):\n");
            for (HealthParameter p : list) {
                sb.append("- ").append(p.getMeasuredOn()).append(": ").append(p.getValueNumeric()).append(' ')
                  .append(p.getUnit() == null ? "" : p.getUnit()).append(" (").append(p.getStatus());
                if (p.getRefLow() != null || p.getRefHigh() != null) sb.append("; report range ").append(p.getRefLow() == null ? "" : p.getRefLow()).append(" - ").append(p.getRefHigh() == null ? "" : p.getRefHigh());
                sb.append(")\n");
            }
            HealthParameter latest = list.get(0);
            result.add(new Excerpt(latest.getDocument().getId(), latest.getDocument().getTitle(), latest.getPageNumber(), sb.toString()));
            if (result.size() >= 2) break;
        }
        return result;
    }

    static Set<String> tokens(String q) {
        Set<String> t = new LinkedHashSet<>();
        for (String w : q.toLowerCase(Locale.ROOT).split("[^a-z0-9]+")) if (w.length() >= 3 && !STOP.contains(w)) t.add(w);
        return t;
    }

    static List<String> chunks(String page) {
        String[] lines = page.split("\\R");
        List<String> out = new ArrayList<>();
        for (int i = 0; i < lines.length; i += LINES_PER_CHUNK) {
            String c = String.join("\n", Arrays.copyOfRange(lines, i, Math.min(lines.length, i + LINES_PER_CHUNK))).strip();
            if (c.length() > 20) out.add(c.length() > 1500 ? c.substring(0, 1500) : c);
        }
        return out;
    }
}
