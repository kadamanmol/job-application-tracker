# Recruitment events

The integration shell loads `ui/events.js` as a classic script and removes the three earlier inline functions of the same names. It supplies the existing stage, normalization, India date, revision and metrics helpers. This group does not fetch mail.

Call `ingestRecruitment(next, raw, at)` for each message in chronological order. Use a cloned workspace, a mailbox-scoped stable ID, subject, text, from and ISO receivedAt. Use the current ISO processing timestamp for at. Save the workspace before advancing the cursor. Repeat delivery is safe for both pending and resolved IDs.

- **Ignored** skips unrelated messages and alerts without keeping their contents.
- **Already processed** covers pending and resolved IDs.
- **Needs review** keeps the first 1,800 characters of the subject and unquoted text together with the sender and extracted fields. The student can link, correct, dismiss or create a record. Use `processMessage(next, correctedMail, at, jobId)` for confirmed links.
- **Application updated** records the milestone or receipt, updates history and resolves the ID.

The processor recognizes labeled company and role or job ID lines, as well as exact known pairs like “AI Intern at Orbit”. It does not authenticate a sender. A sender display name or employer alone cannot trigger an update. Use only messages admitted by the trusted transport. Unknown and conflicting roles, drafts, stale messages and uncertain transitions require review.

Explicit deadline examples include “Due: 2026-07-06”, “Due: 6 July 2026 at 5 PM IST” and ISO timestamps with offsets. The date and optional time use India time. Conflicting or unclear dates, cancellations and reschedules require review. Check deadlines manually for unsupported phrasing. No automated email or application submission occurs.

The check fixture in `tests/events.cases.js` is a function body for the shared in-memory harness. It returns label and boolean pairs using synthetic data.
