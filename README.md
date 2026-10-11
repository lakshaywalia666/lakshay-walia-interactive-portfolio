# Lakshay Walia Portfolio

A WebGL portfolio with glass surfaces, varied motion, an aligned LW monogram, explanations for 21 projects, and a clickable interactive entry for every project. Project cards link to original UI galleries and retain their interactive demos. The galleries contain 22 reviewed screenshots across 16 projects, captured from the actual local software with fictional sample records. Each screen has a feature caption; each gallery explains its client use case. A keyboard-accessible viewer supports enlargement, previous/next navigation, Escape and full-resolution images. Infrastructure source projects and the research planner have context pages without fabricated UI captures.

The public portfolio runs on Hostinger Business at lakshaywalia.com. CalmSpace and AimForge are the original browser applications. Nineteen additional browser editions demonstrate project workflows with fictional data stored on the visitor's device. Their scope is visible: they do not run the original server backends, deploy infrastructure, send messages, or collect payments. Research Workbench is explicitly a planning workspace because its original implementation was not supplied. The four infrastructure source walkthroughs remain accessible from their exercises.

The original application backends still run in the isolated local Docker stack. Local browser editions link to those original apps when opened on localhost. The public browser editions need no backend hosting or SQL database. Only the portfolio contact endpoint uses PHP/MariaDB; its private configuration stays outside public_html and is excluded from Git, Docker and the ZIP.

AimForge supports captured-mouse controls and a keyboard mode with a Fire button. The latter works when embedded browsers cannot capture the mouse.

Visitors can enquire about buying a project or software, or request a custom build. Project cards, original UI galleries and browser editions link to the contact form with a known project selected. Three new enquiry types are validated by PHP. Project identity is checked against the public catalog and stored with the message. These are enquiries; prices, licensing, payment and delivery are discussed separately. Research Workbench links to a custom-build enquiry because no original implementation was supplied.

The services section also covers web/mobile apps, business software and integrations, AI and automation, and infrastructure setup for on-premises, AWS, Azure and GCP. Infrastructure enquiries use their own validated contact type.

The release illustration uses five separate glass panels for source, checks, signed artifacts, deployment and observability. Scrolling follows the written stages, and keyboard-accessible buttons allow manual previews. Focus-driven scrolling keeps the chosen preview selected until the visitor resumes scrolling. The scene retains live WebGL, both themes, pause/resume controls and reduced-motion styling. All release values are illustrative.
