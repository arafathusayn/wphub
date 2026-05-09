#!/usr/bin/env python3
"""Seed wpcrhub.wordpress.com with co-working landing page content via WP.com REST API.

Reads OAuth token from .wpcom-token, uploads stock images, then creates a
homepage plus a couple of supporting posts. All content is created as drafts.
"""
from __future__ import annotations

import json
import mimetypes
import pathlib
import sys
import tempfile
import textwrap
import uuid
import urllib.parse
import urllib.request
from urllib.error import HTTPError

ROOT = pathlib.Path(__file__).resolve().parent.parent
TOKEN = (ROOT / ".wpcom-token").read_text().strip()
APP   = json.loads((ROOT / ".wpcom-app.json").read_text())
SITE  = APP["site_id"]
API   = "https://public-api.wordpress.com/rest/v1.1"

# Six co-working / office Unsplash photos (Unsplash license: free to use).
IMAGES = [
    {
        "url":   "https://images.unsplash.com/photo-1497366216548-37526070297c?w=1920&q=80&auto=format&fit=crop",
        "title": "Open-plan co-working floor",
        "alt":   "Bright open-plan co-working space with rows of desks and large windows",
        "key":   "hero",
    },
    {
        "url":   "https://images.unsplash.com/photo-1556761175-b413da4baf72?w=1600&q=80&auto=format&fit=crop",
        "title": "Team collaborating at a meeting table",
        "alt":   "Four people working together around a wooden meeting table",
        "key":   "community",
    },
    {
        "url":   "https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=1600&q=80&auto=format&fit=crop",
        "title": "Hot desks with monitors",
        "alt":   "Hot-desk area with monitors, lamps, and ergonomic chairs",
        "key":   "hotdesk",
    },
    {
        "url":   "https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=1600&q=80&auto=format&fit=crop",
        "title": "Glass-walled meeting room",
        "alt":   "Modern glass-walled meeting room with conference table and screen",
        "key":   "meetingroom",
    },
    {
        "url":   "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=1600&q=80&auto=format&fit=crop",
        "title": "Coworkers laughing over laptops",
        "alt":   "Two coworkers smiling while looking at a laptop together",
        "key":   "members",
    },
    {
        "url":   "https://images.unsplash.com/photo-1517502884422-41eaead166d4?w=1600&q=80&auto=format&fit=crop",
        "title": "Lounge and cafe area",
        "alt":   "Cozy cafe lounge with sofas, coffee bar, and warm lighting",
        "key":   "lounge",
    },
]


def api(method: str, path: str, *, data=None, query=None) -> dict:
    url = f"{API}{path}"
    if query:
        url += "?" + urllib.parse.urlencode(query)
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
        sys.stderr.write(f"\n!! {method} {url}\n{e.read().decode('utf-8', 'replace')}\n")
        raise


def _download(url: str, dest: pathlib.Path) -> None:
    req = urllib.request.Request(url, headers={"User-Agent": "wpcrhub-seeder/1.0"})
    with urllib.request.urlopen(req) as r, dest.open("wb") as f:
        while chunk := r.read(64 * 1024):
            f.write(chunk)


def _multipart_post(path: str, fields: list[tuple[str, str]], files: list[tuple[str, pathlib.Path, str]]) -> dict:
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

    url = f"{API}{path}"
    req = urllib.request.Request(url, data=bytes(body), method="POST", headers={
        "Authorization": f"Bearer {TOKEN}",
        "Content-Type":  f"multipart/form-data; boundary={boundary}",
    })
    try:
        with urllib.request.urlopen(req) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except HTTPError as e:
        sys.stderr.write(f"\n!! POST {url}\n{e.read().decode('utf-8', 'replace')}\n")
        raise


def upload_media() -> dict[str, dict]:
    """Download stock images to a temp dir, then upload as multipart."""
    print(f"Downloading {len(IMAGES)} images...")
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="wpcrhub-seed-"))
    files: list[tuple[str, pathlib.Path, str]] = []
    fields: list[tuple[str, str]] = []
    for i, img in enumerate(IMAGES):
        local = tmp / f"{img['key']}.jpg"
        _download(img["url"], local)
        size = local.stat().st_size
        print(f"  - {img['key']}: {size:,} bytes")
        files.append(("media[]", local, "image/jpeg"))
        fields.append((f"attrs[{i}][title]",   img["title"]))
        fields.append((f"attrs[{i}][alt]",     img["alt"]))
        fields.append((f"attrs[{i}][caption]", ""))

    print("Uploading...")
    resp = _multipart_post(f"/sites/{SITE}/media/new", fields, files)

    out: dict[str, dict] = {}
    media = resp.get("media", [])
    errors = resp.get("errors") or []
    if errors:
        print(f"  ! errors: {errors}")
    for idx, m in enumerate(media):
        key = IMAGES[idx]["key"]
        out[key] = {"id": m["ID"], "url": m["URL"], "title": m.get("title", "")}
        print(f"  + {key}: id={m['ID']}  {m['URL']}")
    if len(out) != len(IMAGES):
        print(f"  ! expected {len(IMAGES)} uploads, got {len(out)}")
    return out


