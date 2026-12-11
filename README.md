# Lakshay Walia Portfolio

The live site presents services, background, engineering approach, a web résumé, and contact. The Projects page features CalmSpace Focus Toolkit with a screenshot, a playable demo, and a link to the source repository.

A WebGL portfolio with glass surfaces, varied motion, an aligned LW monogram, explanations for 21 projects, and a clickable interactive entry for every project. Project cards link to original UI galleries and retain their interactive demos. The galleries contain 22 reviewed screenshots across 16 projects, captured from the actual local software with fictional sample records. Each screen has a feature caption; each gallery explains its client use case. A keyboard-accessible viewer supports enlargement, previous/next navigation, Escape and full-resolution images. Infrastructure source projects and the research planner have context pages without fabricated UI captures.

The public portfolio runs on Hostinger Business at lakshaywalia.com. CalmSpace and AimForge are the original browser applications. Nineteen additional browser editions demonstrate project workflows with fictional data stored on the visitor's device. Their scope is visible: they do not run the original server backends, deploy infrastructure, send messages, or collect payments. Research Workbench is explicitly a planning workspace because its original implementation was not supplied. The four infrastructure source walkthroughs remain accessible from their exercises.

The original application backends still run in the isolated local Docker stack. Local browser editions link to those original apps when opened on localhost. The public browser editions need no backend hosting or SQL database. Portfolio enquiries and approved testimonials use PHP/MariaDB. Keep the database configuration outside `public_html` and exclude it from Git, Docker and the ZIP.

AimForge supports captured-mouse controls and a keyboard mode with a Fire button. The latter works when embedded browsers cannot capture the mouse.

Visitors can enquire about buying a project or software, or request a custom build. Project cards, original UI galleries and browser editions link to the contact form with a known project selected. Three new enquiry types are validated by PHP. Project identity is checked against the public catalog and stored with the message. These are enquiries; prices, licensing, payment and delivery are discussed separately. Research Workbench links to a custom-build enquiry because no original implementation was supplied.

The services section also covers web/mobile apps, business software and integrations, AI and automation, and infrastructure setup for on-premises, AWS, Azure and GCP. Infrastructure enquiries use their own validated contact type.

The release illustration uses five separate glass panels for source, checks, signed artifacts, deployment and observability. Scrolling follows the written stages, and keyboard-accessible buttons allow manual previews. Focus-driven scrolling keeps the chosen preview selected until the visitor resumes scrolling. The scene retains live WebGL, both themes, pause/resume controls and reduced-motion styling. All release values are illustrative.

## Portfolio discovery and enquiries

Three flagship case studies (LW ERP, QueueCare and ResilienceOps) connect the problem, work represented, original UI, selectable architecture components, guided demo tasks and verified technical evidence. All 19 browser editions have three-step tours that advance after actual sample actions or an explicit view review. AimForge and CalmSpace include quick guides for the original applications.

The project collection supports text search combined with category filters. Ctrl+K / Cmd+K opens an accessible catalog and services search. The `/solutions/` wizard recommends related projects and services from three selections; it sends no enquiry automatically. `/brief/` provides a live text preview, downloadable brief and optional timeline / planning budget. The contact endpoint validates these fields and saves structured details atomically with the enquiry.

Run `public_html/database/contact_submissions.sql` and `public_html/database/portfolio_features.sql` when setting up the database. The contact endpoint saves enquiries to the database and requests an email notification. The Nginx Docker image is a static UI preview. PHP features run on Hostinger or in the local PHP test environment.

`/evidence/` publishes verified engineering evidence. The testimonials endpoint returns only approved quotes and attributions with recorded permission. MCA education is marked ongoing at IGNOU, expected 2028.

## Retired publishing and owner dashboard

Hostinger returns HTTP 410 for the former owner dashboard, its management endpoints, and all public writing pages and feeds. Archived writing data and enquiry records remain in the existing database. Keep private files outside the web root. The portfolio contact form remains active at `/contact/`.

## Portfolio design

The welcome screen features a twilight ocean with drifting clouds and rolling waves. Entering opens a 3D DevOps journey through Commit, Build and Test, Deploy, Monitor, and Recover. Each station has a fixed view and animated indicators, traffic routes, or telemetry. A successful release and a failed release with rollback simulate how traffic shifts between two versions. Visitors can let the simulation switch stations as each stage starts or explore manually. The renderer batches static objects and lowers its resolution when frame times rise. The browser shows a CSS animation for the welcome ocean and a still gateway when WebGL is unavailable. The homepage skips the welcome screen when reduced motion is enabled. The other portfolio pages share a dark palette with drifting clouds and a short page fade that respects reduced motion. The contact form keeps phone, timeline, and budget under optional details.

The earlier project collection is archived outside the live web root. Its former public URLs return temporary redirects. The CalmSpace demo is available at `/projects/calmspace/`, and its previous demo URL redirects there.
