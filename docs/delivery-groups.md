# Applylog delivery groups

The first review build targets desktop browsers and off-campus applications in India. Students submit applications themselves. The personal trial comes first, followed by a private beta. Keep the trial free.

## Working in parallel

Use `ui/foundation` as the common parent for the design branches. Each feature owns its JS and CSS under `ui/`. The shell supplies the navigation, form dispatch, state and save function. Register a view through the shared page registry or use the named application hooks. Never copy the workspace into a feature store. Run a branch against the same sample data and review its changes separately. The combined candidate is `ui/review`. Use one integration route into `develop` after review. Do not merge the individual branches a second time. Leave `main` for a tested release.

| Group | Ownership | Required result |
| --- | --- | --- |
| 00 · Foundation | `ui/foundation` · index, shell, theme, shared helpers and test loader | One accessible workspace, light and dark themes, backward-compatible records, independent feature slots |
| 01 · Application Desk | `ui/desk` · desk | Select a row, inspect the compact folder, return to the record, track incomplete applications and move between table, board and calendar |
| 02 · Application Map | `ui/map` · map | Group submitted records by opportunity type, count unique companies, connect threads outside the moving dust halo and open any role, including beyond the first page |
| 03 · Message review | `ui/inbox` · inbox | Distinguish confirmations from positive replies, check uncertain matches, handle missing receipts, deadlines and seven-day waits |
| 04 · Resume library | `ui/resumes` · resumes | Compare immutable versions and trace each one to its roles, job description and outcomes |
| 05 · Analytics | `ui/analytics` · analytics | Compare periods, employers and versions using the same submission and milestone rules as the Desk |
| 06 · Student setup | `ui/profile` · profile | Verify personal and education fields, skills, links and location preferences, set targets and switch professional profiles |
| 07 · Integration | `ui/review` · cross-feature tests and release notes | Validate the combined experience on synthetic records before promotion |

## Review candidate

All six web feature branches are included as parents of the integration candidate. The candidate also binds the active profile to new manual applications and connects the notification bell to the deadline list. It includes the combined test suite. The shared foundation contains working fallbacks for the existing screens, so each feature can be inspected on its own.

| Review | Check before merging |
| --- | --- |
| Desk to map | Add two roles at one employer and one draft. Expect two submissions, one employer and no draft in the map. Edit the role from the map and check all three Desk views. |
| Profile to resume | Create two resume labels. Set the second as the preferred version. Existing records retain the first. A new manual submission defaults to the second. |
| Inbox to analytics | Link an ambiguous response once. Check the timeline and metrics. A receipt alone does not add a positive outcome. |
| Rendering | Inspect desktop and narrow widths in both themes. Verify keyboard focus, mobile detail dialogs, pause, reduced motion, thread clearance and all map pages. |

## Shared contract

- Read `state.jobs`, `state.resumes` and `state.queue`. Save a cloned workspace through `save` and retain the revision check. Keep transient selections out of persisted data. Render user content through the escaping helpers.
- The application ID identifies a submission. Employer names are trimmed and case-folded for distinct counts. Never use an employer alone to attach mail. The version ID identifies the exact resume, independent of its display label.
- Drafts include saved and unfinished forms. A visit to an external portal is not proof of submission. A receipt acknowledges submission. Shortlisting, assessment, interview and offer are positive milestones. A subsequent rejection does not erase a previous interview. Unknown submission dates stay outside dated cohorts. Use India time.
- New optional fields must tolerate older workspaces. A profile switch must preserve prior submissions. Never use simulated results as evidence that a live integration is connected.

## Remaining work by dependency

These are separate work packages with explicit handoffs. A design branch covers the web interface only. Complete the integration checks before calling a feature live.

### Wave A · Can proceed alongside the web design

- [ ] **A1 · Accounts and storage.** [Sign-in and session handling](authentication.md) are implemented in the web client. Provision private HTTPS staging and Supabase, review ownership policies, PDF validation, immutable paths, deletion, sign-out and concurrent writes. Prove two test accounts cannot read each other's data. Own the authentication boundary and migrations.
- [ ] **A2 · Gmail transport.** One optional account. Start Google consent review early. Capture the connection time, keep tokens server-side, fetch only new messages, retry failures, recover expired cursors with the same cutoff, deduplicate by owner and message ID and stop on revocation. Use synthetic messages until consent. Deliver normalized events to A3.
- [ ] **A3 · Event processing.** Test with fixtures while A2 proceeds. Filter irrelevant mail, extract company, role, job ID, stage, dates and confidence. Accept exact matches, route conflicts to review, support creation for new receipts, log corrections and protect against replays. Record manual phone and WhatsApp events. Deliver events to groups 01–05.
- [ ] **A4 · Resume ingestion.** Read consented PDFs in private storage, extract candidate fields and skills, let students verify them before applying profile changes. Preserve the original PDF and description. Test bad files and replacement attempts.
- [ ] **A5 · Deadline service.** Generate in-app reminders from confirmed events and manual deadlines, handle time zones, cancellations and reschedules. Keep seven-day waits distinct from rejections. Test duplicate delivery and late responses.

### Wave B · Personal test and private beta

- [ ] Combine A1–A5 with the reviewed interface. Check all themes, keyboard operation, reduced motion, small screens, empty and failure states and 100 submissions per day.
- [ ] With a consenting test account, verify receipt → review → assessment → reschedule → interview → outcome. Compare Gmail against a manual log for missed messages, false matches, duplicate updates and delay. Disconnect Gmail and verify manual entry still works.
- [ ] Confirm the exact JD and resume survive corrections, verify export privacy and deletion, and retest account isolation. Invite friends only after the personal trial passes.

### Wave C · Independent extensions after the core workflow

- [ ] **C1 · Discovery and queue** depends on 06. Use permitted job feeds and employer portals, scheduled searches, skills, location and experience filters. Let students exclude unpaid work, bonds and irrelevant listings. Support internships, PPO paths, graduate roles, apprenticeships, freelance, remote and international opportunities, challenges and hackathons. Exclude Telegram and WhatsApp groups. Queue roles and confirm each submission.
- [ ] **C2 · Resume intelligence** depends on A4. Explain skill gaps, suggest an existing version, offer editable ATS-friendly templates, tailored drafts, cover letters and answers. Preserve factual claims. Include formatting and writing feedback without claiming reliable AI authorship detection.
- [ ] **C3 · Outreach** depends on A2 and 04. Separate public professional contact discovery from applications. Prepare personalized drafts for recruiters, hiring managers and founders. Require approval for each send and follow-up. Track replies and outcomes separately.
- [ ] **C4 · Capture** depends on 01 and A3. Browser extension for user-approved form progress, abandonment, answers, resume selection, optional autofill and duplicate warnings. Add multiple mailboxes and permitted social integrations where provider access allows. No unattended job submissions.
- [ ] **C5 · Reporting and platforms** depends on 05 and A5. Response-time reporting, PDF and Excel exports, calendar sync, opt-in alerts, mobile and later trial/subscription management. Keep payment work outside the first release.