def page_html(M: dict[str, dict]) -> str:
    """Gutenberg block markup for the landing page. Uses uploaded media IDs."""
    hero = M["hero"]; hd = M["hotdesk"]; mr = M["meetingroom"]
    co = M["community"]; mb = M["members"]; lg = M["lounge"]

    return textwrap.dedent(f"""\
    <!-- wp:cover {{"url":"{hero['url']}","id":{hero['id']},"dimRatio":60,"overlayColor":"black","minHeight":620,"align":"full","layout":{{"type":"constrained"}}}} -->
    <div class="wp-block-cover alignfull" style="min-height:620px"><span aria-hidden="true" class="wp-block-cover__background has-black-background-color has-background-dim-60 has-background-dim"></span><img class="wp-block-cover__image-background wp-image-{hero['id']}" alt="" src="{hero['url']}" data-object-fit="cover"/><div class="wp-block-cover__inner-container">
    <!-- wp:heading {{"textAlign":"center","level":1,"style":{{"typography":{{"fontSize":"clamp(2.4rem, 5vw, 4.2rem)","lineHeight":"1.1","fontWeight":"700"}}}},"textColor":"white"}} -->
    <h1 class="wp-block-heading has-text-align-center has-white-color has-text-color" style="font-size:clamp(2.4rem, 5vw, 4.2rem);font-weight:700;line-height:1.1">Work better, together.</h1>
    <!-- /wp:heading -->

    <!-- wp:paragraph {{"align":"center","textColor":"white","style":{{"typography":{{"fontSize":"1.2rem"}}}}}} -->
    <p class="has-text-align-center has-white-color has-text-color" style="font-size:1.2rem">Flexible desks, private offices, and meeting rooms in the heart of the city. Drop in for a day or build your team's home base — we keep the coffee on and the Wi-Fi fast.</p>
    <!-- /wp:paragraph -->

    <!-- wp:buttons {{"layout":{{"type":"flex","justifyContent":"center"}}}} -->
    <div class="wp-block-buttons">
    <!-- wp:button {{"backgroundColor":"white","textColor":"black","style":{{"border":{{"radius":"9999px"}}}}}} -->
    <div class="wp-block-button"><a class="wp-block-button__link has-black-color has-white-background-color has-text-color has-background wp-element-button" style="border-radius:9999px" href="#tour">Book a tour</a></div>
    <!-- /wp:button -->

    <!-- wp:button {{"textColor":"white","className":"is-style-outline","style":{{"border":{{"radius":"9999px","width":"1px"}}}}}} -->
    <div class="wp-block-button is-style-outline"><a class="wp-block-button__link has-white-color has-text-color wp-element-button" style="border-width:1px;border-radius:9999px" href="#pricing">See pricing</a></div>
    <!-- /wp:button -->
    </div>
    <!-- /wp:buttons -->
    </div></div>
    <!-- /wp:cover -->

    <!-- wp:group {{"align":"wide","style":{{"spacing":{{"padding":{{"top":"4rem","bottom":"2rem"}}}}}},"layout":{{"type":"constrained"}}}} -->
    <div class="wp-block-group alignwide" style="padding-top:4rem;padding-bottom:2rem">
    <!-- wp:heading {{"textAlign":"center","level":2}} -->
    <h2 class="wp-block-heading has-text-align-center">Built for focused work and serendipitous meetings</h2>
    <!-- /wp:heading -->

    <!-- wp:paragraph {{"align":"center"}} -->
    <p class="has-text-align-center">Three floors, sixty desks, four meeting rooms, and a rooftop terrace — designed by makers, for makers.</p>
    <!-- /wp:paragraph -->
    </div>
    <!-- /wp:group -->

    <!-- wp:columns {{"align":"wide"}} -->
    <div class="wp-block-columns alignwide">
    <!-- wp:column -->
    <div class="wp-block-column">
    <!-- wp:image {{"id":{hd['id']},"sizeSlug":"large","linkDestination":"none","style":{{"border":{{"radius":"12px"}}}}}} -->
    <figure class="wp-block-image size-large has-custom-border"><img src="{hd['url']}" alt="Hot-desk area" class="wp-image-{hd['id']}" style="border-radius:12px"/></figure>
    <!-- /wp:image -->
    <!-- wp:heading {{"level":3}} --><h3 class="wp-block-heading">Hot desks</h3><!-- /wp:heading -->
    <!-- wp:paragraph --><p>Grab any open desk, plug in, and go. 24/7 access for members; daily passes for visitors.</p><!-- /wp:paragraph -->
    </div>
    <!-- /wp:column -->

    <!-- wp:column -->
    <div class="wp-block-column">
    <!-- wp:image {{"id":{mr['id']},"sizeSlug":"large","linkDestination":"none","style":{{"border":{{"radius":"12px"}}}}}} -->
    <figure class="wp-block-image size-large has-custom-border"><img src="{mr['url']}" alt="Meeting room" class="wp-image-{mr['id']}" style="border-radius:12px"/></figure>
    <!-- /wp:image -->
    <!-- wp:heading {{"level":3}} --><h3 class="wp-block-heading">Meeting rooms</h3><!-- /wp:heading -->
    <!-- wp:paragraph --><p>Glass-walled rooms for 4–12 people, with screens, whiteboards, and one-tap video conferencing.</p><!-- /wp:paragraph -->
    </div>
    <!-- /wp:column -->

    <!-- wp:column -->
    <div class="wp-block-column">
    <!-- wp:image {{"id":{lg['id']},"sizeSlug":"large","linkDestination":"none","style":{{"border":{{"radius":"12px"}}}}}} -->
    <figure class="wp-block-image size-large has-custom-border"><img src="{lg['url']}" alt="Cafe lounge" class="wp-image-{lg['id']}" style="border-radius:12px"/></figure>
    <!-- /wp:image -->
    <!-- wp:heading {{"level":3}} --><h3 class="wp-block-heading">Cafe &amp; lounge</h3><!-- /wp:heading -->
    <!-- wp:paragraph --><p>Specialty coffee, fresh pastries, and a sofa-filled lounge to think, chat, or take a breather.</p><!-- /wp:paragraph -->
    </div>
    <!-- /wp:column -->
    </div>
    <!-- /wp:columns -->

    <!-- wp:group {{"align":"full","style":{{"spacing":{{"padding":{{"top":"5rem","bottom":"5rem"}}}},"color":{{"background":"#f6f4ef"}}}},"layout":{{"type":"constrained"}}}} -->
    <div class="wp-block-group alignfull has-background" style="background-color:#f6f4ef;padding-top:5rem;padding-bottom:5rem">
    <!-- wp:heading {{"textAlign":"center","level":2,"anchor":"pricing"}} -->
    <h2 class="wp-block-heading has-text-align-center" id="pricing">Membership that flexes with you</h2>
    <!-- /wp:heading -->

    <!-- wp:columns {{"align":"wide"}} -->
    <div class="wp-block-columns alignwide">
    <!-- wp:column {{"style":{{"color":{{"background":"#ffffff"}},"spacing":{{"padding":{{"top":"2rem","right":"2rem","bottom":"2rem","left":"2rem"}}}},"border":{{"radius":"16px"}}}}}} -->
    <div class="wp-block-column has-background" style="background-color:#ffffff;border-radius:16px;padding-top:2rem;padding-right:2rem;padding-bottom:2rem;padding-left:2rem">
    <!-- wp:heading {{"level":3}} --><h3 class="wp-block-heading">Day Pass</h3><!-- /wp:heading -->
    <!-- wp:paragraph {{"style":{{"typography":{{"fontSize":"2rem","fontWeight":"700"}}}}}} -->
    <p style="font-size:2rem;font-weight:700">$25 <span style="font-size:1rem;font-weight:400">/day</span></p>
    <!-- /wp:paragraph -->
    <!-- wp:list --><ul class="wp-block-list"><li>Any open desk, 8am–8pm</li><li>Wi-Fi, coffee, printing</li><li>1 meeting-room hour included</li></ul><!-- /wp:list -->
    </div>
    <!-- /wp:column -->

    <!-- wp:column {{"style":{{"color":{{"background":"#111111"}},"spacing":{{"padding":{{"top":"2rem","right":"2rem","bottom":"2rem","left":"2rem"}}}},"border":{{"radius":"16px"}}}},"textColor":"white"}} -->
    <div class="wp-block-column has-white-color has-text-color has-background" style="background-color:#111111;border-radius:16px;padding-top:2rem;padding-right:2rem;padding-bottom:2rem;padding-left:2rem">
    <!-- wp:heading {{"level":3,"textColor":"white"}} --><h3 class="wp-block-heading has-white-color has-text-color">Resident</h3><!-- /wp:heading -->
    <!-- wp:paragraph {{"style":{{"typography":{{"fontSize":"2rem","fontWeight":"700"}}}}}} -->
    <p style="font-size:2rem;font-weight:700">$349 <span style="font-size:1rem;font-weight:400">/month</span></p>
    <!-- /wp:paragraph -->
    <!-- wp:list --><ul class="wp-block-list"><li>Dedicated desk, 24/7 access</li><li>Mail handling &amp; locker</li><li>8 meeting-room hours / month</li><li>Guest passes</li></ul><!-- /wp:list -->
    </div>
    <!-- /wp:column -->

    <!-- wp:column {{"style":{{"color":{{"background":"#ffffff"}},"spacing":{{"padding":{{"top":"2rem","right":"2rem","bottom":"2rem","left":"2rem"}}}},"border":{{"radius":"16px"}}}}}} -->
    <div class="wp-block-column has-background" style="background-color:#ffffff;border-radius:16px;padding-top:2rem;padding-right:2rem;padding-bottom:2rem;padding-left:2rem">
    <!-- wp:heading {{"level":3}} --><h3 class="wp-block-heading">Team Suite</h3><!-- /wp:heading -->
    <!-- wp:paragraph {{"style":{{"typography":{{"fontSize":"2rem","fontWeight":"700"}}}}}} -->
    <p style="font-size:2rem;font-weight:700">From $1,800 <span style="font-size:1rem;font-weight:400">/month</span></p>
    <!-- /wp:paragraph -->
    <!-- wp:list --><ul class="wp-block-list"><li>Private office, 4–12 seats</li><li>Branded entry &amp; signage</li><li>Unlimited meeting-room access</li><li>Dedicated account manager</li></ul><!-- /wp:list -->
    </div>
    <!-- /wp:column -->
    </div>
    <!-- /wp:columns -->
    </div>
    <!-- /wp:group -->

    <!-- wp:media-text {{"align":"wide","mediaId":{co['id']},"mediaType":"image","mediaWidth":50,"style":{{"spacing":{{"padding":{{"top":"3rem","bottom":"3rem"}}}}}}}} -->
    <div class="wp-block-media-text alignwide is-stacked-on-mobile" style="padding-top:3rem;padding-bottom:3rem;grid-template-columns:50% auto"><figure class="wp-block-media-text__media"><img src="{co['url']}" alt="Members collaborating" class="wp-image-{co['id']} size-full"/></figure><div class="wp-block-media-text__content">
    <!-- wp:heading --><h2 class="wp-block-heading">A community, not a coffee shop</h2><!-- /wp:heading -->
    <!-- wp:paragraph --><p>Founders, freelancers, designers, and engineers — every Tuesday we host lunch &amp; learns, every Thursday it's drinks on the roof. Come for the desk, stay for the people.</p><!-- /wp:paragraph -->
    <!-- wp:buttons --><div class="wp-block-buttons"><!-- wp:button --><div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="#tour">Meet the members</a></div><!-- /wp:button --></div><!-- /wp:buttons -->
    </div></div>
    <!-- /wp:media-text -->

    <!-- wp:cover {{"url":"{mb['url']}","id":{mb['id']},"dimRatio":50,"overlayColor":"black","minHeight":420,"align":"full","layout":{{"type":"constrained"}}}} -->
    <div class="wp-block-cover alignfull" style="min-height:420px"><span aria-hidden="true" class="wp-block-cover__background has-black-background-color has-background-dim-50 has-background-dim"></span><img class="wp-block-cover__image-background wp-image-{mb['id']}" alt="" src="{mb['url']}" data-object-fit="cover"/><div class="wp-block-cover__inner-container">
    <!-- wp:heading {{"textAlign":"center","level":2,"textColor":"white","anchor":"tour"}} --><h2 class="wp-block-heading has-text-align-center has-white-color has-text-color" id="tour">Come see the space</h2><!-- /wp:heading -->
    <!-- wp:paragraph {{"align":"center","textColor":"white"}} --><p class="has-text-align-center has-white-color has-text-color">15-minute tours every weekday at 11am and 4pm. We'll save you a desk.</p><!-- /wp:paragraph -->
    <!-- wp:buttons {{"layout":{{"type":"flex","justifyContent":"center"}}}} --><div class="wp-block-buttons">
    <!-- wp:button {{"backgroundColor":"white","textColor":"black","style":{{"border":{{"radius":"9999px"}}}}}} -->
    <div class="wp-block-button"><a class="wp-block-button__link has-black-color has-white-background-color has-text-color has-background wp-element-button" style="border-radius:9999px" href="mailto:hello@wpcrhub.example">Book a tour</a></div>
    <!-- /wp:button -->
    </div><!-- /wp:buttons -->
    </div></div>
    <!-- /wp:cover -->
    """)


