#!/usr/bin/env python3
"""Re-author wpcrhub in the spirit of uncommon.co.uk: hero, six pillars,
refined membership tiers, meeting rooms, positive impact, FAQ.

Concepts borrowed: IA + section taxonomy + tone register.
Copy: original — no verbatim lifts.
"""
from __future__ import annotations

import json
import pathlib
import sys
import tempfile
import textwrap
import urllib.parse
import urllib.request
import uuid
from urllib.error import HTTPError

ROOT = pathlib.Path(__file__).resolve().parent.parent
TOKEN = (ROOT / ".wpcom-token").read_text().strip()
APP   = json.loads((ROOT / ".wpcom-app.json").read_text())
SEED  = json.loads((ROOT / ".seed-result.json").read_text())
STRUCT = json.loads((ROOT / ".seed-structure-result.json").read_text())
SITE  = APP["site_id"]
SITE_HOST = APP["site_url"]
BASE  = "https://public-api.wordpress.com/rest"


# ---------- HTTP plumbing ----------
def api(method: str, path: str, *, version: str = "v1.1", data=None) -> dict:
    url = f"{BASE}/{version}{path}"
    body = None
    headers = {"Authorization": f"Bearer {TOKEN}"}
    if data is not None:
        body = urllib.parse.urlencode(data, doseq=True).encode("utf-8")
        headers["Content-Type"] = "application/x-www-form-urlencoded"
    req = urllib.request.Request(url, data=body, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except HTTPError as e:
        sys.stderr.write(f"\n!! {method} {url}\n{e.read().decode('utf-8','replace')}\n")
        raise


def _multipart_post(path: str, fields, files) -> dict:
    boundary = uuid.uuid4().hex
    crlf = b"\r\n"
    body = bytearray()
    for name, value in fields:
        body += f"--{boundary}".encode() + crlf
        body += f'Content-Disposition: form-data; name="{name}"'.encode() + crlf + crlf
        body += value.encode("utf-8") + crlf
    for name, fpath, ctype in files:
        body += f"--{boundary}".encode() + crlf
        body += f'Content-Disposition: form-data; name="{name}"; filename="{fpath.name}"'.encode() + crlf
        body += f"Content-Type: {ctype}".encode() + crlf + crlf
        body += fpath.read_bytes() + crlf
    body += f"--{boundary}--".encode() + crlf

    req = urllib.request.Request(f"{BASE}/v1.1{path}", data=bytes(body), method="POST", headers={
        "Authorization": f"Bearer {TOKEN}",
        "Content-Type":  f"multipart/form-data; boundary={boundary}",
    })
    try:
        with urllib.request.urlopen(req) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except HTTPError as e:
        sys.stderr.write(f"\n!! POST {path}\n{e.read().decode('utf-8','replace')}\n")
        raise


# ---------- new images ----------
EXTRA_IMAGES = [
    {"key": "rooftop",  "url": "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=1600&q=80&auto=format&fit=crop",
     "title": "Rooftop terrace at golden hour",       "alt": "Rooftop terrace overlooking a city skyline at golden hour"},
    {"key": "event",    "url": "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1600&q=80&auto=format&fit=crop",
     "title": "Speaker on stage at an event",         "alt": "Speaker on a small stage in front of a seated audience"},
    {"key": "wellness", "url": "https://images.unsplash.com/photo-1545205597-3d9d02c29597?w=1600&q=80&auto=format&fit=crop",
     "title": "Wellness studio with yoga mats",       "alt": "A bright wellness studio set up with yoga mats"},
    {"key": "focus",    "url": "https://images.unsplash.com/photo-1604328698692-f76ea9498e76?w=1600&q=80&auto=format&fit=crop",
     "title": "Focus booth and private workspace",    "alt": "Quiet private booth with a single desk and chair"},
]


def upload_extras() -> dict[str, dict]:
    print(f"[media] downloading {len(EXTRA_IMAGES)}...")
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="wpcrhub-uncommon-"))
    files, fields = [], []
    for i, img in enumerate(EXTRA_IMAGES):
        local = tmp / f"{img['key']}.jpg"
        urllib.request.urlretrieve(img["url"], local)
        print(f"  - {img['key']}: {local.stat().st_size:,} bytes")
        files.append(("media[]", local, "image/jpeg"))
        fields.append((f"attrs[{i}][title]",   img["title"]))
        fields.append((f"attrs[{i}][alt]",     img["alt"]))
        fields.append((f"attrs[{i}][caption]", ""))

    print("[media] uploading...")
    resp = _multipart_post(f"/sites/{SITE}/media/new", fields, files)
    out = {}
    for idx, m in enumerate(resp.get("media", [])):
        key = EXTRA_IMAGES[idx]["key"]
        out[key] = {"id": m["ID"], "url": m["URL"]}
        print(f"  + {key}: id={m['ID']} {m['URL']}")
    return out


# ---------- helpers ----------
def update_post(pid: int, *, title: str | None = None, content: str | None = None,
                excerpt: str | None = None, status: str | None = None,
                slug: str | None = None,
                categories: str | None = None, tags: str | None = None,
                featured_image: int | None = None) -> dict:
    data = {}
    if title is not None:        data["title"] = title
    if content is not None:      data["content"] = content
    if excerpt is not None:      data["excerpt"] = excerpt
    if status is not None:       data["status"] = status
    if slug is not None:         data["slug"] = slug
    if categories is not None:   data["categories"] = categories
    if tags is not None:         data["tags"] = tags
    if featured_image is not None: data["featured_image"] = str(featured_image)
    return api("POST", f"/sites/{SITE}/posts/{pid}", data=data)


def create_page(*, title: str, content: str, slug: str | None = None,
                featured_image: int | None = None, excerpt: str | None = None,
                status: str = "publish") -> dict:
    data = {
        "title": title, "content": content, "type": "page", "status": status,
    }
    if slug:           data["slug"] = slug
    if excerpt:        data["excerpt"] = excerpt
    if featured_image: data["featured_image"] = str(featured_image)
    return api("POST", f"/sites/{SITE}/posts/new", data=data)


