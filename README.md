# Job Application Tracker

Track job applications from the first saved listing to an offer. A responsive dashboard combines an interview calendar, follow-up reminders and analytics in one local Spring Boot application. Each account starts with an empty workspace.

[Explore the public preview](https://pushpanjaligiri.github.io/Job-Application-Tracker/) ? [Run the full application locally](#run-locally-on-windows)

## GitHub Pages

The public site is a static feature guide. Sign-in, application records, calendar editing, notifications and analytics require the local Spring Boot server and MySQL. The preview has no credential fields or API connection.

[GitHub Actions](.github/workflows/pages.yml) publishes the two files in `pages/`, the shared stylesheet and the folder illustration when those files change on `main`. All asset links are relative to the project site. After installing the browser test dependency below, run `node tests/pages.cjs` for an isolated preview check or `node tests/pages.cjs --live` for the deployed site.

## Features

- **Applications** — Save company, role, salary, location, posting link, dates and notes. Search by company, role or location and filter by status.
- **Schedule** — Browse interviews by month and edit dates from the calendar. Each application supports one scheduled interview, a follow-up date and a deadline.
- **Notifications** — See status changes, check the unread count, mark items as read or dismiss them. Dismissed reminders stay hidden when the scheduler runs again.
- **Analytics** — Review status distribution, applications by date, and interview and offer conversion rates. Charts use the signed-in user's MySQL records.
- **Accounts** — Register and sign in with session authentication. Spring Security protects writes with CSRF tokens. The backend checks ownership for application and notification operations.

The responsive interface uses a dark purple sidebar, pastel cards and a warm ivory background.

**Gmail integration · Coming Soon** — The current release has no mailbox connection, email sync or Google credential requirement. See the [roadmap](ROADMAP.md) for future work.

## Technology stack

| Layer | Technology |
| --- | --- |
| Interface | HTML, CSS, vanilla JavaScript, bundled Chart.js 4.4.9 |
| Server | Java 25, Spring Boot 4, Spring MVC, Spring Security, BCrypt |
| Persistence | Spring Data JPA, Hibernate, MySQL 8 |
| Build and tests | Maven, JUnit, H2, Node.js, Playwright Core and Chrome |

## Architecture

Spring Boot packages the frontend and REST API into one executable JAR. Both use the same local origin. No separate frontend server is required.

```mermaid
flowchart LR
    UI[Browser and Chart.js] -->|Session and JSON| API[Spring MVC and Security]
    API --> Services[Applications and notifications]
    Timer[Scheduled checks] --> Services
    Services --> JPA[Spring Data JPA]
    API --> JPA
    JPA --> DB[(MySQL)]
```

The scheduler checks dates each minute and when an application is saved. Interviews trigger within 24 hours, deadlines from the preceding calendar day, and follow-ups on the due date. Times use the server's local clock. Status changes appear immediately.

Conversion rates divide distinct applications reaching each milestone by all applications outside the Saved status. Scheduled interviews count toward interview conversion. Records created before milestone tracking rely on available status and schedule data.

## Database structure

The MySQL schema is `job_tracker_db`. Hibernate creates or updates the local tables at startup. The server verifies the schema and foreign keys. The [verification SQL](database/verify-mysql80.sql) inspects structure without exporting records.

| Table | Purpose | Relationships |
| --- | --- | --- |
| `users` | Account name, unique email and BCrypt password hash | Primary key `id` |
| `job_applications` | Job details, status, dates, notes and conversion milestones | `owner_id` → users |
| `interviews` | Scheduled interview time | `application_id` → job_applications |
| `notifications` | Message, creation time, read state, dismissal and unique reminder key | `owner_id` → users, optional `application_id` → job_applications |

## Run locally on Windows

Install JDK 25, Maven, Git and MySQL 8. Start MySQL on port 3306 with TLS enabled. Make Java and Maven available on PATH.

1. Clone the repository and enter the project folder.

   ```powershell
   git clone https://github.com/PushpanjaliGiri/Job-Application-Tracker.git
   Set-Location Job-Application-Tracker
   ```

2. In MySQL Workbench or the MySQL client, create the empty database.

   ```sql
   CREATE DATABASE IF NOT EXISTS job_tracker_db CHARACTER SET utf8mb4;
   ```

   Use a local MySQL account scoped to this schema with data access and permission to create and update tables, indexes and foreign keys.

3. From the repository root, start the application.

   ```powershell
   powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\start.ps1
   ```

   The launcher builds the JAR on first use. Enter the MySQL credentials in the Windows prompt. For unattended local use, the launcher also accepts process environment variables `JOB_TRACKER_DB_USER` and `JOB_TRACKER_DB_PASSWORD`. Keep their values outside source control.

4. Open [localhost:8092](http://localhost:8092/) and register an application account. Check [API health](http://localhost:8092/api/health) for `UP` and `job_tracker_db`.

The server binds to loopback. Run the same script with `-Restart` to restart it. After source changes, stop the running JAR before using `-Build` on Windows.

## Testing

Run from the repository root with the packaged server stopped for the Maven build.

```powershell
mvn -f backend/pom.xml verify
node tests/frontend.cjs
```

The backend tests use isolated H2 storage. Browser checks require Node.js, installed Chrome and the running MySQL-backed app. Use a disposable local database for live tests. The live suite creates two QA accounts and removes its test application on success. The accounts remain.

```powershell
npm.cmd install --prefix backend/target/browser playwright-core --ignore-scripts
node tests/public.cjs
node tests/live.cjs
```

For a persistence check, run `node tests/live.cjs --restart` and restart the server with `start.ps1 -Restart` when prompted. See the [Phase 8 test report](docs/phase-8-testing.md) for results.

## Project layout

| Path | Contents |
| --- | --- |
| [backend](backend/) | Maven build, Spring Boot code, configuration and integration tests |
| [frontend](frontend/) | HTML, styles, JavaScript and local assets |
| [database](database/) | Schema verification queries |
| [tests](tests/) | Frontend and browser test scripts |
| [start.ps1](start.ps1) | Local build and startup entry point |
