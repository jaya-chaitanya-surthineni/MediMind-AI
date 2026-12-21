package com.medimind.extraction;

import com.medimind.entity.ParamStatus;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Rule-based parser for lab-style lines: "Name  value  unit  low - high". Pure Java, no Spring. */
public class MedicalDataExtractor {

    public record ParsedParameter(String name, String normalizedName, double value, String unit,
                                  Double refLow, Double refHigh, ParamStatus status, int page, String sourceLine) {}

    private static final Pattern NUMBER = Pattern.compile("^\\d{1,7}(?:\\.\\d{1,4})?$");
    private static final Pattern UNIT = Pattern.compile("^(?:%|fL|pg|[A-Za-z\u00b5\u03bc^0-9.*%]+(?:/[A-Za-z\u00b5\u03bc^0-9.*%]+)+)$");
    private static final Pattern RANGE = Pattern.compile("(\\d+(?:\\.\\d+)?)\\s*(?:-|\u2013|\u2014|to)\\s*(\\d+(?:\\.\\d+)?)");
    private static final Pattern UPPER = Pattern.compile("(?:<=|<|\u2264)\\s*(\\d+(?:\\.\\d+)?)");
    private static final Pattern LOWER = Pattern.compile("(?:>=|>|\u2265)\\s*(\\d+(?:\\.\\d+)?)");
    private static final Pattern TEXT_UPPER = Pattern.compile(
    "(?i)(?:less\\s+than|below|under)\\s*(\\d+(?:\\.\\d+)?)"
    );

    private static final Pattern TEXT_LOWER = Pattern.compile(
    "(?i)(\\d+(?:\\.\\d+)?)\\s*(?:or\\s+higher|or\\s+above|or\\s+more|and\\s+above)"
    );
    private static final String DATE = "(\\d{4}-\\d{2}-\\d{2}|\\d{2}[/-]\\d{2}[/-]\\d{4})";
    private static final Pattern REPORT_DATE = Pattern.compile("(?i)report\\s*date[^\\n\\d]{0,10}" + DATE);
    private static final Pattern ANY_DATE = Pattern.compile("(?i)(?:collected|collection|specimen|sample|date)[^\\n\\d]{0,25}" + DATE);
    private static final List<String> SKIP_PREFIXES = List.of("page ", "phone", "tel", "fax", "age ", "patient id",
            "mrn", "accession", "sample id", "lab id", "pin ", "zip", "dob");
    private static final Map<String, String> ALIASES = Map.ofEntries(
            Map.entry("hb", "hemoglobin"), Map.entry("hgb", "hemoglobin"), Map.entry("haemoglobin", "hemoglobin"),
            Map.entry("wbc count", "wbc"), Map.entry("white blood cell count", "wbc"),
            Map.entry("platelets", "platelet count"), Map.entry("ldl", "ldl cholesterol"),
            Map.entry("hdl", "hdl cholesterol"), Map.entry("fasting glucose", "glucose fasting"),
            Map.entry("fasting blood sugar", "glucose fasting"), Map.entry("hba1c", "hemoglobin a1c"),
            Map.entry("a1c", "hemoglobin a1c"));

    public List<ParsedParameter> parse(List<String> pages) {
        List<ParsedParameter> out = new ArrayList<>();
        for (int p = 0; p < pages.size(); p++) {
            for (String raw : pages.get(p).split("\\R")) {
                parseLine(raw, p + 1).ifPresent(out::add);
            }
        }
        return out;
    }

    public Optional<ParsedParameter> parseLine(String raw, int page) {
        String line = raw.replace('\u00a0', ' ').trim();
        if (line.length() < 5 || line.length() > 200) return Optional.empty();
        String[] t = line.split("\\s+");
        int vi = -1;
        for (int i = 1; i < t.length; i++) {
            if (NUMBER.matcher(t[i]).matches()) { vi = i; break; }
        }
        if (vi < 1) return Optional.empty();
        String name = String.join(" ", Arrays.copyOfRange(t, 0, vi)).replaceAll("[:;,\\s]+$", "").trim();
        if (name.length() < 2 || name.length() > 80 || !name.matches(".*[A-Za-z].*")) return Optional.empty();
        String lower = name.toLowerCase(Locale.ROOT) + " ";
        for (String s : SKIP_PREFIXES) if (lower.startsWith(s)) return Optional.empty();

        double value = Double.parseDouble(t[vi]);
        int ri = vi + 1;
        String unit = null;
        if (ri < t.length && UNIT.matcher(t[ri]).matches()) { unit = t[ri]; ri++; }
        String rest = String.join(" ", Arrays.copyOfRange(t, ri, t.length));

        Double low = null, high = null;
        Matcher m = RANGE.matcher(rest);
        if (m.find()) {
            double a = Double.parseDouble(m.group(1)), b = Double.parseDouble(m.group(2));
            if (a <= b) { low = a; high = b; }
        } else if ((m = UPPER.matcher(rest)).find()) {
            high = Double.parseDouble(m.group(1));
        }         if ((m = RANGE.matcher(rest)).find()) {
            double a = Double.parseDouble(m.group(1));
            double b = Double.parseDouble(m.group(2));

            if (a <= b) {
                low = a;
                high = b;
            }
        } else if ((m = UPPER.matcher(rest)).find()) {
            high = Double.parseDouble(m.group(1));
        } else if ((m = LOWER.matcher(rest)).find()) {
            low = Double.parseDouble(m.group(1));
        } else if ((m = TEXT_UPPER.matcher(rest)).find()) {
            high = Double.parseDouble(m.group(1));
        } else if ((m = TEXT_LOWER.matcher(rest)).find()) {
            low = Double.parseDouble(m.group(1));
        }
        if (unit == null && low == null && high == null) return Optional.empty();
        return Optional.of(new ParsedParameter(name, normalize(name), value, unit, low, high,
                status(value, low, high), page, line.length() > 500 ? line.substring(0, 500) : line));
    }

    /** Status is derived ONLY from the reference range printed in the report; no range means UNKNOWN. */
    public static ParamStatus status(double v, Double low, Double high) {
        if (low == null && high == null) return ParamStatus.UNKNOWN;
        if (low != null && v < low) return ParamStatus.LOW;
        if (high != null && v > high) return ParamStatus.HIGH;
        return ParamStatus.NORMAL;
    }

    public static String normalize(String name) {
        String n = name.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9 ]", " ").replaceAll("\\s+", " ").trim();
        return ALIASES.getOrDefault(n, n);
    }

    public Optional<LocalDate> detectReportDate(String text) {
        Matcher m = REPORT_DATE.matcher(text);
        if (!m.find()) { m = ANY_DATE.matcher(text); if (!m.find()) return Optional.empty(); }
        String s = m.group(1);
        try {
            if (s.matches("\\d{4}-\\d{2}-\\d{2}")) return Optional.of(LocalDate.parse(s));
            return Optional.of(LocalDate.parse(s.replace('-', '/'), DateTimeFormatter.ofPattern("dd/MM/yyyy")));
        } catch (DateTimeParseException e) {
            return Optional.empty();
        }
    }
}