# ---------- block helpers ----------
def cover(image: dict, *, heading: str, sub: str | None = None,
          buttons: list[tuple[str, str]] | None = None,
          dim: int = 55, min_height: int = 540, anchor: str | None = None) -> str:
    btn = ""
    if buttons:
        items = []
        for i, (label, href) in enumerate(buttons):
            if i == 0:
                items.append(
                    f'<!-- wp:button {{"backgroundColor":"white","textColor":"black","style":{{"border":{{"radius":"9999px"}}}}}} -->\n'
                    f'<div class="wp-block-button"><a class="wp-block-button__link has-black-color has-white-background-color has-text-color has-background wp-element-button" style="border-radius:9999px" href="{href}">{label}</a></div>\n'
                    f'<!-- /wp:button -->'
                )
            else:
                items.append(
                    f'<!-- wp:button {{"textColor":"white","className":"is-style-outline","style":{{"border":{{"radius":"9999px","width":"1px"}}}}}} -->\n'
                    f'<div class="wp-block-button is-style-outline"><a class="wp-block-button__link has-white-color has-text-color wp-element-button" style="border-width:1px;border-radius:9999px" href="{href}">{label}</a></div>\n'
                    f'<!-- /wp:button -->'
                )
        btn = (
            '<!-- wp:buttons {"layout":{"type":"flex","justifyContent":"center"}} -->\n'
            '<div class="wp-block-buttons">\n' + "\n".join(items) + '\n</div>\n'
            '<!-- /wp:buttons -->'
        )
    anchor_attr = f',"anchor":"{anchor}"' if anchor else ""
    sub_block = (
        f'<!-- wp:paragraph {{"align":"center","textColor":"white","style":{{"typography":{{"fontSize":"1.15rem"}}}}}} -->\n'
        f'<p class="has-text-align-center has-white-color has-text-color" style="font-size:1.15rem">{sub}</p>\n'
        f'<!-- /wp:paragraph -->\n' if sub else ""
    )
    return textwrap.dedent(f"""\
    <!-- wp:cover {{"url":"{image['url']}","id":{image['id']},"dimRatio":{dim},"overlayColor":"black","minHeight":{min_height},"align":"full","layout":{{"type":"constrained"}}{anchor_attr}}} -->
    <div class="wp-block-cover alignfull" style="min-height:{min_height}px"><span aria-hidden="true" class="wp-block-cover__background has-black-background-color has-background-dim-{dim} has-background-dim"></span><img class="wp-block-cover__image-background wp-image-{image['id']}" alt="" src="{image['url']}" data-object-fit="cover"/><div class="wp-block-cover__inner-container">
    <!-- wp:heading {{"textAlign":"center","level":1,"textColor":"white","style":{{"typography":{{"fontSize":"clamp(2.4rem, 5vw, 4.4rem)","lineHeight":"1.05","fontWeight":"700"}}}}}} -->
    <h1 class="wp-block-heading has-text-align-center has-white-color has-text-color" style="font-size:clamp(2.4rem, 5vw, 4.4rem);font-weight:700;line-height:1.05">{heading}</h1>
    <!-- /wp:heading -->
    {sub_block}{btn}
    </div></div>
    <!-- /wp:cover -->
    """)


def heading(text: str, *, level: int = 2, align: str = "center", anchor: str | None = None) -> str:
    a = f' id="{anchor}"' if anchor else ""
    a_attr = f',"anchor":"{anchor}"' if anchor else ""
    return (f'<!-- wp:heading {{"textAlign":"{align}","level":{level}{a_attr}}} -->\n'
            f'<h{level} class="wp-block-heading has-text-align-{align}"{a}>{text}</h{level}>\n'
            f'<!-- /wp:heading -->\n')


def para(text: str, *, align: str = "left") -> str:
    return (f'<!-- wp:paragraph {{"align":"{align}"}} -->\n'
            f'<p class="has-text-align-{align}">{text}</p>\n'
            f'<!-- /wp:paragraph -->\n')


def pillar(image: dict, title: str, body: str) -> str:
    return textwrap.dedent(f"""\
    <!-- wp:column -->
    <div class="wp-block-column">
    <!-- wp:image {{"id":{image['id']},"sizeSlug":"large","style":{{"border":{{"radius":"12px"}}}}}} -->
    <figure class="wp-block-image size-large has-custom-border"><img src="{image['url']}" alt="" class="wp-image-{image['id']}" style="border-radius:12px"/></figure>
    <!-- /wp:image -->
    <!-- wp:heading {{"level":3}} --><h3 class="wp-block-heading">{title}</h3><!-- /wp:heading -->
    <!-- wp:paragraph --><p>{body}</p><!-- /wp:paragraph -->
    </div>
    <!-- /wp:column -->
    """)


