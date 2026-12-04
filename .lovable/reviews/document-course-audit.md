# Document and course consistency check

## Rules
- Opening a course must never change learning progress; only explicit controls do.
- Only a certificate matching the student's name, course and issuer can update their resume, and duplicates must be rejected.
- Students can read their latest saved resume and retained earlier versions privately.
- Course recommendations and outbound links require a recent direct-provider review confirming a free completion credential.

## Surfaces checked
- **Dashboard:** read and exercised manual Active / In progress / Inactive / Done controls; opening a course preserved its state after reload. Certificate upload appears after Done.
- **Resume upload:** read the upload handler, parser and identity checks; exercised a student upload and version readback.
- **Certificate upload:** read UI, content checker and persistence function; exercised rejection of another recipient, acceptance of a matching sample, certificate-to-PDF update and duplicate rejection. These are content checks, not issuer authenticity verification.
- **Resume preview/history:** read private browser downloads and PDF rendering; exercised latest, previous and next, plus desktop and phone layouts. Recovered the owner's retained original file as version 1 without altering version 2.
- **Matching and dashboard read:** read both fetch paths; both exclude unverified links. Existing started/completed records remain, with unavailable links disabled. Refresh replaces only unstarted recommendations.
- **Course catalog:** fetched all 102 provider pages; 99 fetched successfully. Checked direct destinations and free credential evidence. Twelve confirmed courses are eligible; 90 unavailable/unconfirmed listings remain stored but are excluded. Corrected two freeCodeCamp links to the current curriculum. No assurance is made about provider changes after review; reviews expire after 30 days.
- **Offer page:** read and corrected format and credential claims to match actual eligibility.
- **Admin:** read its overview and importer; it displays only course counts, not a separate recommendation/link flow.
- **Daily outreach:** read cron and selector; they use the current saved resume version, not course clicks or unreviewed certificates. Existing sent/queued records were not changed.
- **Database:** read the snapshot trigger and atomic persistence function; fixed the save statement and verified successful version creation. Direct browser writes cannot bypass document review; uploaded objects cannot be overwritten or deleted by browser users.
- **Google/sign-in/onboarding/root session listener:** read these paths, confirmed Google enabled, checked signed-in dashboard navigation and completed test onboarding. Improved Google error handling and session/cache refresh. The final Google account-picker/consent interaction still needs the owner to retry; no Google password was requested or used.

## Remaining limitations
- Content checks cannot establish that a certificate was genuinely issued; issuer verification is separate.
- Unreadable scanned PDFs require a clear certificate image. Word originals can be downloaded; generated PDF resumes render in-page.
- Previous versions that were not retained cannot be reconstructed; all future saves are archived.