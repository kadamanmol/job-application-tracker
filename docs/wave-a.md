# Wave A · Integration candidate

The review branch combines five development branches based on feature/authentication. Review the combined branch once. The feature branches contain their own contributions, with shared script tags and cross-feature wiring finalized here.

| Group | Where to try it | Staging check |
| --- | --- | --- |
| [A1 · Accounts and storage](storage.md) | Workspace setup → Manage resume storage | Verify two-account isolation, private links, protected versions and failed deletion recovery |
| [A2 · Gmail](gmail.md) | Needs review → Connect Gmail | Test separate consent, incremental read-only access, retry, expired permissions and disconnect with a consenting test account |
| [A3 · Recruitment updates](events.md) | Needs review → Test message | Verify exact roles, ambiguous decisions and manual corrections against a manual log |
| [A4 · Resume import](resume-import.md) | Resumes → Import resume text or Read PDF for profile | Confirm editable suggestions, PDF worker loading, large files and safe failures |
| A5 · Reminders | Edit a role and set a deadline, then open Needs review | Verify IST rollover, acknowledgment, rescheduling, cleared events and reduced layouts |

## Personal trial

Use **Explore sample workspace** with fictional data. In Resumes, paste sample text, check the fields and save. Open the application desk, choose a role and set a deadline within an hour. Mark the reminder seen, move it to tomorrow, then clear it. Check the calendar after each change. A receipt remains separate from a shortlist and a seven-day wait remains separate from a rejection.

## Integration behavior

- Only the authenticated private workspace can connect Gmail. Sync stages up to ten message IDs, processes the returned messages in time order within the batch, persists relevant changes and then acknowledges the batch. An interrupted save leaves the cursor in place. Duplicate updates are ignored. Acknowledgment of an already processed batch is safe.
- Enable automatic checks explicitly for the current tab or sync on demand. Resume text review and recruitment message review remain user controlled. The app never sends job applications, mail or follow-ups.
- The reminder service reads open records at render time, every 30 seconds and on visibility changes. A date without a time expires at the end of its India day. Each deadline has a current alert state. An acknowledgment silences that state until the deadline or urgency changes. An edited date replaces the prior calendar item. Clearing the date or closing the application removes the alert.
- Mail classification uses deterministic patterns. It cannot verify sender identity or reliably interpret every invitation. Review unexpected updates. The mailbox grant is broad and unrelated message text may pass through the signed-in browser during filtering. Keep test accounts separate.

## Release checks

1. Follow [authentication setup](authentication.md) and [Gmail configuration](gmail.md) in private staging. Apply migrations 001, 002 and 003 in order. Use dedicated test accounts. Keep provider secrets out of the repository.
2. Check [tracker cases](../tests/tracker.test.mjs), [transport fixtures](../tests/gmail.test.mjs) and [database isolation](../supabase/tests/workspace_isolation.sql). The browser fixtures use a simulated document and SDK. Database policies and real provider behavior require independent checks.
3. Inspect the hosted screens in both themes. Exercise the active-tab polling option and verify no import before connection. Test a lost connection between save and acknowledgment. Confirm no data remains visible after sign-out.
4. Do not rely on closed-browser alerts. Server-side scheduled sync, third-party verification, security review and a production release remain outside this candidate.
