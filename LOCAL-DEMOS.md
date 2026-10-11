# Local portfolio and project demos

Open the portfolio at <http://127.0.0.1:4173/>. Its project pages open the actual Docker applications on ports 9011–9035. Every application uses isolated sample data. Public browser editions are also available for all remaining entries; a secondary link opens the original local app. The portfolio catalog distinguishes reference services, source walkthroughs, incomplete transfers and full application demos.

On this computer, run `C:\LW\PROJECTS\PERSONAL\.portfolio-alignment\START-DEMOS.ps1` in PowerShell to start the existing demo stack. Run `STOP-DEMOS.ps1` to stop it. Stopping keeps the demo database volumes. Docker Desktop must be running and signed in to the account with access to the private images.

Clean source checkouts are in `C:\LW\PROJECTS\PERSONAL\.portfolio-alignment\checkouts`. The 21 named folders directly under `PERSONAL` contain the synchronized project source and a `PORTFOLIO-REPOSITORY.md` link to their clean private Git checkout. Original private databases, configurations and Kobo backups remain local and are excluded from published source and Docker builds.

The new clinic and focus-tool repositories are clean imports. Their previous local Git histories are retained in `.portfolio-alignment/private-history`; the clinic's previous tracked database was not pushed. The two Kobo parts are retained under `fieldops-form-platform/private-archive`, and their custom source is combined in the clean FieldOps checkout.

Private Docker repository: `lakshaywalia666/portfolio-demos`. Each application or component has a purpose-named tag; the image inventory is in `demo-image-plan.json`. The local Compose file and generated runtime credentials remain outside the public website and Git repositories.

Verified scope and limits:

- 25 HTTP endpoint checks and 11 real application flows passed. ResilienceOps passed 58 tests; TITAN passed 103 tests.
- CalmSpace and AimForge include the actual browser applications in the static website. AimForge now has a keyboard control mode and Fire button; target shooting passed in the embedded browser without mouse capture.
- FieldOps runs the recovered registry and form-management application with fictional records. Its external form-filling engine is not configured.
- HomeLab and GitOps show live Docker reference workloads. AstraCloud, Ubuntu Bootstrap, Secure Server Bootstrap and DevOps Toolkit expose supplied source walkthroughs.
- JMD has a working landing page; its private office database setup was not supplied. Research Workbench contains no runnable implementation.
- EduCenter's Next.js dependency was updated to 16.4.0. Five high-severity development-tool dependency advisories remain; they are not claimed to be resolved.
- The static preview does not execute the PHP contact form. The hosted portfolio contact endpoint uses PHP/MariaDB. Database storage was verified with notifications suppressed; email delivery has not been checked.

The portfolio has been deployed only to lakshaywalia.com, including its static demos and PHP contact endpoint. The Docker backend applications remain local; their public catalog entries open interactive browser editions with fictional data. No other Hostinger websites were changed.