# ---------- page bodies ----------
def home_html(M):
    return (
        cover(
            M["hero"],
            heading="Workspaces for the&nbsp;sharpest&nbsp;hours&nbsp;of&nbsp;your&nbsp;day.",
            sub="Day passes, dedicated desks, and private offices for teams that take their work seriously and their coffee even more so.",
            buttons=[("Book a tour", "#tour"), ("See pricing", "/membership/")],
            dim=60, min_height=640,
        )
        + textwrap.dedent("""\
        <!-- wp:group {"align":"wide","style":{"spacing":{"padding":{"top":"5rem","bottom":"1rem"}}},"layout":{"type":"constrained"}} -->
        <div class="wp-block-group alignwide" style="padding-top:5rem;padding-bottom:1rem">
        """)
        + heading("Why wpcrhub")
        + para(
            "Six things we believe a workspace should do well. We built ours around them — and keep checking we still are.",
            align="center",
        )
        + textwrap.dedent("""\
        </div>
        <!-- /wp:group -->

        <!-- wp:columns {"align":"wide"} -->
        <div class="wp-block-columns alignwide">
        """)
        + pillar(M["wellness"], "Wellbeing",
                 "A wellness studio, showers, bike storage, and a rooftop you can actually breathe on. Work hard, but don't trade your back for it.")
        + pillar(M["meetingroom"], "Curated design",
                 "Spaces designed by people who use them. Quiet rooms that are actually quiet. Lounges that don't echo. Lighting that doesn't fight you at 4pm.")
        + pillar(M["focus"], "Technology that gets out of the way",
                 "Gigabit fibre on a segmented network, one-tap video in every meeting room, an app that books a desk in three taps.")
        + textwrap.dedent("""\
        </div>
        <!-- /wp:columns -->

        <!-- wp:columns {"align":"wide"} -->
        <div class="wp-block-columns alignwide">
        """)
        + pillar(M["lounge"], "Member experience",
                 "From the morning espresso to the after-work pour, our hospitality team is here to make today friction-free. Hello on the way in, see-you-tomorrow on the way out.")
        + pillar(M["community"], "Flexibility",
                 "Day passes, monthly memberships, growing teams, shrinking teams. No setup fees. No long contracts. Pause any time.")
        + pillar(M["rooftop"], "Positive impact",
                 "Renewable energy, low-waste kitchens, ethical suppliers, and a community fund that backs neighbourhood projects every quarter.")
        + textwrap.dedent("""\
        </div>
        <!-- /wp:columns -->
        """)
        + textwrap.dedent(f"""\
        <!-- wp:media-text {{"align":"wide","mediaId":{M['members']['id']},"mediaType":"image","mediaWidth":50,"style":{{"spacing":{{"padding":{{"top":"4rem","bottom":"4rem"}}}}}}}} -->
        <div class="wp-block-media-text alignwide is-stacked-on-mobile" style="padding-top:4rem;padding-bottom:4rem;grid-template-columns:50% auto"><figure class="wp-block-media-text__media"><img src="{M['members']['url']}" alt="Members at a laptop" class="wp-image-{M['members']['id']} size-full"/></figure><div class="wp-block-media-text__content">
        <!-- wp:heading --><h2 class="wp-block-heading">A community, not a coffee shop</h2><!-- /wp:heading -->
        <!-- wp:paragraph --><p>Founders, freelancers, designers, and operators — every Tuesday we host lunch &amp; learns; every Thursday it's drinks on the roof. Come for the desk, stay for the conversation that turned into your next hire.</p><!-- /wp:paragraph -->
        <!-- wp:buttons --><div class="wp-block-buttons"><!-- wp:button --><div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="/journal/">Read the journal</a></div><!-- /wp:button --></div><!-- /wp:buttons -->
        </div></div>
        <!-- /wp:media-text -->
        """)
        + cover(
            M["members"],
            heading="Come spend a day on us.",
            sub="Tours daily at 11am and 4pm. Free day pass for first-time visitors — we'll save you a desk.",
            buttons=[("Book a tour", "mailto:hello@wpcrhub.example"), ("See pricing", "/membership/")],
            dim=55, min_height=440, anchor="tour",
        )
    )