def post_html_5tips(M: dict[str, dict]) -> str:
    img = M["hotdesk"]
    return textwrap.dedent(f"""\
    <!-- wp:image {{"id":{img['id']},"sizeSlug":"large"}} -->
    <figure class="wp-block-image size-large"><img src="{img['url']}" alt="Hot-desk area" class="wp-image-{img['id']}"/></figure>
    <!-- /wp:image -->

    <!-- wp:paragraph --><p>Picking the right co-working space is less about the latte art and more about whether your day flows. Five things we'd ask if we were touring today.</p><!-- /wp:paragraph -->

    <!-- wp:heading {{"level":2}} --><h2 class="wp-block-heading">1. Sit at a desk for an hour before signing</h2><!-- /wp:heading -->
    <!-- wp:paragraph --><p>Tours are short. Real work isn't. Most spaces will let you trial a day — take the offer.</p><!-- /wp:paragraph -->

    <!-- wp:heading {{"level":2}} --><h2 class="wp-block-heading">2. Ask about the meeting-room math</h2><!-- /wp:heading -->
    <!-- wp:paragraph --><p>Included hours, peak-time availability, and whether the booking app actually works on your phone.</p><!-- /wp:paragraph -->

    <!-- wp:heading {{"level":2}} --><h2 class="wp-block-heading">3. Listen to the noise floor</h2><!-- /wp:heading -->
    <!-- wp:paragraph --><p>Open plans look great in photos and sound like airports at 3pm. Phone booths are non-negotiable.</p><!-- /wp:paragraph -->

    <!-- wp:heading {{"level":2}} --><h2 class="wp-block-heading">4. Test the Wi-Fi while you're there</h2><!-- /wp:heading -->
    <!-- wp:paragraph --><p>Run a real upload, not just a speed test. Ask whether the network is segmented and how guest access works.</p><!-- /wp:paragraph -->

    <!-- wp:heading {{"level":2}} --><h2 class="wp-block-heading">5. Meet a member, not just the host</h2><!-- /wp:heading -->
    <!-- wp:paragraph --><p>The host is paid to be friendly. A random member at the espresso bar will tell you what life is actually like at 6pm on a Tuesday.</p><!-- /wp:paragraph -->
    """)


