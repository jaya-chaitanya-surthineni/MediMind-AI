
package com.medimind.ai;

import com.medimind.ai.AiModels.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/** Uses Gemini when consent and API configuration are available. */
@Service
@Slf4j
public class AiService {

    private final GeminiClient gemini;
    private final SimulatedAiClient simulated = new SimulatedAiClient();

    public AiService(GeminiClient gemini) {
        this.gemini = gemini;
    }

    public SummaryResult summarize(boolean userConsentsToAi, SummaryInput in) {
        String reason = unavailableReason(userConsentsToAi);

        if (reason == null) {
            try {
                return gemini.summarize(in);
            } catch (Exception e) {
                log.warn("Gemini summarize failed: {} - {}",
                        e.getClass().getSimpleName(), e.getMessage());
                reason = "The Gemini AI service was unavailable or returned an invalid response.";
            }
        }

        return simulated.summarize(in, reason);
    }

    public ChatResult chat(boolean userConsentsToAi, ChatInput in) {
        String reason = unavailableReason(userConsentsToAi);

        if (reason == null && !in.excerpts().isEmpty()) {
            try {
                return gemini.chat(in);
            } catch (Exception e) {
                log.warn("Gemini chat failed: {} - {}",
                        e.getClass().getSimpleName(), e.getMessage());
                reason = "The Gemini AI service was unavailable or returned an invalid response.";
            }
        }

        return simulated.chat(in,
                reason == null ? "No matching records" : reason);
    }

    private String unavailableReason(boolean consent) {
        if (!consent) {
            return "AI processing is turned off in your privacy settings.";
        }

        if (!gemini.isConfigured()) {
            return "No Gemini API key is configured on the server (demo mode).";
        }

        return null;
    }
}
