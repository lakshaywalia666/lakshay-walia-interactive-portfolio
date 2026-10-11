# Portfolio deployed on Hostinger

The portfolio is live at https://lakshaywalia.com/. Deployment is restricted to that domain's own directory. No other websites or account-wide settings were changed.

The website uses static HTML, CSS and browser JavaScript, with PHP 8.3 and MariaDB for contact inquiries. Its WebGL scenes, frosted glass surfaces, bounded opening sequence, section entrances and page-opening feedback run in the browser; no Node server is required for the portfolio.

The deployment report is `hostinger-deployment-verification.json`. Each deployment first creates a private `public_html-before.tar.gz` backup under the domain's `.codex-deployments` directory. The report records the exact backup path for rollback. The current public files are also packaged as `hostinger-public-html.zip`; extract them directly into this domain's public_html when doing a manual upload.

The actual contact configuration is outside public_html in the domain's private/contact-config.php, with mode 0600. Credentials are excluded from GitHub, Docker, the ZIP and public website files. The contact schema is ready. An isolated invocation of the actual endpoint stored and retrieved a synthetic inquiry, then removed only that test record. Email was suppressed for that invocation; notification delivery has not been verified.

The local static Docker preview intentionally returns HTTP 503 for PHP. The hosted contact endpoint runs on PHP and uses the configured database.

The SIGN 3 role is shown as DevOps Intern / Present, with no invented internship date or responsibilities. Every project has a paragraph describing its function, implementation and purpose. Cards contain no project screenshots and open demos only after a click.

## Other application hosting — future work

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
