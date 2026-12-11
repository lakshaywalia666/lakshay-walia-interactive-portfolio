"""Refresh portfolio metadata from the same catalog used by the project drawers."""
from html import escape
from pathlib import Path
from urllib.parse import urljoin
import json
import re
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public_html"
DOMAIN = "https://lakshaywalia.com"
EMAIL = "lakshaywaliatech@gmail.com"
LIBRARY = "/projects/library/"
CATALOG = json.loads((ROOT / "runtime/public-library/items.json").read_text("utf8"))
PROJECTS = {row["name"]: row for row in json.loads((ROOT / "project-demos/projects.json").read_text("utf8"))}
URLS = []
CORE = {
    "/": ("Lakshay Walia | Software & DevOps Engineer in Delhi", "Walk through a release from commit to recovery in Lakshay Walia’s 3D server room, or explore his software projects, cloud infrastructure work and résumé.", "WebPage"),
    "/about/": ("About Lakshay Walia | Software & DevOps Engineer", "Meet Lakshay Walia, a software and DevOps engineer in Delhi. Explore his experience, education and approach to building systems that teams can maintain.", "ProfilePage"),
    "/services/": ("Software Development, Cloud & DevOps Services | Lakshay Walia", "Explore Lakshay Walia’s work in business software, cloud infrastructure and DevOps, from application development to deployment and operational handover.", "WebPage"),
    "/process/": ("Engineering Process, Delivery & Handover | Lakshay Walia", "See how Lakshay Walia maps a workflow, automates release checks, verifies rollouts and documents recovery so teams can operate their software.", "WebPage"),
    "/resume.html": ("Lakshay Walia’s Résumé | Software, Cloud & DevOps", "Lakshay Walia is a DevOps Engineer at SIGN3. Read his résumé for his experience, education, and skills in Linux, AWS, Kubernetes and CI/CD.", "WebPage"),
    "/contact/": ("Contact Lakshay Walia | Software & DevOps Enquiries", "Contact Lakshay Walia about a software project, cloud infrastructure, freelance work or an engineering role. Send an enquiry or get in touch by email.", "ContactPage"),
    "/projects/": ("Project Server Room | Lakshay Walia’s Software Portfolio", "Explore five interactive server racks. Open a named drawer to see how each project works, inspect its technology and launch a working demo.", "CollectionPage"),
    LIBRARY: ("Live Software Demos & Linux Labs | Lakshay Walia", "Browse Lakshay Walia’s project library. Try business applications with sample data, explore cloud operations consoles and run Linux labs in your browser.", "CollectionPage"),
}
TOOLS = {
    "breathing": ("CalmBreath", "Follow a guided breathing rhythm and take a short break with CalmSpace."),
    "calculator": ("Calculator", "Work through calculations in the CalmSpace browser calculator."),
    "draw": ("Drawing Canvas", "Draw freely on a browser canvas during a CalmSpace break."),
    "dropballs": ("The Dropping Balls", "Drop balls and watch them move in an interactive CalmSpace physics playground."),
    "focus": ("Focus Room", "Start a timed work session and adjust the background sound mix in CalmSpace."),
    "gravity": ("Gravity Switch", "Change gravity as you play the Gravity Switch arcade game in your browser."),
    "noisegen": ("Ambient Sound Mixer", "Combine ambient sounds and adjust the mix for a focus session or break."),
    "rocket": ("Neon Defender Deluxe", "Choose a difficulty, move your ship and defend against incoming enemies."),
    "stressburster": ("Stress Burster", "Take a short interactive break with the CalmSpace Stress Burster."),
    "sxenagame": ("Retro Snake", "Steer the snake around the board in the CalmSpace browser arcade."),
    "thecalmspace": ("Write and Forget", "Take a quiet writing break in the CalmSpace Write and Forget tool."),
}
DYNAMIC = {"CloudPOS", "FieldOps", "Argo CD GitOps Lab", "HomeLab K3s", "ResilienceOps", "Service Policy Review"}
PERSON = {"@type": "Person", "@id": DOMAIN + "/#lakshay", "name": "Lakshay Walia", "url": DOMAIN + "/about/", "email": EMAIL, "jobTitle": "DevOps Engineer", "worksFor": {"@type": "Organization", "name": "SIGN3"}, "sameAs": ["https://in.linkedin.com/in/lakshaywalia18", "https://github.com/lakshaywalia666"]}
SITE = {"@type": "WebSite", "@id": DOMAIN + "/#website", "url": DOMAIN + "/", "name": "Lakshay Walia", "creator": {"@id": PERSON["@id"]}}

def write(path, content):
    if not path.exists() or path.read_text("utf8") != content:
        path.write_text(content, encoding="utf8", newline="\n")