def membership_html(M):
    head = cover(M["members"], heading="Membership", dim=55, min_height=320)
    intro = (
        para(
            "Whether you're a freelancer who wants a desk that's yours, a growing team needing a private studio, or a remote worker after a Tuesday change of scenery — pick the way of working that fits this season of your work."
        )
    )
    tiers = textwrap.dedent("""\
    <!-- wp:columns {"align":"wide"} -->
    <div class="wp-block-columns alignwide">

    <!-- wp:column {"style":{"color":{"background":"#ffffff"},"spacing":{"padding":{"top":"2rem","right":"2rem","bottom":"2rem","left":"2rem"}},"border":{"radius":"16px","width":"1px","color":"#e6e2db"}}} -->
    <div class="wp-block-column has-border-color has-background" style="border-color:#e6e2db;border-width:1px;border-radius:16px;background-color:#ffffff;padding:2rem">
    <!-- wp:heading {"level":3} --><h3 class="wp-block-heading">Day Pass</h3><!-- /wp:heading -->
    <!-- wp:paragraph {"style":{"typography":{"fontSize":"2rem","fontWeight":"700"}}} --><p style="font-size:2rem;font-weight:700">$25 <span style="font-size:1rem;font-weight:400">/day</span></p><!-- /wp:paragraph -->
    <!-- wp:paragraph --><p>Drop in for one good day. Coffee on us.</p><!-- /wp:paragraph -->
    <!-- wp:list --><ul class="wp-block-list"><li>Any open desk, 8am–8pm</li><li>Wi-Fi, coffee, printing</li><li>One meeting-room hour</li><li>Pay as you go</li></ul><!-- /wp:list -->
    </div>
    <!-- /wp:column -->

    <!-- wp:column {"style":{"color":{"background":"#ffffff"},"spacing":{"padding":{"top":"2rem","right":"2rem","bottom":"2rem","left":"2rem"}},"border":{"radius":"16px","width":"1px","color":"#e6e2db"}}} -->
    <div class="wp-block-column has-border-color has-background" style="border-color:#e6e2db;border-width:1px;border-radius:16px;background-color:#ffffff;padding:2rem">
    <!-- wp:heading {"level":3} --><h3 class="wp-block-heading">Weekend Pass</h3><!-- /wp:heading -->
    <!-- wp:paragraph {"style":{"typography":{"fontSize":"2rem","fontWeight":"700"}}} --><p style="font-size:2rem;font-weight:700">$45 <span style="font-size:1rem;font-weight:400">/weekend</span></p><!-- /wp:paragraph -->
    <!-- wp:paragraph --><p>For the side projects that don't fit Monday–Friday.</p><!-- /wp:paragraph -->
    <!-- wp:list --><ul class="wp-block-list"><li>Sat &amp; Sun access, 9am–7pm</li><li>Quiet zones &amp; lounge</li><li>Two meeting-room hours</li><li>Refreshments included</li></ul><!-- /wp:list -->
    </div>
    <!-- /wp:column -->

    <!-- wp:column {"style":{"color":{"background":"#111111"},"spacing":{"padding":{"top":"2rem","right":"2rem","bottom":"2rem","left":"2rem"}},"border":{"radius":"16px"}},"textColor":"white"} -->
    <div class="wp-block-column has-white-color has-text-color has-background" style="background-color:#111111;border-radius:16px;padding:2rem">
    <!-- wp:heading {"level":3,"textColor":"white"} --><h3 class="wp-block-heading has-white-color has-text-color">Hot Desk</h3><!-- /wp:heading -->
    <!-- wp:paragraph {"style":{"typography":{"fontSize":"2rem","fontWeight":"700"}}} --><p style="font-size:2rem;font-weight:700">$179 <span style="font-size:1rem;font-weight:400">/month</span></p><!-- /wp:paragraph -->
    <!-- wp:paragraph --><p>Any open desk, any weekday. Most popular.</p><!-- /wp:paragraph -->
    <!-- wp:list --><ul class="wp-block-list"><li>Unlimited weekday access</li><li>Four meeting-room hours / month</li><li>Mail handling</li><li>Member events &amp; perks</li></ul><!-- /wp:list -->
    </div>
    <!-- /wp:column -->

    </div>
    <!-- /wp:columns -->

    <!-- wp:columns {"align":"wide"} -->
    <div class="wp-block-columns alignwide">

    <!-- wp:column {"style":{"color":{"background":"#ffffff"},"spacing":{"padding":{"top":"2rem","right":"2rem","bottom":"2rem","left":"2rem"}},"border":{"radius":"16px","width":"1px","color":"#e6e2db"}}} -->
    <div class="wp-block-column has-border-color has-background" style="border-color:#e6e2db;border-width:1px;border-radius:16px;background-color:#ffffff;padding:2rem">
    <!-- wp:heading {"level":3} --><h3 class="wp-block-heading">Dedicated Desk</h3><!-- /wp:heading -->
    <!-- wp:paragraph {"style":{"typography":{"fontSize":"2rem","fontWeight":"700"}}} --><p style="font-size:2rem;font-weight:700">$349 <span style="font-size:1rem;font-weight:400">/month</span></p><!-- /wp:paragraph -->
    <!-- wp:paragraph --><p>A desk that's only yours. Leave your second monitor.</p><!-- /wp:paragraph -->
    <!-- wp:list --><ul class="wp-block-list"><li>Same desk, every day, 24/7</li><li>Eight meeting-room hours / month</li><li>Locker &amp; mail address</li><li>Four guest passes / month</li></ul><!-- /wp:list -->
    </div>
    <!-- /wp:column -->

    <!-- wp:column {"style":{"color":{"background":"#ffffff"},"spacing":{"padding":{"top":"2rem","right":"2rem","bottom":"2rem","left":"2rem"}},"border":{"radius":"16px","width":"1px","color":"#e6e2db"}}} -->
    <div class="wp-block-column has-border-color has-background" style="border-color:#e6e2db;border-width:1px;border-radius:16px;background-color:#ffffff;padding:2rem">
    <!-- wp:heading {"level":3} --><h3 class="wp-block-heading">Private Office</h3><!-- /wp:heading -->
    <!-- wp:paragraph {"style":{"typography":{"fontSize":"2rem","fontWeight":"700"}}} --><p style="font-size:2rem;font-weight:700">From $1,800 <span style="font-size:1rem;font-weight:400">/month</span></p><!-- /wp:paragraph -->
    <!-- wp:paragraph --><p>A studio your team can put their name on.</p><!-- /wp:paragraph -->
    <!-- wp:list --><ul class="wp-block-list"><li>Private space for 4–14 people</li><li>Branded entry &amp; signage</li><li>Unlimited meeting-room access</li><li>Dedicated account manager</li></ul><!-- /wp:list -->
    </div>
    <!-- /wp:column -->

    <!-- wp:column {"style":{"color":{"background":"#f6f4ef"},"spacing":{"padding":{"top":"2rem","right":"2rem","bottom":"2rem","left":"2rem"}},"border":{"radius":"16px"}}} -->
    <div class="wp-block-column has-background" style="background-color:#f6f4ef;border-radius:16px;padding:2rem">
    <!-- wp:heading {"level":3} --><h3 class="wp-block-heading">Not sure?</h3><!-- /wp:heading -->
    <!-- wp:paragraph --><p>Talk to our membership team — five minutes is enough to get you on the right plan, and we'll throw in a free day pass while you decide.</p><!-- /wp:paragraph -->
    <!-- wp:buttons --><div class="wp-block-buttons"><!-- wp:button --><div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="/contact/">Talk to us</a></div><!-- /wp:button --></div><!-- /wp:buttons -->
    </div>
    <!-- /wp:column -->

    </div>
    <!-- /wp:columns -->
    """)
    faq_promo = textwrap.dedent("""\
    <!-- wp:group {"align":"wide","style":{"spacing":{"padding":{"top":"3rem","bottom":"2rem"}}},"layout":{"type":"constrained"}} -->
    <div class="wp-block-group alignwide" style="padding-top:3rem;padding-bottom:2rem">
    """) + heading("Frequently asked", level=2) + para(
        'Most questions about pricing, contracts, and credits live on our <a href="/faq/">FAQ page</a> — including the ones we never wanted to look up ourselves. Anything not covered? <a href="/contact/">Just ask</a>.',
        align="center",
    ) + "</div>\n<!-- /wp:group -->\n"

    return head + intro + tiers + faq_promo