def post_html_spotlight(M: dict[str, dict]) -> str:
    img = M["members"]
    return textwrap.dedent(f"""\
    <!-- wp:image {{"id":{img['id']},"sizeSlug":"large"}} -->
    <figure class="wp-block-image size-large"><img src="{img['url']}" alt="Coworkers at a laptop" class="wp-image-{img['id']}"/></figure>
    <!-- /wp:image -->

    <!-- wp:paragraph --><p>This month we're hanging out with <strong>Mira and Ade</strong>, who launched their independent design studio out of a corner of our second floor eight months ago. They now have four employees, two awards, and a coffee tab we can't print.</p><!-- /wp:paragraph -->

    <!-- wp:heading {{"level":2}} --><h2 class="wp-block-heading">Why co-working?</h2><!-- /wp:heading -->
    <!-- wp:paragraph --><p>"Working from home was lonely. Working from a cafe was loud. Here we get the best of both — and the kind of small-talk that turns into actual collaborations."</p><!-- /wp:paragraph -->

    <!-- wp:heading {{"level":2}} --><h2 class="wp-block-heading">A typical day</h2><!-- /wp:heading -->
    <!-- wp:list --><ul class="wp-block-list"><li>9:00 — Standup at the corner table</li><li>10:30 — Client call from a phone booth</li><li>1:00 — Lunch &amp; learn in the lounge</li><li>3:00 — Heads-down design block</li><li>5:30 — Drinks on the roof, sometimes</li></ul><!-- /wp:list -->

    <!-- wp:paragraph --><p>If you want to swap notes with Mira and Ade, they're in every Tuesday and Thursday — say hi.</p><!-- /wp:paragraph -->
    """)