def tags(route, title, description, image, graph=None):
    url = DOMAIN + route
    image = DOMAIN + image
    lines = [f'<title>{escape(title)}</title>', f'<link rel="canonical" href="{url}">']
    for attr, key, value in [
        ("name", "description", description), ("property", "og:type", "website"),
        ("property", "og:site_name", "Lakshay Walia"), ("property", "og:url", url),
        ("property", "og:title", title), ("property", "og:description", description),
        ("property", "og:image", image), ("name", "twitter:card", "summary_large_image"),
        ("name", "twitter:title", title), ("name", "twitter:description", description),
        ("name", "twitter:image", image),
    ]:
        lines.append(f'<meta {attr}="{key}" content="{escape(value, quote=True)}">')
    if graph:
        lines.append('<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False).replace("<", "\\u003c") + '</script>')
    return "\n".join(lines)

def replace_metadata(path, metadata):
    html = path.read_text("utf8")
    # Only edit the HTML header, keeping embedded app data and scripts intact.
    title = re.search(r"<title\b[^>]*>.*?</title>", html, re.I | re.S)
    if not title:
        raise ValueError(f"Missing title in {path}")
    if 0 <= html.lower().find("</head>") < title.start():
        # TITAN streams its metadata in a hidden React boundary and replays it
        # from a byte-counted Flight text record. Leave the hydrated slot empty
        # and serve the canonical metadata in the initial document head.
        slot = re.search(r'(<div hidden="">)<title>.*?(</div>)', html, re.S)
        if not slot or path.parent.name != "titan":
            raise ValueError(f"Unexpected streamed title in {path}")
        html = html[:slot.start()] + slot[1] + " " + slot[2] + html[slot.end():]
        chunks = list(re.finditer(r'\.rsc\.push\(("(?:\\.|[^"\\])*")\)', html))
        for previous, current in zip(chunks, chunks[1:]):
            value = json.loads(current[1])
            if not value.startswith("<title>"):
                continue
            header = json.loads(previous[1])
            record, size = header.split(":T")
            assert int(size.rstrip(","), 16) == len(value.encode("utf8"))
            html = html[:current.start(1)] + '" "' + html[current.end(1):]
            html = html[:previous.start(1)] + json.dumps(record + ":T1,") + html[previous.end(1):]
            break
        write(path, html.replace("</head>", metadata + "\n</head>", 1))
        return
    boundary = re.search(r"</head>|<body\b|<main\b", html[title.end():], re.I)
    end = title.end() + boundary.start() if boundary else title.end()
    head, tail = html[:end], html[end:]
    head = re.sub(r'\s*<(?:meta\b(?=[^>]*\b(?:property|name)=["\x27](?:description|og:[^"\x27]+|twitter:[^"\x27]+)["\x27])|link\b(?=[^>]*\brel=["\x27]canonical["\x27]))[^>]*>', "", head, flags=re.I)
    head = re.sub(r'\s*<script type="application/ld\+json">.*?</script>', "", head, flags=re.S)
    head = re.sub(r"<title\b[^>]*>.*?</title>", lambda _: metadata, head, count=1, flags=re.I | re.S)
    write(path, head + tail)

def file_for(route):
    p = PUBLIC / route.lstrip("/")
    return p / "index.html" if route.endswith("/") else p

def generate():
    items = []
    dynamic = {}
    for position, (name, href, kind, description) in enumerate(CATALOG, 1):
        route = urljoin(LIBRARY, href)
        if name == "LW ERP":
            route = LIBRARY + "erp/"
        picture = "/projects/library/images/" + PROJECTS[name]["slug"] + ".jpg"
        image = picture if (PUBLIC / picture[1:]).exists() else "/og.png"
        title = f"{name} | {kind} by Lakshay Walia"
        metadata = tags(route, title, description, image)
        if name in DYNAMIC:
            dynamic[route] = metadata
        else:
            file = file_for(route)
            if not file.exists():
                file = file.with_suffix(".php")
            replace_metadata(file, metadata)
        items.append({"@type": "ListItem", "position": position, "name": name, "url": DOMAIN + route})
        URLS.append(route)
    # The gateways add metadata only to successful HTML landing responses.
    write(ROOT / "runtime/running-demos/private/landing-tags.json", json.dumps(dynamic, ensure_ascii=False, indent=2) + "\n")
    for route, (title, desc, page_type) in CORE.items():
        page = {"@type": page_type, "@id": DOMAIN + route + "#page", "url": DOMAIN + route, "name": title, "description": desc, "isPartOf": {"@id": SITE["@id"]}}
        graph = [page]
        if route in ("/", "/about/", "/contact/"):
            graph += [PERSON, SITE]
            page["mainEntity" if route != "/" else "about"] = {"@id": PERSON["@id"]}
        if route == LIBRARY:
            page["mainEntity"] = {"@type": "ItemList", "numberOfItems": len(items), "itemListElement": items}
        image = "/images/journey/server-room.webp?v=4" if route == "/" else "/og.png"
        replace_metadata(file_for(route), tags(route, title, desc, image, graph))
        URLS.append(route)
    for slug, (title, desc) in TOOLS.items():
        route = f"/projects/calmspace/tools/{slug}.html"
        replace_metadata(file_for(route), tags(route, f"{title} | CalmSpace", desc, "/images/projects/calmspace-focus-room.jpg"))
        URLS.append(route)
    sitemap = ET.Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
    for route in sorted(set(URLS)):
        ET.SubElement(ET.SubElement(sitemap, "url"), "loc").text = DOMAIN + route
    ET.indent(sitemap)
    write(PUBLIC / "sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(sitemap, encoding="unicode") + "\n")

if __name__ == "__main__":
    generate()
