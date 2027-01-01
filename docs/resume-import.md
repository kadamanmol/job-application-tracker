# Import resume details

In Resumes, choose **Read PDF for profile** beside a private uploaded version, then choose **Read PDF**. The browser reads selectable text from the authenticated storage download. The pinned PDF.js 5.4.624 module and worker come from jsDelivr. Resume bytes stay in the browser during extraction. If staging uses a Content Security Policy, allow jsDelivr in `script-src` and its PDF worker's `blob:` URL in `worker-src`.

Use **Import resume text** to paste text or load a fictional sample in the demo. Pasting also works for scanned or password-protected PDFs, or documents over 5 MiB or 10 pages. Extraction stops at 48,000 characters or a ten-second parsing deadline.

Correct the suggested details before saving. Blank fields keep current values. A skills field applies only to the role that was active when review opened. Existing versions and application links remain intact.

The parser recognizes common labels and patterns. Columns may change text order. Before release, test a real selectable-text PDF, a scanned PDF, and sign-out during extraction on private staging.
