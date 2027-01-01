# Job Application Tracker

**Which resume did I send, who replied, and what needs my attention today?**

Job Application Tracker is a web app prototype for engineering students and early-career professionals in India applying off campus. It brings together the original job description, the exact resume submitted, recruitment updates and upcoming deadlines for each application.

> **Project status — interactive prototype.** [Applylog](index.html) is the working name. The sample workspace runs without a build step. Live Gmail sync, a production deployment and security review are pending. All employer activity in the demo is fictional.

### Wave B · Personal trial

[Trial guide and release checks](docs/wave-b.md) · [Browser test page source](tests/browser.html)

Choose **Start guided trial** on the signed-out screen. Follow two applications through six simulated emails, review ambiguous matches and compare their outcomes. The guided route uses temporary synthetic data and requires no Google account.

### Wave A review

[Open the integrated trial guide](docs/wave-a.md) for protected resume storage, optional Gmail sync, recruitment updates, reviewed profile import and IST reminders. This branch uses synthetic examples until a private deployment is configured. Gmail is read-only and requires separate consent. Automatic checking runs only in an opted-in visible tab.

### Account access

The [authentication story](docs/authentication.md) adds a Google sign-in screen, session restoration and a separate demo. The browser uses Supabase Auth with PKCE. A hosted test requires configuration. [Database isolation checks](supabase/tests/workspace_isolation.sql) and a live Google callback still need staging verification.

### Design review

[Delivery groups and merge order](docs/delivery-groups.md) describe the six independent UI branches, shared foundation, review candidate and remaining integration work. The initial UI candidate is `ui/review`. The subsequent authentication and Wave A changes are integrated in `wave-a/review`.

- **Applications** has a desktop folder with the snapshot, submitted resume and recent history. Narrow screens open a detail dialog. The table, board and calendar use the same records.
- **Application map** groups submitted roles by opportunity type. Select a type or scroll between types, select a role and open the underlying record. Use the arrows for additional types and roles. Legacy records with no clear type appear as Unspecified. Pause motion or use the system reduced-motion preference.
- **Needs review** collects uncertain test messages, missing receipts, waits and deadlines. Log a phone call or message manually. The bell includes the review queue and open deadlines through tomorrow.
- **Resumes** and **Analytics** compare versions and submission outcomes. **Profile** sets targets and a preferred resume for new manual submissions. Editing existing roles keeps their original selection.

### Try the first build

Serve [index.html](index.html) together with the [ui directory](ui/) and its relative paths from a private HTTPS origin. GitHub's file viewer displays source. Opening the repository does not deploy the app.

1. Choose **Explore sample workspace** and explore **Applications** in Table, Board and Calendar views. Open a role, change the stage and add a deadline.
2. In **Needs review**, choose one of the two sample roles for a message. Confirm the update and check **Analytics**.
3. Choose **Test message** and use the fictional employer `Spotify`, role `Machine Learning Intern` and body `Interview invitation`. An exact match advances the existing record. Omit the role to send the message to review instead.
4. Use **Resumes** to add a version label, then select it when creating or editing an application.
5. **Workspace setup → Start empty** clears the demo after confirmation. Changes in sample mode disappear on refresh. Use fictional data only.

The first build uses plain HTML, CSS and JavaScript. It includes an optional Supabase adapter. The React and TypeScript architecture, normalized schema and Gmail worker below describe the intended product.

## Index

