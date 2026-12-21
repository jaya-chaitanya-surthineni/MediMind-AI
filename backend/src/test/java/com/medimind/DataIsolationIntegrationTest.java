package com.medimind;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;

import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** A patient must never see, change or delete another patient's data. */
class DataIsolationIntegrationTest extends IntegrationTestBase {

    @Test
    void otherPatientsCannotAccessADocument() throws Exception {
        String a = register(uniqueEmail());
        String b = register(uniqueEmail());
        long id = uploadLabPdf(a).get("id").asLong();

        mvc.perform(get("/api/documents/" + id).header("Authorization", bearer(b))).andExpect(status().isNotFound());
        mvc.perform(get("/api/documents/" + id + "/analysis").header("Authorization", bearer(b))).andExpect(status().isNotFound());
        mvc.perform(get("/api/documents/" + id + "/file").header("Authorization", bearer(b))).andExpect(status().isNotFound());
        mvc.perform(post("/api/documents/" + id + "/summary").header("Authorization", bearer(b))).andExpect(status().isNotFound());
        mvc.perform(delete("/api/documents/" + id).header("Authorization", bearer(b))).andExpect(status().isNotFound());

        mvc.perform(get("/api/documents").header("Authorization", bearer(b))).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get("/api/trends/parameters").header("Authorization", bearer(b))).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get("/api/trends").param("name", "hemoglobin").header("Authorization", bearer(b))).andExpect(status().isNotFound());
        mvc.perform(get("/api/dashboard").header("Authorization", bearer(b))).andExpect(jsonPath("$.totalDocuments").value(0));

        // the owner is unaffected
        mvc.perform(get("/api/documents/" + id).header("Authorization", bearer(a))).andExpect(status().isOk());
        mvc.perform(get("/api/documents/" + id + "/file").header("Authorization", bearer(a))).andExpect(status().isOk());
    }

    @Test
    void chatNeverRetrievesAnotherPatientsRecordsOrSessions() throws Exception {
        String a = register(uniqueEmail());
        String b = register(uniqueEmail());
        uploadLabPdf(a);

        // B asks about a value that only exists in A's report
        MvcResult rb = mvc.perform(post("/api/chat/messages").header("Authorization", bearer(b)).contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("message", "What was my hemoglobin?"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.assistantMessage.sources.length()").value(0))
                .andExpect(jsonPath("$.assistantMessage.content").value(not(containsString("11.2")))).andReturn();
        assertFalse(rb.getResponse().getContentAsString().contains("Test CBC"));

        // A gets a grounded, cited answer
        MvcResult ra = mvc.perform(post("/api/chat/messages").header("Authorization", bearer(a)).contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("message", "What was my hemoglobin?"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.assistantMessage.simulated").value(true)).andReturn();
        JsonNode reply = mapper.readTree(ra.getResponse().getContentAsString());
        assertEquals(true, reply.at("/assistantMessage/sources").size() > 0);
        assertEquals(true, reply.at("/assistantMessage/content").asText().contains("not a diagnosis"));

        long sessionOfA = reply.get("sessionId").asLong();
        mvc.perform(get("/api/chat/sessions/" + sessionOfA + "/messages").header("Authorization", bearer(b))).andExpect(status().isNotFound());
        mvc.perform(delete("/api/chat/sessions/" + sessionOfA).header("Authorization", bearer(b))).andExpect(status().isNotFound());
        mvc.perform(post("/api/chat/messages").header("Authorization", bearer(b)).contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("sessionId", sessionOfA, "message", "hello there"))))
                .andExpect(status().isNotFound());
    }
}