def amenities_html(M):
    head = cover(M["hotdesk"], heading="Workspace", dim=50, min_height=320)
    intro = para("Six floors of working environments designed for whatever your day asks of you. Heads-down hours, three-person stand-ups, all-hands events — everything is one room away.")
    grid_top = textwrap.dedent("""\
    <!-- wp:columns {"align":"wide"} -->
    <div class="wp-block-columns alignwide">
    """)
    grid_close = "</div>\n<!-- /wp:columns -->\n"

    cols_a = (
        textwrap.dedent("""\
        <!-- wp:column --><div class="wp-block-column">
        """) +
        heading("The desks", level=3, align="left") +
        textwrap.dedent("""\
        <!-- wp:list --><ul class="wp-block-list"><li>60+ desks across three floors</li><li>Standing desks &amp; ergonomic chairs</li><li>27&quot; monitors, USB-C dock, fast charging</li><li>Acoustic-treated quiet zones</li></ul><!-- /wp:list -->
        </div><!-- /wp:column -->
        """)
    )
    cols_b = (
        textwrap.dedent("""\
        <!-- wp:column --><div class="wp-block-column">
        """) +
        heading("The rooms", level=3, align="left") +
        textwrap.dedent("""\
        <!-- wp:list --><ul class="wp-block-list"><li>Four glass meeting rooms (4–12 ppl)</li><li>4K screens with one-tap video</li><li>Whiteboards &amp; quality markers</li><li>Phone booths on every floor</li></ul><!-- /wp:list -->
        </div><!-- /wp:column -->
        """)
    )
    cols_c = (
        textwrap.dedent("""\
        <!-- wp:column --><div class="wp-block-column">
        """) +
        heading("The hospitality", level=3, align="left") +
        textwrap.dedent("""\
        <!-- wp:list --><ul class="wp-block-list"><li>Specialty coffee bar all day</li><li>Locally-baked pastries &amp; fruit</li><li>Filtered &amp; sparkling water on tap</li><li>Friday afternoon pour from 5pm</li></ul><!-- /wp:list -->
        </div><!-- /wp:column -->
        """)
    )

    cols_d = (
        textwrap.dedent("""\
        <!-- wp:column --><div class="wp-block-column">
        """) +
        heading("The tech", level=3, align="left") +
        textwrap.dedent("""\
        <!-- wp:list --><ul class="wp-block-list"><li>1 Gbps fibre, segmented per-tenant</li><li>Backup LTE; member &amp; guest networks</li><li>Mono &amp; colour printing</li><li>Member app: book a desk in three taps</li></ul><!-- /wp:list -->
        </div><!-- /wp:column -->
        """)
    )
    cols_e = (
        textwrap.dedent("""\
        <!-- wp:column --><div class="wp-block-column">
        """) +
        heading("The wellbeing", level=3, align="left") +
        textwrap.dedent("""\
        <!-- wp:list --><ul class="wp-block-list"><li>Wellness studio with weekly classes</li><li>Showers, fresh towels, bike storage</li><li>Mothers' room &amp; quiet pods</li><li>Plant-filled atrium &amp; rooftop terrace</li></ul><!-- /wp:list -->
        </div><!-- /wp:column -->
        """)
    )
    cols_f = (
        textwrap.dedent("""\
        <!-- wp:column --><div class="wp-block-column">
        """) +
        heading("The community", level=3, align="left") +
        textwrap.dedent("""\
        <!-- wp:list --><ul class="wp-block-list"><li>Lunches, lightning talks, fitness</li><li>Office-hours mentoring (free)</li><li>Members-only Slack &amp; directory</li><li>Quarterly community-fund nights</li></ul><!-- /wp:list -->
        </div><!-- /wp:column -->
        """)
    )

    return (head + intro
            + grid_top + cols_a + cols_b + cols_c + grid_close
            + grid_top + cols_d + cols_e + cols_f + grid_close)



def meeting_rooms_html(M):
    head = cover(M["meetingroom"], heading="Meeting rooms", dim=55, min_height=320)
    body = textwrap.dedent("""\
    """) + para(
        "Glass-walled rooms for four to twelve people, bookable by the hour. Members get included hours; non-members can book through reception."
    ) + textwrap.dedent("""\
    <!-- wp:columns {"align":"wide"} -->
    <div class="wp-block-columns alignwide">
    <!-- wp:column --><div class="wp-block-column">
    <!-- wp:heading {"level":3} --><h3 class="wp-block-heading">The Studio (4 ppl)</h3><!-- /wp:heading -->
    <!-- wp:list --><ul class="wp-block-list"><li>Round table, soft seating</li><li>55&quot; screen, one-tap video</li><li>Whiteboard wall</li><li>From $40/hr</li></ul><!-- /wp:list -->
    </div><!-- /wp:column -->

    <!-- wp:column --><div class="wp-block-column">
    <!-- wp:heading {"level":3} --><h3 class="wp-block-heading">The Studio II (8 ppl)</h3><!-- /wp:heading -->
    <!-- wp:list --><ul class="wp-block-list"><li>Long table, bench seating</li><li>75&quot; screen, conference camera</li><li>Whiteboard, sticky-note wall</li><li>From $70/hr</li></ul><!-- /wp:list -->
    </div><!-- /wp:column -->

    <!-- wp:column --><div class="wp-block-column">
    <!-- wp:heading {"level":3} --><h3 class="wp-block-heading">The Boardroom (12 ppl)</h3><!-- /wp:heading -->
    <!-- wp:list --><ul class="wp-block-list"><li>Boardroom layout, leather chairs</li><li>Dual screens, ceiling mics</li><li>Catering on request</li><li>From $110/hr</li></ul><!-- /wp:list -->
    </div><!-- /wp:column -->
    </div>
    <!-- /wp:columns -->

    """) + heading("Bring it your way") + textwrap.dedent("""\
    <!-- wp:list {"align":"wide"} -->
    <ul class="wp-block-list alignwide"><li>Add catering from our kitchen — coffee &amp; pastries to a three-course lunch</li><li>Stationery, markers, sticky notes — already in the room</li><li>Pre-set the lighting and AV through the member app</li><li>Need a tech check before a big call? We're around.</li></ul>
    <!-- /wp:list -->
    """) + para(
        '<a href="/contact/">Book a room</a> or read the <a href="/faq/">FAQ</a> for room sizes, accessibility, and catering.',
        align="center",
    )
    return head + body


