# Job Application Tracker

| Phase | Scope |
| --- | --- |
| 1 | Project initialization (complete) |
| 2 | Responsive HTML, CSS and vanilla JavaScript frontend (complete) |
| 3 | Spring Boot backend and REST API (complete) |
| 4 | MySQL integration and migrations |
| 5 | Authentication and application management |
| 6 | Gmail integration (Coming Soon, deferred) |
| 7 | Notifications, interviews, reminders and Chart.js analytics |
| 8 | End-to-end testing |
| 9 | GitHub upload and frontend deployment |

See [README](README.md) for the project layout. Keep Java features under `backend/src/main/java/com/jobtracker/` and synthetic test fixtures under `backend/src/test/resources/fixtures/`.

The following sections describe design goals, including planned features. See the README for shipped functionality.

## Phase 2 design brief

Use a dark sidebar, pastel dashboard cards, elegant typography, rounded corners, subtle shadows and smooth animations. Check desktop and mobile layouts, contrast, focus indicators and keyboard navigation.

| Color | Hex |
| --- | --- |
| Midnight Purple | #28243D |
| Deep Plum | #483D5B |
| Dusty Lavender | #C5B4E3 |
| Pastel Rose | #EBC4CB |
| Sage Green | #C4D8CB |
| Warm Ivory | #F8F5F0 |

## Design targets and future enhancements

### Accounts and application tracking

- Implement registration, login and logout with BCrypt password hashes, Spring Security sessions and CSRF protection. Derive ownership from the authenticated account on every request.
- Add application creation, detail view, editing and confirmed deletion. Track company, role, salary, location, link, application date, status and private notes.
- Support Saved, Applied, Shortlisted, Assessment, Interview, Offered, Rejected and Withdrawn. Record status changes with timestamps.
- Search by company and role. Filter by status and date. Keep the same company and role available for repeat applications.

**Ready when** two accounts can manage their own records and neither can read or change the other's data, even by supplying a different record ID.

### Dashboard, interviews and follow-ups

- Calculate application totals, status distribution and applications over time from the signed-in user's records. Include upcoming interviews and due follow-ups.
- Schedule, reschedule and cancel interviews. Save timestamps in UTC and display them in the user's time zone. Preserve date-only deadlines without inventing times.
- Add in-app reminders with due, overdue, snooze and complete actions. Provide a notification panel with unread counts and mark-as-read controls.

**Ready when** dashboard totals match stored records, edits update upcoming events and due reminders appear once.

### Optional Gmail connection

- Create a Google Cloud project, enable the official Gmail API and configure the OAuth consent screen, test users and exact callback URI. Review Google's restricted-scope requirements before public release.
- Add **Connect Gmail** and **Disconnect Gmail** in settings. Use Google's server-side OAuth 2.0 authorization code flow with state verification, PKCE and offline access. Bind the callback to the initiating user.
- Request only `https://www.googleapis.com/auth/gmail.readonly`. Explain that this permits mailbox-wide reading. Limit processing to job-related content. Never send, delete, label, mark read or otherwise modify Gmail messages.
- Keep Google client secrets and encryption keys outside the repository and database. Encrypt tokens at rest with authenticated encryption, unique nonces and versioned keys. Never return tokens to the browser or include them in logs.
- On disconnect, stop scheduling, prevent in-flight writes, request Google token revocation and clear local tokens and sync state. Keep user-created applications accessible.

**Ready when** consent, denial, expiry, reconnect and disconnect work with a test account. Manual tracking must remain available without Gmail.

### Synchronization and detection

- Use one sync service for **Sync Emails** and scheduled checks every five minutes while the backend runs. Skip disconnected accounts and prevent overlapping jobs per connection.
- Start with a bounded recent search. Use Gmail history IDs for incremental updates, follow pagination and recover from expired cursors with a bounded rescan. Advance the cursor only after successful processing. Back off on temporary failures.
- Inspect likely candidates in memory. Classify confirmations, interview invitations, assessments, shortlisting, offer letters, rejections and new opportunities. Extract company, role and important dates only when supported by the text.
- Store only necessary structured job details, event type, timestamps, review state and a deduplication key. Do not retain entire messages, raw headers, attachments or unrelated mail. Enforce uniqueness per connection and message at the database level.

**Ready when** synthetic examples cover all seven categories, unrelated mail is ignored and repeated manual or scheduled syncs create no duplicate notifications.

### User review and release checks

- Show suggested changes with the matched application, current status, proposed status and any extracted dates. Let the user confirm, correct or dismiss. Require explicit confirmation before updating an application or creating an interview.
- Keep new opportunities separate from submitted applications. Ask the user to choose a match when multiple records fit. Recheck ownership and current status before applying a suggestion.
- Test the complete workflow, including empty states, time zones, simultaneous syncs, stale suggestions, revoked consent and database failures. Check logs and database contents for sensitive data.
- Document local setup, configuration variables, database migrations, Google test-account setup and troubleshooting before considering release.

**Ready when** an approved suggestion updates the correct application exactly once, dismissed suggestions leave it unchanged and all core features work with Gmail disconnected.

## Proposed MySQL records

| Table | Purpose |
| --- | --- |
| users | Account identity, password hash and time zone |
| applications | Owner, job details, current status and personal notes |
| status_history | Application transitions and timestamps |
| interviews | Scheduled rounds linked to an application |
| reminders | Follow-up dates and completion state |
| gmail_connections | Owner, encrypted token material and sync cursor |
| notifications | Owner, minimal event details, deduplication key, optional application link and review state |

## Google integration references

- [Gmail API scopes](https://developers.google.com/workspace/gmail/api/auth/scopes)
- [OAuth 2.0 for web server applications](https://developers.google.com/identity/protocols/oauth2/web-server)
- [Gmail synchronization guide](https://developers.google.com/workspace/gmail/api/guides/sync)