def about_html(M: dict[str, dict]) -> str:
    img = M["lounge"]
    return textwrap.dedent(f"""\
    <!-- wp:cover {{"url":"{img['url']}","id":{img['id']},"dimRatio":40,"minHeight":380,"align":"full","layout":{{"type":"constrained"}}}} -->
    <div class="wp-block-cover alignfull" style="min-height:380px"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-40 has-background-dim"></span><img class="wp-block-cover__image-background wp-image-{img['id']}" alt="" src="{img['url']}" data-object-fit="cover"/><div class="wp-block-cover__inner-container">
    <!-- wp:heading {{"textAlign":"center","textColor":"white"}} --><h2 class="wp-block-heading has-text-align-center has-white-color has-text-color">About wpcrhub</h2><!-- /wp:heading -->
    </div></div>
    <!-- /wp:cover -->

    <!-- wp:paragraph --><p>wpcrhub started in 2022 as a single floor above a bakery. Three years and one renovation later, we host more than 200 members across three floors and a rooftop terrace.</p><!-- /wp:paragraph -->
    <!-- wp:paragraph --><p>We believe the best work happens when smart people share a room — so we built one that's quiet enough to think in, friendly enough to chat in, and small enough that you'll know everyone's first name by your second week.</p><!-- /wp:paragraph -->

    <!-- wp:heading {{"level":3}} --><h3 class="wp-block-heading">Find us</h3><!-- /wp:heading -->
    <!-- wp:paragraph --><p>14 Maker Street, 2nd Floor<br/>Open weekdays 8am–8pm; members 24/7<br/><a href="mailto:hello@wpcrhub.example">hello@wpcrhub.example</a></p><!-- /wp:paragraph -->
    """)