def event_html(M):
    head = cover(M["event"], heading="Event space", dim=55, min_height=380)
    return head + para(
        "Two big rooms, one rooftop, and a kitchen that punches above its weight. Pitch nights, product launches, supper clubs, AGMs — we have run them all, and we'll help you run yours."
    ) + textwrap.dedent("""\
    <!-- wp:columns {"align":"wide"} -->
    <div class="wp-block-columns alignwide">
    <!-- wp:column --><div class="wp-block-column">
    <!-- wp:heading {"level":3} --><h3 class="wp-block-heading">The Hall</h3><!-- /wp:heading -->
    <!-- wp:list --><ul class="wp-block-list"><li>Up to 120 standing, 80 seated</li><li>Stage, full AV, mic system</li><li>Side bar &amp; greenroom</li></ul><!-- /wp:list -->
    </div><!-- /wp:column -->

    <!-- wp:column --><div class="wp-block-column">
    <!-- wp:heading {"level":3} --><h3 class="wp-block-heading">The Lounge</h3><!-- /wp:heading -->
    <!-- wp:list --><ul class="wp-block-list"><li>Up to 60 mingling, 40 seated</li><li>Soft seating, relaxed feel</li><li>Espresso bar &amp; pastries</li></ul><!-- /wp:list -->
    </div><!-- /wp:column -->

    <!-- wp:column --><div class="wp-block-column">
    <!-- wp:heading {"level":3} --><h3 class="wp-block-heading">Rooftop</h3><!-- /wp:heading -->
    <!-- wp:list --><ul class="wp-block-list"><li>Up to 80 standing</li><li>Bar, fairy lights, view</li><li>Weather plan included</li></ul><!-- /wp:list -->
    </div><!-- /wp:column -->
    </div>
    <!-- /wp:columns -->
    """) + heading("Members host free") + para(
        "Resident members and Private Office tenants can use the Lounge for community events at no cost — we just need a week's notice. <a href=\"/contact/\">Tell us your idea</a>.",
        align="center",
    )


def positive_impact_html(M):
    head = cover(M["rooftop"], heading="Positive impact", sub="Small, repeatable choices that add up.", dim=55, min_height=420)
    body = (
        para(
            "wpcrhub exists because we think work works better when the building looks after the people in it — and the neighbourhood around it. We try to act like that's true."
        )
        + heading("How we're working on it", align="left")
        + textwrap.dedent("""\
        <!-- wp:columns {"align":"wide"} -->
        <div class="wp-block-columns alignwide">
        <!-- wp:column --><div class="wp-block-column">
        <!-- wp:heading {"level":3} --><h3 class="wp-block-heading">Energy</h3><!-- /wp:heading -->
        <!-- wp:list --><ul class="wp-block-list"><li>100% renewable electricity tariff</li><li>LED lighting on occupancy sensors</li><li>Heat-pump HVAC throughout</li><li>Solar on the roof (2026)</li></ul><!-- /wp:list -->
        </div><!-- /wp:column -->

        <!-- wp:column --><div class="wp-block-column">
        <!-- wp:heading {"level":3} --><h3 class="wp-block-heading">Waste</h3><!-- /wp:heading -->
        <!-- wp:list --><ul class="wp-block-list"><li>No single-use cups, bottles, or cutlery</li><li>Composting on every floor</li><li>Furniture refurbished on rotation</li><li>Charity drop-off for member offcuts</li></ul><!-- /wp:list -->
        </div><!-- /wp:column -->

        <!-- wp:column --><div class="wp-block-column">
        <!-- wp:heading {"level":3} --><h3 class="wp-block-heading">People</h3><!-- /wp:heading -->
        <!-- wp:list --><ul class="wp-block-list"><li>Living wage employer, certified</li><li>Local hiring across hospitality &amp; ops</li><li>Mental-health first-aiders on each floor</li><li>Quarterly community fund (see below)</li></ul><!-- /wp:list -->
        </div><!-- /wp:column -->
        </div>
        <!-- /wp:columns -->

        """)
        + heading("The community fund")
        + para(
            "Every quarter we take 1% of revenue and grant it to neighbourhood projects nominated by our members. The last round funded a youth coding club, a parks cleanup crew, and a tiny bookshop's new awning.",
            align="center",
        )
        + para(
            'See the <a href="/journal/">journal</a> for grant write-ups and how to nominate.',
            align="center",
        )
        + heading("Honest about what's hard")
        + para(
            "We have a long way to go on supply chain transparency, on Scope 3 emissions, and on access pricing. The annual impact report — published every January — keeps us honest about where we missed the target and what we're trying next."
        )
    )
    return head + body


def faq_html(M):
    head = cover(M["focus"], heading="Frequently asked", dim=50, min_height=300)
    qs = [
        ("Do I need to commit to a contract?",
         "No. Monthly memberships roll month to month, and you can pause or cancel any time before the next renewal. Private Office contracts run quarterly with rolling renewals after that."),
        ("How does meeting-room time work?",
         "Each membership tier includes a monthly bucket of meeting-room hours (4 on Hot Desk, 8 on Dedicated Desk, unlimited on Private Office). Extra hours are billed at the published rate. Hours don't roll over."),
        ("Are guest passes included?",
         "Dedicated Desk and Private Office include guest passes. Hot Desk members can buy single guest day passes at $20 each."),
        ("Can I receive mail and packages?",
         "Yes — Dedicated Desk and Private Office include a mail address and package handling. Front desk holds packages for up to seven days."),
        ("What's the Wi-Fi like?",
         "1 Gbps fibre, with member, guest, and IoT networks segmented. We test from the basement and the rooftop weekly. There's a backup LTE link if the fibre ever blinks."),
        ("Are there phone booths?",
         "On every floor. Bookable through the member app for up to two hours; first-come if you just need a quick call."),
        ("Is the space accessible?",
         "Step-free entry, with a lift to every floor including the rooftop. Accessible bathrooms on each level. Tell us your needs in advance and we'll prep the right desk and route."),
        ("Can I bring my dog?",
         "Pet-friendly Fridays. Otherwise, only registered assistance dogs."),
        ("Do you do day passes for non-members?",
         "Yes — buy a $25 day pass at any reception. Or come for a free tour and we'll throw one in."),
    ]
    body = ""
    for q, a in qs:
        body += textwrap.dedent(f"""\
        <!-- wp:heading {{"level":3}} --><h3 class="wp-block-heading">{q}</h3><!-- /wp:heading -->
        <!-- wp:paragraph --><p>{a}</p><!-- /wp:paragraph -->

        """)
    body += para('Still curious? <a href="/contact/">Just ask us</a>.', align="center")
    return head + body


