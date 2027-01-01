# Wave B · Personal trial

## Trial route

On a private HTTPS deployment open [the guided trial](../index.html?trial=1) or choose **Start guided trial** from the signed-out landing page. GitHub displays source files. The route uses an empty client and sample data, skips session restoration and never initializes Supabase. Refresh resets the entire trial.

The reference journey has two applications at Nila Robotics and one draft at Cedar Labs. The AI and QA roles use separate resume versions. The student controls each simulated delivery and can inspect the record between steps.

| Email | Student action | Expected result |
| --- | --- | --- |
| Application received | Check the AI internship | The receipt does not increase the positive count |
| Assessment invitation | Check the calendar | One positive response, one deadline at 17:00 IST |
| Reschedule | Confirm the AI role and the new deadline | The appointment moves to the following day at 15:00 IST |
| Interview | Confirm the invitation | The interview replaces the assessment, with one pending deadline |
| Rejection with no role | Choose QA Intern | The AI interview remains intact |
| Offer | Confirm the AI role | One offer, one rejection, one employer and no outstanding deadlines |

Use **Restart trial** to repeat. Decisions elsewhere in the product may change the expected totals.

## Verification

- The [automated journey cases](../tests/beta.cases.js) exercise the production state and event handlers with fictional messages, 100 applications across 50 employers and 100 duplicate receipts. Other suites cover sessions, storage, deadlines, import and cursor recovery. These checks do not contact providers.
- On the staging origin, [browser checks](../tests/browser.html) open the isolated trial route at 1280 and 375 pixels. The checks exercise actual buttons and form submissions. The final browser check builds a fictional PDF in memory, reads it with the same PDF.js worker as the import screen and checks that invalid content is rejected. The results appear on screen and remain in memory. Verify keyboard navigation, focus visibility, screen reader labels, both themes and reduced motion manually. Omit the test page from the public release.
- Before enabling real accounts, follow [authentication setup](authentication.md), [storage policies](storage.md) and [Gmail configuration](gmail.md). Use a dedicated test project and synthetic accounts. Keep provider secrets and test emails outside the repository.
- Check [database isolation](../supabase/tests/workspace_isolation.sql) after applying all migrations. Verify cross-user denial for PDF access with two disposable accounts. Test a real synthetic PDF, inspect suggested fields before saving, verify the original version and disconnect Gmail in a second tab.
- Record observed delivery time, missed events, false matches, duplicate changes, review volume and delays against an independent manual count. Do not store message content or contact information in reports.

## Beta release decision

The sample journey is available for evaluation. Live provider configuration, independent browser verification, security review and the owner's personal trial remain open. Keep invitations on hold until the owner confirms those steps. Background mail checks still require a visible, opted-in tab.
