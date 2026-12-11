# Portfolio deployed on Hostinger

The portfolio is live at https://lakshaywalia.com/. Deployment is restricted to that domain's own directory. No other websites or account-wide settings were changed.

The website uses static HTML, CSS and browser JavaScript, with PHP 8.3 and MariaDB for contact inquiries. The public pages are served directly from Hostinger.

The fixed-camera station animation release has a rollback copy in `.codex-deployments/station-animation-20261118T134849Z`. The 3D station materials and lighting update has a rollback copy in `.codex-deployments/station-finishes-20261118T133313Z`.

The full site from before the 3D DevOps redesign is backed up in the domain’s `.codex-deployments/devops-20261118T131801Z/public_html-before.tar.gz`. That directory also holds a SHA-256 checksum and the previous `public_html` directory under `original-public/`. The live page transition update was published from `.codex-deployments/devops-fade-20261118T132225Z`.

The earlier ocean welcome and gateway release has a rollback copy in `.codex-deployments/welcome-gateway-20261118T125943Z`. The ocean artwork is served at `/images/journey/ocean-horizon.webp`.

The animated design across the portfolio pages has a rollback copy in the domain’s `.codex-deployments/atmosphere-20261118T093049Z` directory. The homepage entrance animation has a rollback copy in `.codex-deployments/entrance-20261118T091929Z`.

The Projects and CalmSpace release has a rollback copy in the domain’s `.codex-deployments/calmspace-20261118T090950Z` directory. The browser demo is served from `/projects/calmspace/` using the static files from CalmSpace commit `25275b5`. The former `/demos/calmspace-focus-studio/` URL redirects there.

The sound and motion update has a rollback copy in the domain’s `.codex-deployments/ambient-20261118T045245Z` directory. The branding update is backed up under `.codex-deployments/branding-20261118T042351Z`. The release-demo update is backed up under `.codex-deployments/release-demo-20261118T035826Z`. The original journey release is backed up under `.codex-deployments/journey-20261118T034446Z`. The previous minimalist release is backed up under `.codex-deployments/minimal-20261118T032657Z`.

The November 18, 2026 studio redesign is backed up in the domain’s `.codex-deployments/studio-20261117T192134Z` directory. The previous public directory and `public_html-before.tar.gz` provide rollback copies. The `held/` directory contains the paused project pages, demos, previews, and related assets. Their former public URLs temporarily redirect to the homepage. Restore the needed assets and modify the redirect when the project collection returns.

The active release preserves the existing contact endpoint and private database configuration.

The actual contact configuration is outside public_html in the domain's private/contact-config.php, with mode 0600. Credentials are excluded from GitHub, Docker, the ZIP and public website files. The contact schema is ready. An isolated invocation of the actual endpoint stored and retrieved a synthetic inquiry, then removed only that test record. Email was suppressed for that invocation; notification delivery has not been verified.

The local static Docker preview returns HTTP 503 for active PHP endpoints. The hosted contact endpoint runs on PHP and uses the configured database.


## GlyphCheck CAPTCHA