def about_html(M):
    head = cover(M["lounge"], heading="About wpcrhub", dim=50, min_height=380)
    return head + textwrap.dedent("""\
    """) + para(
        "wpcrhub started in 2022 as one floor above a bakery, with a kettle, eight desks, and a lot of long evenings. Three years and one renovation later, we host more than 200 members across three floors, a rooftop terrace, and a wellness studio whose Tuesday yoga class has become a small local fixture."
    ) + heading("What we believe", align="left") + textwrap.dedent("""\
    <!-- wp:list -->
    <ul class="wp-block-list"><li><strong>The room shapes the work.</strong> Acoustics, lighting, and chairs decide whether you have a good day or a fine one.</li><li><strong>Community is built one Tuesday at a time.</strong> Lunches, talks, drinks — small repeatable rituals beat one big launch party.</li><li><strong>Hospitality is a profession.</strong> Our front-of-house team is paid like one, trained like one, and listened to like one.</li><li><strong>Less is more.</strong> Fewer membership tiers, fewer add-ons, fewer surprises.</li></ul>
    <!-- /wp:list -->

    """) + heading("Find us") + para(
        '14 Maker Street, 2nd Floor<br/>Open weekdays 8am–8pm; members 24/7<br/><a href="mailto:hello@wpcrhub.example">hello@wpcrhub.example</a>',
        align="center",
    )


def contact_html(M):
    head = cover(M["lounge"], heading="Get in touch", dim=50, min_height=320)
    return head + textwrap.dedent("""\
    <!-- wp:columns {"align":"wide"} -->
    <div class="wp-block-columns alignwide">
    <!-- wp:column --><div class="wp-block-column">
    <!-- wp:heading {"level":3} --><h3 class="wp-block-heading">Visit</h3><!-- /wp:heading -->
    <!-- wp:paragraph --><p>14 Maker Street, 2nd Floor</p><!-- /wp:paragraph -->
    </div><!-- /wp:column -->

    <!-- wp:column --><div class="wp-block-column">
    <!-- wp:heading {"level":3} --><h3 class="wp-block-heading">Talk to us</h3><!-- /wp:heading -->
    <!-- wp:paragraph --><p><a href="mailto:hello@wpcrhub.example">hello@wpcrhub.example</a><br/>+1 (555) 014-2025<br/><a href="https://twitter.com/wpcrhub">@wpcrhub</a></p><!-- /wp:paragraph -->
    </div><!-- /wp:column -->

    <!-- wp:column --><div class="wp-block-column">
    <!-- wp:heading {"level":3} --><h3 class="wp-block-heading">Tours</h3><!-- /wp:heading -->
    <!-- wp:paragraph --><p>Tours every weekday at 11am and 4pm.<br/>Email or just walk in — we'll save you a desk and brew you a coffee.</p><!-- /wp:paragraph -->
    </div><!-- /wp:column -->
    </div>
    <!-- /wp:columns -->

    """) + heading("Press &amp; partnerships") + para(
        "Press: <a href=\"mailto:press@wpcrhub.example\">press@wpcrhub.example</a><br/>Partnerships: <a href=\"mailto:partners@wpcrhub.example\">partners@wpcrhub.example</a>",
        align="center",
    )


# ---------- post bodies ----------
def post_5tips_html(M):
    img = M["hotdesk"]
    return textwrap.dedent(f"""\
    <!-- wp:image {{"id":{img['id']},"sizeSlug":"large"}} -->
    <figure class="wp-block-image size-large"><img src="{img['url']}" alt="" class="wp-image-{img['id']}"/></figure>
    <!-- /wp:image -->

    """) + para(
        "Tours are short, sales pages are confident, and the espresso always tastes better when someone is showing you around. Here's what we'd actually ask before signing up to anywhere — including ourselves."
    ) + heading("1. Sit at a real desk for an hour", level=2, align="left") + para(
        "Most spaces will let you trial a day. Take the offer. Pay attention to the noise floor at 11am, the temperature at 3pm, and whether the chair makes you fidget. Tours don't surface any of that."
    ) + heading("2. Ask about the meeting-room math", level=2, align="left") + para(
        "Included hours per month, peak-time availability, whether hours roll over, and whether the booking app works on the phone you actually own. The number on the brochure is the easy part."
    ) + heading("3. Listen to the noise floor", level=2, align="left") + para(
        "Open plans look great in photos and sound like airports at 3pm. Phone booths on every floor are non-negotiable. Walk in unannounced at 11am on a Tuesday and listen."
    ) + heading("4. Run the Wi-Fi like you'll use it", level=2, align="left") + para(
        "Speed test, but also: upload a chunky file, hop on a video call, walk to the rooftop, walk back. Ask about backup connectivity and whether networks are segmented. The honest answer matters."
    ) + heading("5. Meet a member, not just the host", level=2, align="left") + para(
        "The host is paid to be friendly. A random member at the espresso bar will tell you what life is actually like at 6pm on a Tuesday. Buy them a coffee. They'll tell you the truth."
    ) + para(
        '<em>Want to test these against us? <a href="/contact/">Drop in for a free day pass.</a></em>'
    )


