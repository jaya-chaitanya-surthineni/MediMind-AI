# MediMind AI - REST API

Base URL: `http://localhost:8080/api` (the frontend proxies `/api`). All endpoints except `/auth/*` need `Authorization: Bearer <jwt>`.
Errors: `{ "status": 400, "message": "...", "errors": { "field": "..." }, "timestamp": "..." }`. Other patients' resources always return **404**.

| Method & path | Purpose |
|---|---|
| `POST /auth/register` | `{email, password, fullName, consent:true, aiConsent}` -> `{token, user}` (201) |
| `POST /auth/login` | `{email, password}` -> `{token, user}` |
| `GET /account` | current user |
| `PUT /account` | `{fullName}` |
| `PUT /account/password` | `{currentPassword, newPassword}` (204) |
| `PUT /account/privacy` | `{aiProcessingConsent}` - controls whether text may be sent to OpenAI |
| `GET /account/audit` | last 50 audit entries (no document content) |
| `DELETE /account` | `{password}` - erases account, files, data (204) |
| `GET / PUT /profile` | demographics, history, medications, allergies, emergency contact |
| `GET /documents?type=&from=&to=` | list (filters optional, ISO dates) |
| `POST /documents` | multipart: `file` (pdf/jpg/jpeg/png <= 10 MB), `title?`, `docType?`, `reportDate?`, `consent=true` |
| `GET /documents/{id}` / `DELETE /documents/{id}` | metadata / delete incl. file and values |
| `GET /documents/{id}/analysis` | document, summary, parameters (value, unit, range, status, page), page texts |
| `POST /documents/{id}/summary` | regenerate summary |
| `GET /documents/{id}/file` | download original file (authenticated, `nosniff`) |
| `GET /dashboard` | counts, recent docs, attention list, overview, summaries, trend preview |
| `GET /trends/parameters` | parameters that have values |
| `GET /trends?name=&from=&to=` | series with points, ranges, delta since previous |
| `GET /chat/sessions` | conversations |
| `GET /chat/sessions/{id}/messages` / `DELETE /chat/sessions/{id}` | messages / delete |
| `POST /chat/messages` | `{sessionId?, message}` -> `{sessionId, userMessage, assistantMessage{content, sources[], simulated}}` |
| `GET /admin/stats` | ADMIN only; aggregate counts, never patient data |

`status` of a value is `LOW | NORMAL | HIGH | UNKNOWN` and is computed **only** from the reference range printed in that report; `UNKNOWN` means the report gave no range.
Summaries/chat messages carry `simulated: true` when no AI model produced them (no API key, user opted out, or the AI call failed validation).
