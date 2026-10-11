# Lakshay Walia Portfolio

A portfolio with real-time WebGL geometry, frosted glass surfaces, a bounded loading sequence, distinct section and page-opening animations, an aligned LW monogram, and explanations for all 21 projects. Project cards open demos only after a click and contain no project screenshots.

The target website is lakshaywalia.com on Hostinger. It uses static HTML, CSS and JavaScript plus PHP/MariaDB for contact inquiries. Server credentials belong in the domain's private directory outside public_html and are not included in this repository or Docker image.

The Docker preview serves the static website and returns HTTP 503 for PHP. CalmSpace and AimForge are static interactive demos; four infrastructure entries have source walkthroughs. Backend demo applications are available locally and need separate public service URLs. The public catalog clearly marks those demos as being prepared.

The WebGL scenes adapt to the viewport, stop drawing when out of view, and provide pause and reduced-motion controls. Their vector fallback keeps the page usable without WebGL.
