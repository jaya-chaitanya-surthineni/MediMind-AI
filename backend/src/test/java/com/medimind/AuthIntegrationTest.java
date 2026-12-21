package com.medimind;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.util.Map;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuthIntegrationTest extends IntegrationTestBase {

    private String json(Object o) throws Exception { return mapper.writeValueAsString(o); }

    @Test
    void registerReturnsTokenAndHashesPassword() throws Exception {
        String email = uniqueEmail();
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(json(Map.of(
                        "email", email, "password", "Passw0rd!x", "fullName", "Jo", "consent", true, "aiConsent", true))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.email").value(email))
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist());
    }

    @Test
    void registerRequiresConsent() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(json(Map.of(
                        "email", uniqueEmail(), "password", "Passw0rd!x", "fullName", "Jo", "consent", false, "aiConsent", false))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void weakPasswordIsRejected() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(json(Map.of(
                        "email", uniqueEmail(), "password", "short", "fullName", "Jo", "consent", true, "aiConsent", false))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.password").exists());
    }

    @Test
    void duplicateEmailConflicts() throws Exception {
        String email = uniqueEmail();
        register(email);
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(json(Map.of(
                        "email", email, "password", "Passw0rd!x", "fullName", "Jo", "consent", true, "aiConsent", false))))
                .andExpect(status().isConflict());
    }

    @Test
    void loginSucceedsAndFailsSafely() throws Exception {
        String email = uniqueEmail();
        register(email);
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", email, "password", "Passw0rd!x"))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.token").isNotEmpty());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", email, "password", "wrong-pass1"))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid email or password."));
    }

    @Test
    void protectedEndpointsRequireValidToken() throws Exception {
        mvc.perform(get("/api/documents")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/documents").header("Authorization", "Bearer not.a.token")).andExpect(status().isUnauthorized());
    }

    @Test
    void patientCannotUseAdminEndpoints() throws Exception {
        String token = register(uniqueEmail());
        mvc.perform(get("/api/admin/stats").header("Authorization", bearer(token))).andExpect(status().isForbidden());
    }

    @Test
    void accountDeletionRemovesAccess() throws Exception {
        String email = uniqueEmail();
        String token = register(email);
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/account")
                        .header("Authorization", bearer(token)).contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("password", "Passw0rd!x"))))
                .andExpect(status().isNoContent());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", email, "password", "Passw0rd!x"))))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/account").header("Authorization", bearer(token))).andExpect(status().isUnauthorized());
    }
}