def post_spotlight_html(M):
    img = M["members"]
    return textwrap.dedent(f"""\
    <!-- wp:image {{"id":{img['id']},"sizeSlug":"large"}} -->
    <figure class="wp-block-image size-large"><img src="{img['url']}" alt="" class="wp-image-{img['id']}"/></figure>
    <!-- /wp:image -->

    """) + para(
        "Mira and Ade run an independent design studio out of our second floor. They have four employees, two awards, and a coffee tab we have politely stopped trying to print."
    ) + heading("Why co-working?", level=2, align="left") + para(
        '"Working from home was lonely. Working from cafés was loud. Here we get the best of both — and the kind of small-talk that turns into actual collaborations."'
    ) + heading("A typical day", level=2, align="left") + textwrap.dedent("""\
    <!-- wp:list --><ul class="wp-block-list"><li>9:00 — Standup at the corner table</li><li>10:30 — Client call from a phone booth</li><li>1:00 — Lunch &amp; learn in the lounge</li><li>3:00 — Heads-down design block</li><li>5:30 — Drinks on the roof, sometimes</li></ul><!-- /wp:list -->

    """) + heading("Their advice for moving in", level=2, align="left") + para(
        '"Take three weeks before you decide where you want to sit. The right corner finds you."'
    ) + para(
        'Mira and Ade are in every Tuesday and Thursday — say hi. <em>Want to be featured? <a href="mailto:hello@wpcrhub.example">Drop us a note.</a></em>'
    )


# ---------- nav ----------
def build_nav_content(pages: dict[str, int]) -> str:
    items = [
        ("Membership",    pages["membership"]),
        ("Meeting Rooms", pages["meeting"]),
        ("Events",        pages["events"]),
        ("Journal",       pages["journal"]),
        ("Positive Impact", pages["impact"]),
        ("About",         pages["about"]),
        ("Contact",       pages["contact"]),
    ]
    blocks = []
    for name, pid in items:
        blocks.append(
            f'<!-- wp:navigation-link {{"label":"{name}","type":"page","id":{pid},'
            f'"url":"https://{SITE_HOST}/?page_id={pid}","kind":"post-type","isTopLevelLink":true}} /-->'
        )
    return "\n".join(blocks)


# ---------- main ----------
def main() -> None:
    print("\n[1] uploading 4 new images")
    extra = upload_extras()

    # Combined media dict (existing + new)
    M = {m["key"]: m for m in SEED["media"]}
    M.update(extra)

    print("\n[2] rewriting Home")
    update_post(SEED["home"]["id"],
                title="Workspaces for the sharpest hours of your day",
                content=home_html(M),
                excerpt="Day passes, dedicated desks, and private offices designed by people who use them.",
                slug="home")
    print("  + home updated")

    print("\n[3] rewriting About")
    update_post(SEED["about"]["id"],
                title="About wpcrhub",
                content=about_html(M),
                slug="about")
    print("  + about updated")

    print("\n[4] rewriting Membership")
    update_post(STRUCT["pages_added"]["Membership"],
                title="Membership",
                content=membership_html(M),
                excerpt="Day Pass, Weekend Pass, Hot Desk, Dedicated Desk, Private Office. Pick the one that fits this season of your work.",
                slug="membership")
    print("  + membership updated")

    print("\n[5] rewriting Amenities → Workspace")
    update_post(STRUCT["pages_added"]["Amenities"],
                title="Workspace",
                content=amenities_html(M),
                slug="workspace")
    print("  + amenities updated (slug=workspace)")

    print("\n[6] rewriting Events → Event Space")
    update_post(STRUCT["pages_added"]["Events"],
                title="Event Space",
                content=event_html(M),
                slug="events")
    print("  + events updated")

    print("\n[7] rewriting Contact")
    update_post(STRUCT["pages_added"]["Contact"],
                title="Contact",
                content=contact_html(M),
                slug="contact")
    print("  + contact updated")

    print("\n[8] renaming Blog → Journal")
    update_post(STRUCT["pages_added"]["Blog"],
                title="Journal",
                content="<!-- wp:paragraph --><p>Field notes from the wpcrhub community — member stories, tips, neighbourhood favourites, and whatever else seems worth writing down.</p><!-- /wp:paragraph -->",
                slug="journal")
    print("  + journal updated")

    print("\n[9] rewriting blog posts")
    update_post(SEED["post_5tips"]["id"],
                content=post_5tips_html(M),
                excerpt="Tours are short, sales pages are confident. Five questions we'd actually ask before signing up.")
    update_post(SEED["post_spotlight"]["id"],
                content=post_spotlight_html(M),
                excerpt="Mira and Ade on building an independent design studio out of our 2F.")

    print("\n[10] creating Meeting Rooms / Positive Impact / FAQ")
    meeting    = create_page(title="Meeting Rooms",   content=meeting_rooms_html(M),  slug="meeting-rooms",   featured_image=M["meetingroom"]["id"])
    impact     = create_page(title="Positive Impact", content=positive_impact_html(M), slug="positive-impact", featured_image=M["rooftop"]["id"])
    faq        = create_page(title="FAQ",             content=faq_html(M),             slug="faq",             featured_image=M["focus"]["id"])
    print(f"  + meeting   id={meeting['ID']}")
    print(f"  + impact    id={impact['ID']}")
    print(f"  + faq       id={faq['ID']}")

    pages_dict = {
        "membership": STRUCT["pages_added"]["Membership"],
        "meeting":    meeting["ID"],
        "events":     STRUCT["pages_added"]["Events"],
        "journal":    STRUCT["pages_added"]["Blog"],
        "impact":     impact["ID"],
        "about":      SEED["about"]["id"],
        "contact":    STRUCT["pages_added"]["Contact"],
    }

    print("\n[11] updating navigation")
    nav_post_id = STRUCT["wp_navigation"]
    update_post(nav_post_id,
                title="Primary",
                content=build_nav_content(pages_dict))
    print(f"  + wp_navigation {nav_post_id} updated")

    summary = {
        "new_media":   {k: v["id"] for k, v in extra.items()},
        "new_pages":   pages_dict,
        "faq_id":      faq["ID"],
    }
    (ROOT / ".seed-uncommon-result.json").write_text(json.dumps(summary, indent=2))
    print("\n=== summary ===")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