The Platforms rack includes the [GlyphCheck demo](https://lakshaywalia.com/projects/run/glyphcheck/). Its standalone source is in `C:\PROJECTS\glyphcheck-captcha`. The local project library uses a copy under `project-demos/sources/glyphcheck-captcha/`. The PHP entry point and PNG renderer are deployed together under `public_html/projects/run/glyphcheck/`.

## Public project library

The [Projects rack](https://lakshaywalia.com/projects/) links to [26 running demos](https://lakshaywalia.com/projects/library/). Former screen-tour URLs lead to their running applications. Gold Office runs its original billing calculation. The three Linux labs run selected script stages in disposable browser guests. AstraCloud initializes an isolated Git repository from the project blueprint. The source folders for Research Workbench, LW Dual App and ManageMyRooms contain no runnable application.

The new public entry points reside under `public_html/projects/run/`. Their private runtimes are in `~/domains/lakshaywalia.com/.portfolio-runners-v1/`. The earlier live applications still use `~/domains/lakshaywalia.com/.portfolio-library-20261125/`. The SQL-backed demos use fictional records, with mutable workspaces scoped to the visiting browser. CloudMart uses a per-session SQLite queue and runs its order worker on the next API request.

Local build adapters and live checks are in `runtime/running-demos/`. The November 26 rack and catalog backup is in `~/domains/lakshaywalia.com/.codex-deployments/run-1126-launch25/backup/`. The previous rack release is in `~/domains/lakshaywalia.com/.codex-deployments/library-20261125-BTelXj/backup/`. Browser and Forge fixes from that release are in its `browser-fixes/` and `forge-fix/` directories.

## Full-screen Projects view

The full-viewport project rack and detail sheet are live. The preceding version is backed up in `.codex-deployments/fullscreen-rack-20261124-DwKPWT/before.tar.gz`.

## Interactive 3D project rack

The November 24 rack update adds a selectable Three.js chassis for each project. The rollback archive is `.codex-deployments/rack3d-20261124-RPgnsl/before.tar.gz`. The deployment manifest in that directory lists the new scene module and each replaced file.

## Project rack

On November 24, 2026, /projects/ gained expandable server drawers for CalmSpace and the interactive server-room portfolio. Each drawer has a shareable fragment link. The previous Projects page and service worker are backed up at `.codex-deployments/project-rack-20261124-oMw2CD/before.tar.gz` in the domain directory.

## Soft Light soundtrack

The menu sound toggle plays a single 36-second ambient loop with slow chord changes. Playback is opt-in. The rollback archive is in the domain directory at `.codex-deployments/soft-light-20261122-pYY5va/before.tar.gz`.

## Server-room audio

The optional sound mix uses stereo rack airflow, release relay cues and a sliding-door motor synchronized to the Projects transition. The prior release is backed up in the domain directory at `.codex-deployments/rack-audio-20261122-bMcuZD/before.tar.gz`.

## Server-room menu

The 3D journey uses a floating navigation button in the upper right. The rollback archive is in the domain directory at `.codex-deployments/journey-menu-20261122-sNrVNg/before.tar.gz`.

## Projects doorway

Scrolling beyond Recover or choosing Enter Projects starts the sliding-door animation and the transition to /projects/. Reduced-motion and WebGL fallback visitors can use the ordinary Projects link. The prior release is backed up in the domain directory at `.codex-deployments/projects-door-20261122-90PDuU/before.tar.gz`.

## Server-room turns and simulated traffic

The camera and room geometry share a rounded route with a right turn and a left turn. Ten simulated cable links carry request bursts and acknowledgements between rack ports. For the preceding straight-aisle release, the rollback archive is in the domain directory at `.codex-deployments/server-turns-20261122-SN28px/before.tar.gz`.

## Server-room journey

The November 22 server-room release replaces the ocean entrance and outdoor stages with a procedural signal network and a scroll-driven camera inside five equipment bays. The reduced-motion background is a still rendered from that scene. The prior site files and the release manifests are in the domain directory at `.codex-deployments/server-room-20261122-jk3kT2/`.

## Portfolio navigation and 3D journey

The November 22, 2026 release keeps the animated ocean entrance and five-stage 3D journey on the homepage. Automatic stage following is opt-in. The updated portfolio navigation is shared by Home, Projects, About, and Contact. The release backup is in the domain directory at `.codex-deployments/portfolio-ui-20261122-L3n2Gs/before.tar.gz`. The adjacent file manifests identify updated and newly added files.

## Owner dashboard and writing retirement

Apache returns HTTP 410 for `/admin/`, `/writing/`, and their former administration and publishing endpoints. The owner dashboard and publishing files were moved outside `public_html` with the release backup. Published and draft writing records, existing enquiry records, and private writing attachments remain in their existing storage.

## Archived project hosting reference

Hostinger Web and Cloud hosting provide MariaDB, compatible with MySQL drivers, MySQLi and PDO. Use a separate database and user for each application, and keep configuration outside `public_html`. The contact-submissions SQL schema is already included in the upload archive.

| Project | Business hosting fit | Remaining hosting work |
| --- | --- | --- |
| Portfolio, CalmSpace, AimForge | Static HTML/CSS/JS; contact endpoint uses PHP + MariaDB | Deployed on lakshaywalia.com; contact PHP and SQL configured |
| GTSC Gemstone Suite | PHP + MySQLi/MariaDB | Separate demo database, import its report table, configure environment/private PHP file |
| KhayalGali Publishing Studio | PHP + PDO/MariaDB | Separate publishing database, import demo schema, configure private database settings |
| LW ERP | Laravel + MySQL/MariaDB | Confirm PHP 8.4, extensions, Composer, writable storage, correct Laravel public root and cron/queue requirements |
| JMD Gold Office | PHP landing page | Office database schema was not supplied; only the landing page is verified |
| EduCenter, RetailOps, CloudMart, FieldOps | Their current backends require services beyond a MariaDB database | Keep Docker demos local; choose suitable service hosting later |
| QueueCare, ResilienceOps, TITAN | Python application services | Keep Docker demos local; MariaDB alone does not run these services |
| Infrastructure projects | Static source walkthroughs | Their Docker reference services demonstrate supplied workloads; no cloud cluster has been provisioned |

Business hosting now also offers Node.js web applications. That can be considered for a suitable Node frontend/API later; it does not provide the PostgreSQL, Redis or MongoDB services required by several existing backends. Hostinger documents those databases as VPS requirements. No production data needs to be imported for a public portfolio demo: use a fresh sample database.

Every project now has a public interactive entry. CalmSpace and AimForge use their original browser applications; 19 other entries use clearly labelled browser editions with local sample data. Research Workbench is a planning workspace, not a recovered implementation. Four original infrastructure source walkthroughs remain linked from their exercises. Original UI galleries now accompany the interactive demos: 22 reviewed captures across 16 projects. Screenshots load lazily on project cards; demo applications open only after a click. Source-only projects and the research planner retain accurate workflow context without invented screenshots.

The browser editions do not need SQL, Python, Docker or a Node server on Hostinger. Original backend applications remain in the local Docker stack. Moving those original backends online still needs suitable service hosting; this update does not change that requirement. No other Hostinger websites are changed.

Sources checked 11 October 2026:

- [Supported databases and tools](https://www.hostinger.com/support/which-databases-and-data-tools-are-supported-at-hostinger/)
- [MariaDB on Web and Cloud hosting](https://www.hostinger.com/support/1583226-which-database-management-system-is-used-at-hostinger/)
- [Node.js web apps on Business and Cloud](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/)

Project/software purchase and custom software enquiry routes use the existing contact form and database. The selected project is validated against the catalog and included in the stored message; no additional SQL schema or payment service is required.
