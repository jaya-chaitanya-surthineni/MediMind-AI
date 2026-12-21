package com.medimind.service;

import com.medimind.dto.Dtos.*;
import com.medimind.entity.HealthParameter;
import com.medimind.entity.ParamStatus;
import com.medimind.exception.ApiException;
import com.medimind.extraction.MedicalDataExtractor;
import com.medimind.repository.HealthParameterRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

/** Describes how values changed over time. It never interprets a change as a disease. */
@Service
@RequiredArgsConstructor
public class TrendService {
    private final HealthParameterRepository params;

    @Transactional(readOnly = true)
    public List<TrendOption> options(Long userId) {
        Map<String, List<HealthParameter>> g = group(params.findByUserIdOrderByMeasuredOnDescIdDesc(userId));
        return g.values().stream()
                .map(l -> new TrendOption(l.get(0).getName(), l.get(0).getNormalizedName(), l.size(), l.get(0).getStatus()))
                .sorted(Comparator.comparing(TrendOption::name, String.CASE_INSENSITIVE_ORDER)).toList();
    }

    @Transactional(readOnly = true)
    public TrendSeries series(Long userId, String name, LocalDate from, LocalDate to) {
        String key = MedicalDataExtractor.normalize(name);
        List<HealthParameter> list = params.findByUserIdAndNormalizedNameOrderByMeasuredOnAscIdAsc(userId, key).stream()
                .filter(p -> from == null || !p.getMeasuredOn().isBefore(from))
                .filter(p -> to == null || !p.getMeasuredOn().isAfter(to)).toList();
        if (list.isEmpty()) throw new ApiException.NotFound("No values were found for this parameter in the selected period.");

        List<TrendPoint> points = list.stream().map(p -> new TrendPoint(p.getMeasuredOn(), p.getValueNumeric(), p.getUnit(),
                p.getRefLow(), p.getRefHigh(), p.getStatus(), p.getDocument().getId(), p.getPageNumber())).toList();
        TrendPoint last = points.get(points.size() - 1);
        Set<String> units = points.stream().map(TrendPoint::unit).filter(Objects::nonNull).collect(Collectors.toSet());
        boolean consistent = units.size() <= 1;

        Double delta = null, pct = null;
        if (points.size() >= 2 && consistent) {
            double prev = points.get(points.size() - 2).value();
            delta = round(last.value() - prev);
            if (prev != 0) pct = round((last.value() - prev) / prev * 100);
        }
        return new TrendSeries(list.get(list.size() - 1).getName(), key, last.unit(), consistent, points, delta, pct,
                last.status(), last.refLow(), last.refHigh());
    }

    private static Map<String, List<HealthParameter>> group(List<HealthParameter> all) {
        Map<String, List<HealthParameter>> g = new LinkedHashMap<>();
        for (HealthParameter p : all) g.computeIfAbsent(p.getNormalizedName(), k -> new ArrayList<>()).add(p);
        return g;
    }

    private static double round(double v) { return Math.round(v * 100.0) / 100.0; }

    static boolean abnormal(ParamStatus s) { return s == ParamStatus.LOW || s == ParamStatus.HIGH; }
}
