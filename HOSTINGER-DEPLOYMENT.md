# Portfolio upload for Hostinger

This site uses HTML, CSS, browser JavaScript, and the existing PHP contact endpoint. It requires no Node server, dependency installation, or build command on your hosting account.

1. Back up the existing domain files in Hostinger before replacing them.
2. Open the domain's `public_html` folder in Hostinger File Manager.
3. Upload `hostinger-public-html.zip` and extract its contents directly into that folder. The archive puts `index.html`, `.htaccess`, `css/`, `js/`, and the other website files at its root. Avoid creating an extra nested `public_html` folder.
4. Keep your existing `private/contact-config.php` in the sibling `private` folder, outside `public_html`. The upload archive contains no private configuration or credentials.
5. If the contact backend is not configured yet, follow `public_html/hostinger-setup/CONTACT_FORM_SETUP.txt` and import `database/contact_submissions.sql` into your MySQL database. The config example is in the local `_lakshaywalia.com/private` folder.
6. Enable HTTPS for the domain. The included `.htaccess` redirects visitors to HTTPS and retains the site's existing security headers.
7. Visit the site, check the résumé download, and submit one test inquiry on the live Hostinger installation. Confirm the inquiry appears in MySQL and that its notification arrives.

The local static preview verifies the UI, links, and browser interactions. It does not execute PHP, send email, or validate the Hostinger database configuration.

The original website is saved locally in `.codex-backups/2026-10-10-premium/public_html`. Do not upload this backup or `.codex-work` to the public website.

Your current SIGN 3 role is shown as “DevOps Intern · SIGN 3 / Present.” No internship start date or unprovided responsibilities were added. The previous CCRAS internship uses Jun–Aug 2026, as recorded in your original downloadable résumé.

Hostinger's supported technologies reference: https://www.hostinger.com/support/which-programming-languages-and-frameworks-are-supported-at-hostinger/

## Application and SQL plan — prepared locally, not deployed

Hostinger Web and Cloud hosting provide MariaDB, compatible with MySQL drivers, MySQLi and PDO. Use a separate database and user for each application, and keep configuration outside `public_html`. The contact-submissions SQL schema is already included in the upload archive.

| Project | Business hosting fit | Remaining hosting work |
| --- | --- | --- |
| Portfolio, CalmSpace, AimForge | Static HTML/CSS/JS; contact endpoint uses PHP + MariaDB | Upload the reviewed archive; configure contact PHP and SQL separately |
| GTSC Gemstone Suite | PHP + MySQLi/MariaDB | Separate demo database, import its report table, configure environment/private PHP file |
| KhayalGali Publishing Studio | PHP + PDO/MariaDB | Separate publishing database, import demo schema, configure private database settings |
| LW ERP | Laravel + MySQL/MariaDB | Confirm PHP 8.4, extensions, Composer, writable storage, correct Laravel public root and cron/queue requirements |
| JMD Gold Office | PHP landing page | Office database schema was not supplied; only the landing page is verified |
| EduCenter, RetailOps, CloudMart, FieldOps | Their current backends require services beyond a MariaDB database | Keep Docker demos local; choose suitable service hosting later |
| QueueCare, ResilienceOps, TITAN | Python application services | Keep Docker demos local; MariaDB alone does not run these services |
| Infrastructure projects | Static source walkthroughs | Their Docker reference services demonstrate supplied workloads; no cloud cluster has been provisioned |

Business hosting now also offers Node.js web applications. That can be considered for a suitable Node frontend/API later; it does not provide the PostgreSQL, Redis or MongoDB services required by several existing backends. Hostinger documents those databases as VPS requirements. No production data needs to be imported for a public portfolio demo: use a fresh sample database.

The public portfolio currently contains two real static interactive demos, four source walkthroughs, and direct demo links for the other runnable applications. Project cards load no project screenshots or applications before a click. Backend demos use localhost links when opened locally, and will require separately hosted demo URLs for public access. No Docker stack or cloud workload is deployed to Hostinger by this update.

Sources checked 11 October 2026:

- [Supported databases and tools](https://www.hostinger.com/support/which-databases-and-data-tools-are-supported-at-hostinger/)
- [MariaDB on Web and Cloud hosting](https://www.hostinger.com/support/1583226-which-database-management-system-is-used-at-hostinger/)
- [Node.js web apps on Business and Cloud](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/)
