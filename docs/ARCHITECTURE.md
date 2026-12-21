# Architecture

```
React (Vite, Tailwind, Recharts)  --/api-->  Spring Boot 3 (Controller -> Service -> Repository)  -->  MySQL
                                                |-- PDFBox / Tesseract (text + OCR)
                                                |-- MedicalDataExtractor (rule-based lab-line parser)
                                                `-- AiService --> OpenAiClient (validated JSON)  |  SimulatedAiClient (labelled)
```

## Document pipeline
1. `FileValidator`: size, extension and magic-byte check; stored as `<storage>/<userId>/<uuid>.<ext>` (names never user-controlled).
2. `TextExtractionService`: PDFBox per page; if no text layer, render pages and OCR with Tesseract. Images are OCR'd directly.
3. `MedicalDataExtractor`: finds `name value unit range` lines, records the page, and sets status **only** from the report's own range.
4. `SummaryService` -> `AiService`: OpenAI if the server has a key **and** the user allows it; otherwise (or on any failure/invalid output) a labelled simulated result.
5. Output validation (`OpenAiClient`): JSON schema fields, explanations only for parameters that are really LOW/HIGH, citations only to retrieved pages, rejection of medication-change advice.

## Chat
`RetrievalService` scores chunks of the user's own pages (plus a per-parameter history) by keyword overlap; only those excerpts (max 6) go to the model.
Replies always get a disclaimer; emergency keywords add an urgent-care notice.

## Security
BCrypt, stateless JWT (HS256, secret from env, >= 32 chars), role checks (`/admin/**`), ownership checks in every service (`findByIdAndUserId`),
safe JSON errors, audit log, consent flags, CORS allow-list. Known trade-offs: JWT is kept in `localStorage` (XSS risk; prefer an httpOnly cookie
for production), no login rate limiting, keyword retrieval instead of embeddings, OCR needs native Tesseract.
