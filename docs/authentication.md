# A1 · Google sign-in and private workspaces

As a student, I want to sign in once, return to my own applications and sign out on a shared browser without leaving my records on screen. I can explore sample data without linking Google or authorizing Gmail.

## Account model

| Field | Meaning |
| --- | --- |
| Supabase Auth user ID | Verified identity and permanent owner key. Email is a display value. |
| tracker_workspaces.owner | One private row per Auth user. Row-level policies in migration 001 enforce ownership. |
| data.profile and data.tracks | Optional personal details and job preferences within that row. Switching career profiles preserves ownership. |
| revision | Version for optimistic updates. A conflict requires a refresh. |
| tracker-resumes | Private bucket. Object names start with the owner UUID and use a unique version ID. |

The browser asks Supabase for a verified user before loading the row. The first visit creates a blank workspace. A concurrent insert triggers a fresh read. The app never copies demo data into a cloud workspace. Google sign-in is separate from future Gmail authorization.

## Hosting configuration

1. Prepare a dedicated Supabase test project. Review and apply migrations [001](../supabase/migrations/001_workspace.sql), [002](../supabase/migrations/002_gmail.sql), [003](../supabase/migrations/003_resume_storage.sql) and [004](../supabase/migrations/004_exact_resume_removal.sql) once in order. Keep the private bucket private. Run the [transactional checks](../supabase/tests/workspace_isolation.sql) only in disposable staging, using an administrator session that can assume the authenticated role. Verify rollback. Auth triggers and external hooks in a staging project may have side effects.
2. In the [Google provider settings](https://supabase.com/docs/guides/auth/social-login/auth-google), register the Supabase callback with the Google web client. The standard hosted callback is `https://<project-ref>.supabase.co/auth/v1/callback`. Keep the Google secret in Supabase. Use test identities during verification.
3. Host the static directory on a dedicated HTTPS origin. Set the Supabase Site URL and allow the exact application return path, including any trailing slash. The app redirects to its origin and pathname. Do not allow wildcards or log callback query strings.
4. Configure the hosted copy of [ui/config.js](../ui/config.js) with the project origin `https://<project-ref>.supabase.co` and the browser key beginning with `sb_publishable_`. The checked-in defaults select demo-only mode. Never put a secret, a service role key or a Google client secret in frontend files. The configured build imports the pinned SDK from esm.sh.
5. Choose **Continue with Google** in the same browser. The app consumes the PKCE code once, removes the callback parameters, verifies the identity and opens the workspace. Use **Workspace setup** to sign out of this browser. Signing out does not sign the student out of Google.

## Verification before beta

The [tracker test harness](../tests/tracker.test.mjs) also loads [synthetic auth checks](../tests/auth.cases.js). These exercise the browser logic with a fake SDK. The following live checks remain open.

- [ ] Sign in as A, save a fictional application and PDF, refresh and verify restoration. Confirm that the consent request has no Gmail permission.
- [ ] Test denied consent, an expired code and a second tab opening the same new account. Missing or invalid configuration must leave demo access available.
- [ ] Sign out in a second tab while the first has a detail dialog or pending upload. Check the first tab clears private state. Try browser Back. Verify that a normal token refresh preserves open forms.
- [ ] Sign in as B. Verify the workspace is empty and that B cannot read, change, list or sign A's PDF by object path. Confirm that edits in B leave A's row unchanged.
- [ ] Verify stale updates raise a conflict. Test a failed sign-out and retry it before leaving a shared browser. An unsuccessful remote sign-out can leave a persisted session. A signed link already issued remains usable until its 60-second expiry.
- [ ] Check a real hosted desktop and narrow viewport in both themes. Review identity-provider settings, SDK delivery, content security policy, upload validation, orphan cleanup and account deletion before accepting real student data.

## Review boundary

This story changes browser authentication and verification coverage. It uses the existing schema. No migration, provider account, outbound email or production deployment is created by merging the branch.
