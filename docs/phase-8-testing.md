# Phase 8 test report

Tested on 17 December 2026 at [localhost:8092](http://localhost:8092/) using local Chrome and the Spring Boot MySQL profile. All checks below passed.

| Feature | Result | Evidence |
|---|---|---|
| Registration | PASS | New account opened with empty applications and notifications. Duplicate registration returned 409 in backend tests. |
| Login and logout | PASS | Reauthentication worked. Logged-out application requests returned 401. |
| Add, edit and delete | PASS | Saved a role, changed it, then removed it and checked related notifications were gone. |
| Status changes | PASS | Applied to Offered generated one status update. |
| Search and filters | PASS | Checked role, company, location, case, no match and combined status filtering. |
| Interview scheduling | PASS | Saved date and time returned from API. Company appeared on the calendar. |
| Follow-up and deadline | PASS | Both due dates produced reminders. |
| Automatic notifications | PASS | Three date reminders appeared on save. Repeated scheduler scans were tested separately with H2. |
| Unread count, read and delete | PASS | Bell changed from 3 to 4 to 3 to 2. Dismissed reminder stayed deleted. |
| Dashboard | PASS | One submitted job with an interview and offer gave both rates of 100%. |
| Analytics | PASS | Verified Chart.js counts for statuses and application dates. |
| MySQL storage and persistence | PASS | Verified job_tracker_db, four tables and keys. Application ID, status and notification state survived JVM restart. |
| User isolation | PASS | Second account lists were empty. Cross-user updates and deletes returned 404. |
| Responsive design | PASS | Chrome at 320, 390, 768, 900 and 1280 CSS pixels. Nine pages checked for horizontal overflow and mobile menu tested. |
| Startup and API | PASS | start.ps1 built and restarted the app. Health, session, CSRF and application endpoints tested. |
| Gmail placeholder | PASS | Settings showed Coming Soon. No email integration tested or added. |

Five backend tests passed on isolated H2. Live browser tests used MySQL. The two QA accounts remain empty. No user records were used as test fixtures. Responsive checks used desktop Chrome viewport emulation.

See README.md for startup and test commands. No deployment or repository upload was performed.
