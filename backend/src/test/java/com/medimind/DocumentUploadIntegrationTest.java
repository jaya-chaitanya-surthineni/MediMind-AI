package com.medimind;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class DocumentUploadIntegrationTest extends IntegrationTestBase {

    @Test
    void validPdfIsProcessedAndAbnormalValueFlagged() throws Exception {
        String token = register(uniqueEmail());
        JsonNode doc = uploadLabPdf(token);
        assertEquals("PROCESSED", doc.get("status").asText());
        assertEquals(2, doc.get("parameterCount").asInt());
        assertEquals(1, doc.get("abnormalCount").asInt());
        assertEquals("2025-03-01", doc.get("reportDate").asText());
        assertEquals(true, doc.get("hasSummary").asBoolean());

        mvc.perform(get("/api/documents/" + doc.get("id").asLong() + "/analysis").header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.parameters[?(@.name=='Hemoglobin')].status").value("LOW"))
                .andExpect(jsonPath("$.parameters[?(@.name=='Glucose, Fasting')].status").value("NORMAL"))
                .andExpect(jsonPath("$.summary.simulated").value(true))      // no API key in tests => labelled simulation
                .andExpect(jsonPath("$.summary.summary").value(containsString("SIMULATED")));
    }

    @Test
    void uploadRequiresConsent() throws Exception {
        String token = register(uniqueEmail());
        mvc.perform(multipart("/api/documents").file(new MockMultipartFile("file", "lab.pdf", "application/pdf", labPdf()))
                        .header("Authorization", bearer(token)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void unsupportedExtensionIsRejected() throws Exception {
        String token = register(uniqueEmail());
        mvc.perform(multipart("/api/documents").file(new MockMultipartFile("file", "run.exe", "application/octet-stream", new byte[]{1, 2, 3}))
                        .param("consent", "true").header("Authorization", bearer(token)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void fileContentMustMatchExtension() throws Exception {
        String token = register(uniqueEmail());
        mvc.perform(multipart("/api/documents").file(new MockMultipartFile("file", "fake.pdf", "application/pdf", "just text".getBytes()))
                        .param("consent", "true").header("Authorization", bearer(token)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("The file content does not match its extension."));
    }

    @Test
    void oversizedFileIsRejected() throws Exception {
        String token = register(uniqueEmail());
        byte[] big = new byte[11 * 1024 * 1024];
        big[0] = '%'; big[1] = 'P'; big[2] = 'D'; big[3] = 'F';
        mvc.perform(multipart("/api/documents").file(new MockMultipartFile("file", "big.pdf", "application/pdf", big))
                        .param("consent", "true").header("Authorization", bearer(token)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void deleteRemovesDocumentAndItsValues() throws Exception {
        String token = register(uniqueEmail());
        long id = uploadLabPdf(token).get("id").asLong();
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/documents/" + id)
                .header("Authorization", bearer(token))).andExpect(status().isNoContent());
        mvc.perform(get("/api/documents/" + id).header("Authorization", bearer(token))).andExpect(status().isNotFound());
        MvcResult opts = mvc.perform(get("/api/trends/parameters").header("Authorization", bearer(token))).andExpect(status().isOk()).andReturn();
        assertEquals("[]", opts.getResponse().getContentAsString());
    }

    @Test
    void trendsAndDashboardReflectUpload() throws Exception {
        String token = register(uniqueEmail());
        uploadLabPdf(token);
        mvc.perform(get("/api/trends").param("name", "hemoglobin").header("Authorization", bearer(token)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.points.length()").value(1))
                .andExpect(jsonPath("$.latestStatus").value("LOW"));
        mvc.perform(get("/api/dashboard").header("Authorization", bearer(token)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalDocuments").value(1))
                .andExpect(jsonPath("$.attention.length()").value(1));
    }
}
