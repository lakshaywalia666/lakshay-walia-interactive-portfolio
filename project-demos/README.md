# Local project library

Open [the local library](http://127.0.0.1:18400/) on this Windows computer. The catalog covers the 29 folders beside the portfolio in C:\PROJECTS. Search by project name or filter by the type of demo. Each project opens on its own loopback address. The first visit starts the application and any database it needs.

## Start and stop

Run the following from the portfolio folder in PowerShell.

```powershell
.\project-demos\Start-Preview.ps1
```

Use Ctrl+C in that terminal or run the following from a second terminal. Sample records persist between sessions.

```powershell
.\project-demos\Stop-Preview.ps1
```

## Files on this machine

- `project-demos/sources/` contains local copies of the application code, web builds and selected infrastructure source. These copies are private to the workspace and excluded from Git.
- `project-demos/library/` contains the review interface and browser captures of the running demos. `projects.json` maps each entry to its copied project and launch route.
- `runtime/demo-workbench/` contains the installed PHP, Python packages, Go application binaries, database runtimes, logs and isolated sample databases. Keep this folder with the source copies when retaining the local setup.
- The launcher uses the installed Node and Python runtimes. CloudMart runs its local Redis binary in the existing Ubuntu WSL distribution. The launchers read code from the portfolio copies. The original folders can remain closed during review.

## What to try

| Project | Local review |
| --- | --- |
| QueueCare | Book a fictional token in the patient view. Open **Doctor screen** to call it. |
| CloudPOS and RetailOps | Browse the sample stock, add products and inspect the dashboards. |
| Gem Lab Solutions and GemLab | Browse Gem Lab Solutions’ sample collection. In GemLab, enter **DEMO-1001** to retrieve a local report. |
| EduCenter and LW ERP | Explore the student and course screens or the ERP dashboard. ERP opens with a demo viewer account. |
| Forge Commerce | Open the operations console or **Shop the storefront**. The store uses its own Go API and PostgreSQL database. The payment worker and broker are outside this local preview. |
| CloudMart | Open the original API explorer, submit an order and retrieve its processed state. It runs FastAPI, PostgreSQL, Redis and the original Python worker. |
| FieldOps | Search the original Django People Registry and open a fictional resident profile. External Kobo forms and upstream modules need the full Kobo installation. |
| KhayalGali and Gold Office | Read or edit a fictional journal entry. Gold Office includes its original landing and sign-in screens. Billing requires the missing office schema. |
| LW TV and Learning Studio | Use the TV project’s own keyboard-controlled browser preview or view the native TV captures. Learning Studio runs the original browser application and stores the study profile in the browser. |
| TITAN, ResilienceOps and VajraMesh | TITAN opens its built-in demo workspace. ResilienceOps and VajraMesh run their original local dashboards with separate databases. |
| AimForge and CalmSpace | Start a training session, focus timer or breathing exercise in the original browser apps. |
| Argo CD and HomeLab | Open each project’s running reference workload. Cluster monitoring requires its infrastructure. |
| AstraCloud, DevOps Automation, Secure Linux and Ubuntu K3s | Read each project’s supplied source walkthrough. |
| Research Workbench, LW Dual App and ManageMyRooms | The first two folders contain briefs. ManageMyRooms is empty. |

The review library is local. Publishing a demo later requires packaging its chosen browser assets or hosting its application runtime separately. The source-copy directory, local databases and runtime configuration belong outside a public web root.
