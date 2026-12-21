package com.medimind.service;

import com.medimind.ai.AiModels.*;
import com.medimind.ai.SimulatedAiClient;
import com.medimind.config.AppProperties;
import com.medimind.entity.*;
import com.medimind.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneOffset;
import java.util.List;

/** Creates FICTIONAL demo accounts and reports on first start (app.seed-demo=true). No real patient data. */
@Component
@RequiredArgsConstructor
@Slf4j
public class DemoDataSeeder implements CommandLineRunner {
    public static final String DEMO_EMAIL = "demo@medimind.app";
    public static final String DEMO_PASSWORD = "Demo@12345";
    public static final String ADMIN_EMAIL = "admin@medimind.app";
    public static final String ADMIN_PASSWORD = "Admin@12345";

    private final AppProperties props;
    private final UserRepository users;
    private final PatientProfileRepository profiles;
    private final DocumentRepository docs;
    private final PasswordEncoder encoder;
    private final DocumentService documentService;
    private final SummaryService summaryService;
    private final HealthParameterRepository params;

    @Override
    public void run(String... args) throws Exception {
        if (!props.isSeedDemo() || users.existsByEmailIgnoreCase(DEMO_EMAIL)) return;
        log.info("Seeding fictional demo data (disable with SEED_DEMO=false)");

        User admin = newUser(ADMIN_EMAIL, ADMIN_PASSWORD, "Demo Administrator", Role.ADMIN);
        profiles.save(profileFor(admin));
        User demo = newUser(DEMO_EMAIL, DEMO_PASSWORD, "Alex Morgan (Demo)", Role.PATIENT);
        PatientProfile p = profileFor(demo);
        p.setDateOfBirth(LocalDate.of(1991, 4, 12));
        p.setSex("Female");
        p.setMedicalHistory("Fictional demo history: mild iron-deficiency anaemia (2024), seasonal allergies.");
        p.setMedications("Fictional demo entry: iron supplement once daily, vitamin D supplement.");
        p.setAllergies("Fictional demo entry: pollen, penicillin (rash).");
        p.setEmergencyContactName("Sam Morgan (fictional)");
        p.setEmergencyContactPhone("+1 555 0100");
        profiles.save(p);

        String[][] reports = {
                {"report-2025-01.txt", "Blood & Metabolic Panel - January 2025", "2025-01-15"},
                {"report-2025-06.txt", "Blood & Metabolic Panel - June 2025", "2025-06-18"},
                {"report-2025-12.txt", "Blood & Metabolic Panel - December 2025", "2025-12-02"}};
        SimulatedAiClient sim = new SimulatedAiClient();
        for (String[] r : reports) {
            String text = new String(new ClassPathResource("demo/" + r[0]).getInputStream().readAllBytes(), StandardCharsets.UTF_8);
            List<String> pages = List.of(text.split("---PAGE---"));
            MedicalDocument d = new MedicalDocument();
            d.setUser(demo); d.setTitle(r[1]); d.setDocType(DocumentType.LAB_REPORT);
            d.setOriginalFilename(r[0]); d.setContentType("text/plain"); d.setSizeBytes(text.length());
            d.setStatus(ProcessingStatus.PROCESSED); d.setReportDate(LocalDate.parse(r[2]));
            d.setUploadedAt(LocalDate.parse(r[2]).atTime(LocalTime.NOON).toInstant(ZoneOffset.UTC));
            d = docs.save(d);
            documentService.storeExtraction(d, pages, "DEMO_TEXT");
            List<ParamFact> facts = params.findByDocumentIdOrderByIdAsc(d.getId()).stream()
                    .map(h -> new ParamFact(h.getName(), h.getValueNumeric(), h.getUnit(), h.getRefLow(), h.getRefHigh(), h.getStatus(), h.getPageNumber()))
                    .toList();
            summaryService.save(demo, d, sim.summarize(new SummaryInput(d.getTitle(), "LAB_REPORT", text, facts),
                    "Built-in demo sample - no AI model was called."));
        }
    }

    private User newUser(String email, String pw, String name, Role role) {
        User u = new User();
        u.setEmail(email); u.setPasswordHash(encoder.encode(pw)); u.setFullName(name); u.setRole(role);
        u.setAiProcessingConsent(true);
        return users.save(u);
    }

    private PatientProfile profileFor(User u) {
        PatientProfile p = new PatientProfile();
        p.setUser(u);
        return p;
    }
}
