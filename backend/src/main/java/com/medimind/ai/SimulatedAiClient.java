package com.medimind.ai;

import com.medimind.ai.AiModels.*;
import com.medimind.entity.ParamStatus;

import java.util.*;

/**
 * Deterministic, template-based stand-in used when no AI model is available.
 * Every output is explicitly labelled as simulated - it is NOT AI analysis.
 */
public class SimulatedAiClient {
    public static final String MODEL = "simulated";
    public static final String LABEL = "SIMULATED (template-based, no AI model was used)";

    private static final Map<String, String> GLOSSARY = new LinkedHashMap<>();
    static {
        GLOSSARY.put("hemoglobin a1c", "Reflects average blood sugar over roughly the last 2-3 months.");
        GLOSSARY.put("hemoglobin", "A protein in red blood cells that carries oxygen around the body.");
        GLOSSARY.put("hematocrit", "The share of your blood volume made up of red blood cells.");
        GLOSSARY.put("wbc", "White blood cells, which are part of the immune system.");
        GLOSSARY.put("rbc", "Red blood cells, which carry oxygen.");
        GLOSSARY.put("platelet", "Small cell fragments that help blood to clot.");
        GLOSSARY.put("mcv", "The average size of your red blood cells.");
        GLOSSARY.put("ferritin", "A protein that stores iron; often used as a marker of iron stores.");
        GLOSSARY.put("glucose", "Blood sugar, the main fuel for the body's cells.");
        GLOSSARY.put("creatinine", "A waste product from muscles that the kidneys filter out.");
        GLOSSARY.put("alt", "An enzyme found mostly in the liver.");
        GLOSSARY.put("tsh", "A hormone from the pituitary gland that signals the thyroid.");
        GLOSSARY.put("vitamin d", "A vitamin involved in bone health and many body processes.");
        GLOSSARY.put("ldl", "Often called 'bad' cholesterol; a type of fat carried in the blood.");
        GLOSSARY.put("hdl", "Often called 'good' cholesterol; a type of fat carried in the blood.");
        GLOSSARY.put("triglycerides", "A type of fat found in the blood.");
        GLOSSARY.put("total cholesterol", "The overall amount of cholesterol in the blood.");
    }

    public SummaryResult summarize(SummaryInput in, String reason) {
        List<ParamFact> ps = in.params();
        long low = ps.stream().filter(p -> p.status() == ParamStatus.LOW).count();
        long high = ps.stream().filter(p -> p.status() == ParamStatus.HIGH).count();
        long normal = ps.stream().filter(p -> p.status() == ParamStatus.NORMAL).count();
        long unknown = ps.size() - low - high - normal;

        StringBuilder s = new StringBuilder("[" + LABEL + "] ");
        if (ps.isEmpty()) {
            s.append("No numeric laboratory values with units or reference ranges could be read from \"")
             .append(in.title()).append("\". The full extracted text is available below.");
        } else {
            s.append("\"").append(in.title()).append("\" contains ").append(ps.size()).append(" measured value(s): ")
             .append(normal).append(" within the reference range printed in the report, ")
             .append(low + high).append(" outside it (").append(low).append(" low, ").append(high).append(" high)");
            if (unknown > 0) s.append(", and ").append(unknown).append(" without a reference range");
            s.append(". Values outside a range are not a diagnosis; they are points to talk through with your doctor.");
        }

        List<Explanation> abnormal = new ArrayList<>();
        for (ParamFact p : ps) {
            if (p.status() != ParamStatus.LOW && p.status() != ParamStatus.HIGH) continue;
            abnormal.add(new Explanation(p.name(), "Your value was " + fmt(p.value()) + unit(p.unit()) + ", which is "
                    + (p.status() == ParamStatus.LOW ? "below" : "above") + " the reference range given in the report ("
                    + range(p) + "). Many everyday factors can move a value outside a range, and a single result does not by "
                    + "itself show a medical condition. Your doctor can interpret it alongside your history and symptoms."));
        }

        List<Term> terms = new ArrayList<>();
        Set<String> used = new HashSet<>();
        for (ParamFact p : ps) {
            String n = p.name().toLowerCase(Locale.ROOT);
            for (var e : GLOSSARY.entrySet()) {
                if (n.contains(e.getKey()) && used.add(e.getKey())) { terms.add(new Term(p.name(), e.getValue())); break; }
            }
        }
        String uncertainty = "Numbers were read automatically from the document and may contain extraction errors - please compare "
                + "with the original report. Values without a printed reference range were not classified.";
        return new SummaryResult(s.toString(), terms, abnormal, uncertainty, true, MODEL, reason);
    }

    public ChatResult chat(ChatInput in, String reason) {
        if (in.excerpts().isEmpty()) {
            return new ChatResult("[" + LABEL + "] I could not find anything in your uploaded records that relates to this "
                    + "question, so I can't answer it from your documents. Try mentioning a test name (for example "
                    + "\"hemoglobin\") or upload the relevant report. (" + reason + ")", List.of(), true, true, MODEL);
        }
        StringBuilder sb = new StringBuilder("[" + LABEL + "] No AI model was used. These are the passages from your own records "
                + "that best match your question:\n");
        List<SourceRef> refs = new ArrayList<>();
        for (Excerpt e : in.excerpts()) {
            String t = e.text().strip();
            sb.append("\n- From \"").append(e.title()).append("\" (page ").append(e.page()).append("): ")
              .append(t.length() > 350 ? t.substring(0, 350) + "..." : t).append('\n');
            refs.add(new SourceRef(e.documentId(), e.title(), e.page()));
        }
        sb.append("\n(").append(reason).append(")");
        return new ChatResult(sb.toString(), refs, false, true, MODEL);
    }

    private static String unit(String u) { return u == null ? "" : " " + u; }
    private static String fmt(double v) { return v == Math.rint(v) ? String.valueOf((long) v) : String.valueOf(v); }
    private static String range(ParamFact p) {
        if (p.refLow() != null && p.refHigh() != null) return fmt(p.refLow()) + " - " + fmt(p.refHigh()) + unit(p.unit());
        if (p.refHigh() != null) return "< " + fmt(p.refHigh()) + unit(p.unit());
        return "> " + fmt(p.refLow()) + unit(p.unit());
    }
}