1. [The problem](#the-problem)
2. [Example workflow](#example-workflow)
3. [MVP scope](#mvp-scope)
4. [Application lifecycle](#application-lifecycle)
5. [Gmail automation](#gmail-automation)
6. [Resume and job description history](#resume-and-job-description-history)
7. [Dashboard and metrics](#dashboard-and-metrics)
8. [Architecture](#architecture)
9. [Data model](#data-model)
10. [Getting started](#getting-started)
11. [Privacy and security](#privacy-and-security)
12. [Testing and acceptance criteria](#testing-and-acceptance-criteria)
13. [Delivery plan](#delivery-plan)
14. [Future releases](#future-releases)
15. [Contributing](#contributing)
16. [License](#license)
17. [Delivery groups and acceptance checks](docs/delivery-groups.md)
18. [Authentication and staging tests](docs/authentication.md)
19. [Wave A integration and personal trial](docs/wave-a.md)
20. [Wave B personal trial and staging checks](docs/wave-b.md)

## The problem

A student might find an AI internship on LinkedIn, follow a link to an employer's career portal, submit a tailored resume and receive an assessment invitation a week later. By then the listing may have expired. The recruiter may mention only the employer's name, and the student may have applied to three roles there.

The primary goal is **automatic application and response tracking**. Each record should answer four questions.

- Which role did I apply for, where did I find it and where did I submit it?
- Which version of my resume did I use, and what did the employer ask for?
- Did the employer acknowledge my application or move me to the next stage?
- Is there a deadline, an incomplete form or a message I need to review?

The first audience includes third-year and final-year engineering students, recent graduates, graduates returning after a career gap and professionals with up to two years of experience. All engineering branches and college tiers are in scope.

## Example workflow

A student applies to two roles at the fictional company Example Works. They attach a different resume to each record.

| Role | Discovery source | Submitted through | Resume | Latest update |
| --- | --- | --- | --- | --- |
| AI Intern | LinkedIn | Employer portal | AI v3 | Assessment due 11 June |
| Automation Engineer | Instahyre | Instahyre | Automation v4 | Rejected |

1. The student saves both listings and confirms each submission.
2. Gmail receives a receipt for the internship. The tracker adds it to the existing record.
3. A rejection arrives with no role or reference number. The tracker places it in **Needs Review**.
4. The student links the rejection to the automation role.
5. A later assessment invite names the internship. The tracker updates that record and adds the deadline to the calendar.

The dashboard now shows **two applications, one employer, one positive response and one rejection**. Opening the internship still retrieves AI v3 even after the student uploads v5.

## MVP scope

The following table describes the target MVP. The [setup notes](#getting-started) distinguish working prototype features from planned integrations.

| Area | First release |
| --- | --- |
| Account | Google sign-in and one optional Gmail connection per student |
| Application capture | Quick entry, incomplete forms, submission confirmation and new Gmail receipts |
| Records | Employer, role, dates, job ID, discovery source, submission platform, URL, original description and notes |
| Resume library | Private PDF uploads, immutable versions and a selectable version for each application |
| Recruitment updates | Classify incoming mail, match it to a role, flag uncertain cases and allow corrections |
| Views | Searchable table, Kanban board and in-app calendar using the same records |
| Analytics | Daily, weekly and monthly counts, employer totals, outcomes, response time and breakdowns |
| Productivity | Daily and weekly targets, in-app alerts, assessment and interview deadlines |
| Accessibility | Light and dark themes, keyboard navigation and text labels for status |

**Web capture has limits.** The web app can record an Apply click inside its own interface. It cannot reliably observe a form submitted on another website, recover external form fields or identify a file uploaded there. If no receipt arrives, the student can confirm submission manually. A saved URL lets them revisit the employer's form, subject to that portal's own session and draft rules.

The student controls every application submission. The MVP does not submit applications or send emails.

## Application lifecycle

Keep submission, acknowledgment, recruitment progress and response timing separate. An assessment can arrive even when a receipt never did.

| Question | Values or rule |
| --- | --- |
| Was the form submitted? | Saved, started, submitted or discarded |
| Was receipt confirmed? | Pending or acknowledged |
| How far did the candidate get? | Applied, under review, shortlisted, assessment, interview, offer, accepted, declined, rejected, withdrawn or closed |
| Is a response overdue? | Flag an open submission after seven full days without a meaningful update |
| Is action required? | Review an uncertain match, confirm a date, finish an application or meet a deadline |

Employers may skip or repeat stages. Record each transition with its event time, source and recording time. A receipt alone does not count as a positive response. Silence never implies rejection. A meaningful late reply clears the **No response** flag.

Manual edits add a correction to the timeline. Older messages must not silently undo newer decisions. Route conflicts to review.

## Gmail automation

**Current build:** the test-message form classifies manually entered examples. It does not request mailbox access, fetch mail, send messages or create applications automatically from receipts. The following describes the planned live integration.

### Connection and synchronization

1. Ask for Gmail consent separately from ordinary sign-in. Request read-only access for the connected mailbox.
2. Save the connection time and Gmail history cursor. Process only mail received from that point onward. Historical inbox import is excluded.
3. Run a scheduled cloud worker every five minutes as an initial target, including when the browser is closed. Check for newly added messages and skip sent mail, drafts, spam and trash.
4. Inspect headers first, then process relevant text in memory. Ignore quoted replies when possible, avoid remote content and do not download attachments.
5. Deduplicate by mailbox and Gmail message ID. Persist decisions and application events before advancing the cursor. Retrying a batch must leave totals unchanged.
6. Back off on temporary failures. If a cursor expires, recover only the missed interval within the consent window. If permission is revoked, stop synchronization and surface a reconnect action.

### Classification and matching

Classify the message and identify its application independently. Prefer an employer plus application reference, then a consistent linked thread, then a unique employer and role match. A shared hiring-platform domain alone is insufficient.

| Incoming message | Expected action |
| --- | --- |
| Receipt for a known application | Mark it acknowledged and preserve its original submission date |
| Clear receipt for a new employer and role | Create one record if no existing application is plausible. Leave missing details unknown |
| Shortlist, assessment, interview or offer | Update the uniquely matched application and record a positive milestone |
| Rejection for a specific role | Record the outcome and retain earlier milestones |
| Ambiguous role, conflicting event or unclear deadline | Ask the student to review before applying the uncertain change |
| Generic job alert or recruitment newsletter | Ignore it |

The review queue supports **link**, **create**, **correct** and **dismiss**. Include a link back to Gmail so the student can inspect the source. Start with deterministic rules. External AI processing is optional and disabled by default.

## Resume and job description history

- Each upload creates a new version with its own private storage key. Uploading a newer version cannot overwrite an older submission.
- Save a plain-text snapshot of the listing when the student supplies it. Retain its URL, employer reference and submission platform separately.
- Use **Unknown** when evidence is missing. Never assign the newest resume automatically.
- Record corrections to a submitted resume link or job description in the application history. Explicit file deletion should leave a clear indication that the document was removed.

## Dashboard and metrics

Use the student's time zone for date boundaries, defaulting to `Asia/Kolkata`. Store timestamps in UTC. The table, board, calendar and dashboard must agree on filters and counts.

| Metric | Definition |
| --- | --- |
| Applications | Distinct submitted records in the selected period. Exclude saved and incomplete forms |
| Companies | Distinct normalized employers among those submissions |
| In progress | Open submissions still awaiting an outcome. Show pending offers separately |
| Positive response rate | Submissions reaching shortlist, assessment, interview or offer divided by total submissions in the period |
| Rejection rate | Currently rejected submissions divided by total submissions in the period |
| Interview or offer conversion | Distinct submissions reaching each milestone divided by total submissions in the period |
| First response time | Average elapsed time from submission to first meaningful reply when both timestamps are known |
| No response | Open applications with a known submission time and seven full days without a meaningful reply |

Count each milestone once per application. A candidate can interview and later be rejected, so milestone percentages can overlap. Display a dash for a zero denominator. Keep records with unknown submission dates visible in a separate group until corrected.

Distinguish **replies received this week** from **outcomes to date for applications submitted this week**. Break down performance by role, resume version and job source. Show sample sizes alongside rates so a single callback cannot be mistaken for strong evidence about a resume.

[Back to index](#index)

## Architecture

The proposed design uses one TypeScript codebase, a managed database and a scheduled worker. Gmail processing should continue while the student is offline.

```mermaid
flowchart TD
  Student[Student] --> UI[React web app]
  UI --> Auth[Supabase Auth]
  UI --> API[User-scoped data access]
  Auth --> API
  API --> DB[(PostgreSQL)]
  API --> Files[Private resume storage]
  UI --> Consent[Gmail consent function]
  Consent --> Tokens[Protected token store]
  Cron[Scheduled job] --> Sync[Sync worker]
  Tokens --> Sync
  Sync <--> Gmail[Gmail API]
  Sync --> Match[Classify and match]
  Match -->|Clear| Event[Apply event]
  Match -->|Uncertain| Review[Needs Review]
  Review --> DB
  Event --> DB
  DB --> Views[Dashboard and calendar queries]
  Views --> UI
```

| Layer | Proposed tools | Responsibility |
| --- | --- | --- |
| Web | React, Vite, TypeScript, TanStack Query | Shared state for table, board, calendar and dashboard |
| Validation | React Hook Form, Zod | Validate edits and incoming structured data |
| Identity and persistence | Supabase Auth, PostgreSQL, private Supabase Storage | Isolate accounts, store applications and protect resumes |
| Background processing | Supabase Edge Functions and Cron | OAuth callbacks, mailbox synchronization, classification and retries |
| Hosting | Cloudflare Pages | Deliver the web client |
| Tests | Vitest, database policy tests, Playwright | Verify rules, ownership and complete user journeys |

## Data model

Every student-owned record carries an owner ID. Use ownership-aware foreign keys to prevent a student from attaching another user's documents or emails.

| Proposed table | What it stores | Key constraint |
| --- | --- | --- |
| `profiles` | Time zone, theme and goals | One profile per authenticated student |
| `gmail_connections` | Consent boundary, sync cursor, token reference and connection health | One active mailbox per student |
| `applications` | Employer, role, sources, JD snapshot, resume reference, submission and current stage | Revision check on concurrent edits |
| `resume_versions` | Resume family, version, upload time and object key | Unique version per family and owner |
| `mail_events` | Message identity, proposed event and review decision | Unique mailbox and provider message ID |
| `application_events` | Status changes, evidence and corrections | Apply each mail event at most once |
| `calendar_items` | Deadlines, interviews, time zones and cancellations | Rescheduling updates the linked item |
| `notifications` | Alerts and read state | One alert per owner, event and category |

Commit the application update and its history entry in one transaction. Use an idempotency key for creation, so double-clicking Submit cannot inflate the dashboard. Use the same rules for manual updates and Gmail events.

## Getting started

**Temporary mode** needs the HTML file and the ui directory. Choose **Explore sample workspace** to load synthetic data. Changes stay in memory. No package installation, external assets or account is required.

**Optional hosted prototype** uses [the initial migration](supabase/migrations/001_workspace.sql). The prototype stores one versioned JSON document per student and uses revision checks to prevent stale updates. The normalized tables listed above are a later migration target.

1. Use a dedicated test project and review the migration before applying it. It provisions a private bucket and per-owner row policies.
2. Configure the Google provider in Supabase Auth with the exact callback and allow your private HTTPS origin as a redirect. Only basic authentication is needed.
3. For a private test deployment, supply the project URL and publishable client key in the `authConfig` object inside the deployed copy of [ui/config.js](ui/config.js). Keep service-role keys, provider secrets and credentials out of the client and repository. The configured client loads Supabase JS from esm.sh.
4. Select **Continue with Google** on the opening screen. Sign out from **Workspace setup**. The cloud workspace starts empty. Temporary samples are never copied during sign-in. Signed-in students can attach a PDF of up to 5 MiB to a new version. PDF access uses short-lived signed links.
5. Test isolation across two synthetic accounts before using real data. Live OAuth, PDF access and database policies require independent integration testing. An interrupted upload can leave an unlinked PDF. Review storage before production use.

The following sections outline configuration for the later Gmail-enabled version.

### Planned cloud setup

1. Set up a private development project in Supabase. Configure authentication, database ownership policies and a private PDF bucket before using student data.
2. Configure a Google Cloud test project with the Gmail API, a consent screen, test users and exact OAuth redirect URIs. Keep mailbox authorization separate from sign-in.
3. Build the manual workflow with two synthetic accounts. Verify that each account can access only its own records and files.
4. Use a simulated mailbox to test event processing. Test a real new message only in a dedicated, authorized mailbox.
5. Configure the cloud worker and a preview deployment. Check current provider limits, Google testing restrictions and verification requirements before inviting testers.

### Proposed configuration

| Setting | Location | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Web client | Supabase endpoint |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Web client | Public client key subject to row-level security |
| `GOOGLE_CLIENT_ID` | Server | Gmail OAuth client identifier |
| `GOOGLE_CLIENT_SECRET` | Server secret store | Authorization code exchange |
| `GOOGLE_REDIRECT_URI` | Server | Exact authorized callback |
| `SUPABASE_SERVICE_ROLE_KEY` | Restricted worker secret store | Privileged background operations when required |

Only public configuration belongs in the browser bundle. Never prefix a secret with `VITE_`.

## Privacy and security

- Explain the breadth of [Gmail read-only access](https://developers.google.com/workspace/gmail/api/auth/scopes) before requesting consent. Keep manual tracking available when a user declines.
- Validate OAuth state, use PKCE and keep refresh tokens encrypted in a server-only store. Stop jobs and revoke credentials on disconnect.
- Minimize retention. Keep only the evidence needed for the timeline and review queue. Redact message text, tokens, resume contents and signed URLs from logs.
- Treat email and job listings as untrusted input. Never execute embedded instructions, follow tracking links or allow an AI classification to act directly on an account.
- Enforce database and storage policies separately. Use authenticated downloads or short-lived signed links. Account deletion must cover stored files and associated rows.
- Check [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy) and provider terms before any third-party AI processing. Obtain explicit consent before sharing eligible content.

## Testing and acceptance criteria

[The prototype test suite](tests/tracker.test.mjs) uses Node’s built-in test runner with a minimal in-memory document. It checks state transitions, synthetic message classification, metrics, escaping and generated markup. Browser interaction, accessibility, network access and database authorization still require integration tests.

Use fictional employers, synthetic resumes and test messages. The checklist describes acceptance criteria for the planned build.

- [ ] Two roles at one employer produce two applications and one company.
- [ ] A saved or abandoned application stays outside submitted counts.
- [ ] Uploading v5 leaves an earlier v3 submission intact even after the listing expires.
- [ ] A pre-connection message is excluded, including during cursor recovery.
- [ ] Replaying a receipt or retrying an interrupted sync causes no duplicate changes.
- [ ] An ambiguous rejection awaits review and can be resolved only once.
- [ ] A receipt alone does not prevent the seven-day flag. A late assessment clears it.
- [ ] Rescheduling an interview updates the calendar without creating a duplicate.
- [ ] Revoked Gmail permission stops synchronization while manual tracking remains usable.
- [ ] A second student cannot access the first student's records, files or mail events.
- [ ] The table, board and calendar agree after a correction in either theme.

Before beta, verify one complete live Gmail flow with consent. Measure missed responses, incorrect matches, review volume and sync delays against a manual log. Keep uncertain rules in review-only mode.

## Delivery plan

The initial plan assumes one full-time developer. These are targets for a private prototype.

| Days | Milestone |
| --- | --- |
| 1–3 | Test Gmail consent early, then deliver sign-in, ownership policies, quick entry and versioned resumes |
| 4–7 | Implement synchronization, classification, matching, review, Kanban and calendar |
| 8–10 | Add analytics, targets and themes. Run the first personal test |
| 11–12 | Test failures, account isolation and corrections. Fix missed or misassigned events |
| 13 | Decide whether reliability and Google access permit a small private beta |

The personal test targets free cloud allowances. Check current [Supabase pricing](https://supabase.com/pricing), [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/) and [Gmail synchronization requirements](https://developers.google.com/workspace/gmail/api/guides/sync) before scaling.

## Future releases

- **Capture and communication** — multiple Gmail accounts, browser extension support, Google Calendar sync, exports, email summaries and browser notifications.
- **Discovery and applications** — role profiles, saved searches, employer alerts, application queues and student-reviewed form assistance.
- **Resume tools** — resume-to-job matching, skill gaps, editable tailored resumes and cover letters.
- **Outreach** — professional contact discovery, personalized drafts and reply tracking. Require student confirmation before every send and follow-up.
- **Later platforms** — mobile support and optional subscriptions after product validation.

## Contributing

Start with a small change and a synthetic example demonstrating the expected behavior. For changes to matching or analytics, include the expected counts before and after the update. For database changes, include ownership tests for two independent accounts.

Keep credentials, real applications, student resumes and private recruitment messages out of commits, screenshots and issue reports.

## License

No license has been selected. Contact the project owner before reusing or redistributing the project.

[Back to index](#index)
