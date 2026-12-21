package com.medimind;

import com.medimind.entity.ParamStatus;
import com.medimind.extraction.MedicalDataExtractor;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class MedicalDataExtractorTest {
    private final MedicalDataExtractor ex = new MedicalDataExtractor();

    @Test
    void parsesValueUnitAndRangeAndComputesStatusFromTheReportRange() {
        var low = ex.parseLine("Hemoglobin                  11.4      g/dL         12.0 - 15.5        L", 1).orElseThrow();
        assertEquals("Hemoglobin", low.name());
        assertEquals(11.4, low.value());
        assertEquals("g/dL", low.unit());
        assertEquals(12.0, low.refLow());
        assertEquals(15.5, low.refHigh());
        assertEquals(ParamStatus.LOW, low.status());
    }

    @Test
    void supportsUpperOnlyAndLowerOnlyRanges() {
        var ldl = ex.parseLine("LDL Cholesterol 148 mg/dL < 100 H", 2).orElseThrow();
        assertNull(ldl.refLow());
        assertEquals(100.0, ldl.refHigh());
        assertEquals(ParamStatus.HIGH, ldl.status());
        var hdl = ex.parseLine("HDL Cholesterol 52 mg/dL > 50", 2).orElseThrow();
        assertEquals(ParamStatus.NORMAL, hdl.status());
    }

    @Test
    void neverInventsAReferenceRange() {
        var p = ex.parseLine("Glucose 98 mg/dL", 1).orElseThrow();
        assertNull(p.refLow());
        assertNull(p.refHigh());
        assertEquals(ParamStatus.UNKNOWN, p.status());
    }

    @Test
    void ignoresNonResultLines() {
        assertTrue(ex.parseLine("Page 1 of 2", 1).isEmpty());
        assertTrue(ex.parseLine("Report Date: 2025-01-15", 1).isEmpty());
        assertTrue(ex.parseLine("Patient: Alex Morgan (fictional)     Sex: Female     DOB: 1991-04-12", 1).isEmpty());
    }

    @Test
    void keepsDigitsInsideNames() {
        assertEquals("Vitamin B12", ex.parseLine("Vitamin B12 450 pg/mL 200 - 900", 1).orElseThrow().name());
        assertEquals("hemoglobin a1c", MedicalDataExtractor.normalize("HbA1c"));
    }

    @Test
    void recordsThePageOfEachValue() {
        List<MedicalDataExtractor.ParsedParameter> ps = ex.parse(List.of("Header\n", "WBC 6.8 10^3/uL 4.0 - 11.0"));
        assertEquals(1, ps.size());
        assertEquals(2, ps.get(0).page());
    }

    @Test
    void detectsReportDate() {
        assertEquals(LocalDate.of(2025, 1, 15), ex.detectReportDate("Lab\nReport Date: 2025-01-15\n").orElseThrow());
        assertEquals(LocalDate.of(2025, 6, 18), ex.detectReportDate("Collected: 18/06/2025").orElseThrow());
        assertTrue(ex.detectReportDate("no dates here").isEmpty());
    }

    @Test
    void statusHelperHandlesBoundaries() {
        assertEquals(ParamStatus.NORMAL, MedicalDataExtractor.status(12.0, 12.0, 15.5));
        assertEquals(ParamStatus.HIGH, MedicalDataExtractor.status(15.6, 12.0, 15.5));
    }
}