def create_post(*, kind: str, title: str, content: str, featured_id: int | None, status: str = "draft") -> dict:
    data: list[tuple[str, str]] = [
        ("title", title),
        ("content", content),
        ("status", status),
        ("type", kind),
    ]
    if featured_id is not None:
        data.append(("featured_image", str(featured_id)))
    return api("POST", f"/sites/{SITE}/posts/new", data=data)


def main() -> None:
    M = upload_media()
    if not M:
        sys.exit("No media uploaded; aborting.")

    print("\nCreating landing page...")
    home = create_post(
        kind="page",
        title="Work better, together — wpcrhub",
        content=page_html(M),
        featured_id=M["hero"]["id"],
    )
    print(f"  + page id={home['ID']} edit={home.get('URL')}")

    print("Creating About page...")
    about = create_post(
        kind="page",
        title="About wpcrhub",
        content=about_html(M),
        featured_id=M["lounge"]["id"],
    )
    print(f"  + page id={about['ID']} edit={about.get('URL')}")

    print("Creating blog post 1...")
    p1 = create_post(
        kind="post",
        title="5 things to ask before signing up to a co-working space",
        content=post_html_5tips(M),
        featured_id=M["hotdesk"]["id"],
    )
    print(f"  + post id={p1['ID']} edit={p1.get('URL')}")

    print("Creating blog post 2...")
    p2 = create_post(
        kind="post",
        title="Member spotlight: Mira & Ade, design studio in residence",
        content=post_html_spotlight(M),
        featured_id=M["members"]["id"],
    )
    print(f"  + post id={p2['ID']} edit={p2.get('URL')}")

    site_host = APP["site_url"]
    def admin_edit(id_): return f"https://wordpress.com/page/{site_host}/{id_}"
    def admin_edit_post(id_): return f"https://wordpress.com/post/{site_host}/{id_}"

    summary = {
        "media":   [{"key": k, "id": v["id"], "url": v["url"]} for k, v in M.items()],
        "home":    {"id": home["ID"],  "edit": admin_edit(home["ID"]),    "preview": home.get("URL")},
        "about":   {"id": about["ID"], "edit": admin_edit(about["ID"]),   "preview": about.get("URL")},
        "post_5tips":     {"id": p1["ID"], "edit": admin_edit_post(p1["ID"]), "preview": p1.get("URL")},
        "post_spotlight": {"id": p2["ID"], "edit": admin_edit_post(p2["ID"]), "preview": p2.get("URL")},
    }
    (ROOT / ".seed-result.json").write_text(json.dumps(summary, indent=2))
    print("\n=== summary written to .seed-result.json ===")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
