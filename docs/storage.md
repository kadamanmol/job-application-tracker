# Private resume storage

After migration 001 apply [migration 003](../supabase/migrations/003_resume_storage.sql) and then [migration 004](../supabase/migrations/004_exact_resume_removal.sql) in staging. The app uses one immutable PDF object per resume version. Keep the bucket private.

Use **Workspace setup → Manage resume storage** to remove an unused version. Drafts, submitted roles and role profiles protect references. Removal requires confirmation. The client records a deletion request in the revision-checked workspace, deletes the exact object and clears the pending request. If a network operation fails, retry in the same screen.

Verify account isolation with two synthetic students before beta. Test a stale revision during removal, a failed storage operation, retry after reloading and a double-click. A failed initial upload transaction may leave a file outside this removal list. Reconcile orphans separately after checking ownership and references. These controls do not scan files for malware or implement full account erasure.


Use [the rollback-only policy checks](../supabase/tests/resume_policies.sql) on a trusted disposable staging project with only the reviewed tracker policies installed. They evaluate the installed predicates as a synthetic student across six paths and three removal states. Test actual uploads, signed links and deletion through the Storage API separately.
