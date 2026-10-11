# Lakshay Walia Portfolio

A WebGL portfolio with glass surfaces, varied motion, an aligned LW monogram, explanations for 21 projects, and a clickable interactive entry for every project. Cards contain no project screenshots.

The public portfolio runs on Hostinger Business at lakshaywalia.com. CalmSpace and AimForge are the original browser applications. Nineteen additional browser editions demonstrate project workflows with fictional data stored on the visitor's device. Their scope is visible: they do not run the original server backends, deploy infrastructure, send messages, or collect payments. Research Workbench is explicitly a planning workspace because its original implementation was not supplied. The four infrastructure source walkthroughs remain accessible from their exercises.

The original application backends still run in the isolated local Docker stack. Local browser editions link to those original apps when opened on localhost. The public browser editions need no backend hosting or SQL database. Only the portfolio contact endpoint uses PHP/MariaDB; its private configuration stays outside public_html and is excluded from Git, Docker and the ZIP.

AimForge supports captured-mouse controls and a keyboard mode with a Fire button. The latter works when embedded browsers cannot capture the mouse.
