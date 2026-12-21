package com.medimind;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Map;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
abstract class IntegrationTestBase {
    @Autowired protected MockMvc mvc;
    @Autowired protected ObjectMapper mapper;

    protected String uniqueEmail() { return "user-" + UUID.randomUUID() + "@test.example"; }

    /** Registers a new patient and returns the JWT. */
    protected String register(String email) throws Exception {
        String body = mapper.writeValueAsString(Map.of("email", email, "password", "Passw0rd!x", "fullName", "Test User",
                "consent", true, "aiConsent", false));
        MvcResult r = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn();
        return mapper.readTree(r.getResponse().getContentAsString()).get("token").asText();
    }

    protected static String bearer(String token) { return "Bearer " + token; }

    /** Uploads the generated lab PDF and returns the created document JSON. */
    protected JsonNode uploadLabPdf(String token) throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", "lab.pdf", "application/pdf", labPdf());
        MvcResult r = mvc.perform(multipart("/api/documents").file(file).param("consent", "true").param("title", "Test CBC")
                .header("Authorization", bearer(token))).andExpect(status().isCreated()).andReturn();
        return mapper.readTree(r.getResponse().getContentAsString());
    }

    /** A tiny text-based PDF with two fictional lab lines (one below its reference range). */
    protected static byte[] labPdf() throws IOException {
        String[] lines = {"Fictional Test Laboratory", "Report Date: 2025-03-01",
                "Hemoglobin 11.2 g/dL 12.0 - 15.5", "Glucose, Fasting 90 mg/dL 70 - 99"};
        try (PDDocument doc = new PDDocument()) {
            PDPage page = new PDPage();
            doc.addPage(page);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 11);
                cs.setLeading(14f);
                cs.newLineAtOffset(50, 700);
                for (String l : lines) { cs.showText(l); cs.newLine(); }
                cs.endText();
            }
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            doc.save(out);
            return out.toByteArray();
        }
    }
}
