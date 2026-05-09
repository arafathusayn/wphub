#!/usr/bin/env python3
"""Seed taxonomy, supplemental pages, settings, and a primary menu.

Reads .seed-result.json from the previous run for media + post/page IDs.
Idempotent-ish: looks up existing categories/tags by slug before creating.
"""
from __future__ import annotations

import json
import pathlib
import sys
import textwrap
import urllib.parse
import urllib.request
from urllib.error import HTTPError

ROOT = pathlib.Path(__file__).resolve().parent.parent
TOKEN = (ROOT / ".wpcom-token").read_text().strip()
APP   = json.loads((ROOT / ".wpcom-app.json").read_text())
SEED  = json.loads((ROOT / ".seed-result.json").read_text())
SITE  = APP["site_id"]
SITE_HOST = APP["site_url"]
BASE  = "https://public-api.wordpress.com/rest"


def api(method: str, path: str, *, version: str = "v1.1", data=None, query=None) -> dict:
    url = f"{BASE}/{version}{path}"
    if query:
        url += "?" + urllib.parse.urlencode(query)
    body = None
    headers = {"Authorization": f"Bearer {TOKEN}"}
    if data is not None:
        if isinstance(data, dict) or isinstance(data, list):
            # JSON body when value contains lists/dicts (e.g. menu items)
            if any(isinstance(v, (list, dict)) for _, v in (data.items() if isinstance(data, dict) else data)):
                body = json.dumps(dict(data) if isinstance(data, list) else data).encode("utf-8")
                headers["Content-Type"] = "application/json"
            else:
                body = urllib.parse.urlencode(data, doseq=True).encode("utf-8")
                headers["Content-Type"] = "application/x-www-form-urlencoded"
        else:
            body = data
    req = urllib.request.Request(url, data=body, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except HTTPError as e:
        sys.stderr.write(f"\n!! {method} {url}\n{e.read().decode('utf-8','replace')}\n")
        raise


CATEGORIES = [
    {"name": "Co-working Tips",  "slug": "coworking-tips",   "description": "Practical advice for choosing and getting the most out of a co-working space."},
    {"name": "Member Spotlights","slug": "member-spotlights","description": "Stories from the people building things at wpcrhub."},
    {"name": "Events & Community","slug":"events",          "description": "Lunches, lightning talks, drinks, and everything in between."},
    {"name": "Workspace Design", "slug": "design",           "description": "How the space is built — and why."},
    {"name": "News & Updates",   "slug": "news",             "description": "What's new at wpcrhub."},
]

TAGS = [
    "guides", "hot-desks", "meeting-rooms", "members",
    "community", "productivity", "remote-work", "amenities",
]


def ensure_categories() -> dict[str, int]:
    """Return {slug: id}. Reuse existing if slug matches."""
    existing = api("GET", f"/sites/{SITE}/categories")
    by_slug = {c["slug"]: c["ID"] for c in existing.get("categories", [])}
    out = {}
    for c in CATEGORIES:
        if c["slug"] in by_slug:
            out[c["slug"]] = by_slug[c["slug"]]
            print(f"  = category exists: {c['slug']} (id={by_slug[c['slug']]})")
            continue
        resp = api("POST", f"/sites/{SITE}/categories/new", data={
            "name": c["name"], "slug": c["slug"], "description": c["description"],
        })
        out[c["slug"]] = resp["ID"]
        print(f"  + category: {c['slug']} (id={resp['ID']})")
    return out


def ensure_tags() -> dict[str, int]:
    existing = api("GET", f"/sites/{SITE}/tags")
    by_slug = {t["slug"]: t["ID"] for t in existing.get("tags", [])}
    out = {}
    for slug in TAGS:
        if slug in by_slug:
            out[slug] = by_slug[slug]
            continue
        resp = api("POST", f"/sites/{SITE}/tags/new", data={"name": slug.replace("-", " "), "slug": slug})
        out[slug] = resp["ID"]
        print(f"  + tag: {slug} (id={resp['ID']})")
    return out


def assign_post_terms(cats: dict[str, int], tags: dict[str, int]) -> None:
    """Categorise the two seeded blog posts."""
    p_tips = SEED["post_5tips"]["id"]
    p_spot = SEED["post_spotlight"]["id"]

    # WP.com posts/$id POST accepts categories + tags as comma-sep slugs
    api("POST", f"/sites/{SITE}/posts/{p_tips}", data={
        "categories": "coworking-tips",
        "tags":       "guides,hot-desks,meeting-rooms,productivity",
    })
    print(f"  + post {p_tips} → coworking-tips")

    api("POST", f"/sites/{SITE}/posts/{p_spot}", data={
        "categories": "member-spotlights",
        "tags":       "members,community",
    })
    print(f"  + post {p_spot} → member-spotlights")


def create_supplemental_pages() -> dict[str, int]:
    """Create Membership, Amenities, Events, Contact, Blog (placeholder for posts page).
    Publishes them so the menu can resolve. Home/About are already drafts;
    we'll publish those too at the end so the static front page works."""
    M = {m["key"]: m for m in SEED["media"]}

    pages: list[tuple[str, str, str | None]] = [
        ("Membership",
         _membership_html(M),
         "members"),
        ("Amenities",
         _amenities_html(M),
         "hotdesk"),
        ("Events",
         _events_html(M),
         "community"),
        ("Contact",
         _contact_html(M),
         "lounge"),
        ("Blog",
         "<!-- wp:paragraph --><p>Stories, tips, and news from the wpcrhub community.</p><!-- /wp:paragraph -->",
         None),
    ]

    out: dict[str, int] = {}
    for title, content, feat_key in pages:
        body = {
            "title":   title,
            "content": content,
            "type":    "page",
            "status":  "publish",
        }
        if feat_key:
            body["featured_image"] = str(M[feat_key]["id"])
        resp = api("POST", f"/sites/{SITE}/posts/new", data=body)
        out[title] = resp["ID"]
        print(f"  + page: {title} (id={resp['ID']})")
    return out


def publish_existing_pages_and_posts() -> None:
    for key in ("home", "about", "post_5tips", "post_spotlight"):
        pid = SEED[key]["id"]
        api("POST", f"/sites/{SITE}/posts/{pid}", data={"status": "publish"})
        print(f"  + published {key} (id={pid})")


def set_front_page(home_id: int, blog_id: int) -> None:
    resp = api("POST", f"/sites/{SITE}/settings", version="v1.4", data={
        "show_on_front":  "page",
        "page_on_front":  str(home_id),
        "page_for_posts": str(blog_id),
        "blogname":        "wpcrhub",
        "blogdescription": "Co-working in the heart of the city.",
    })
    updated = resp.get("updated") if isinstance(resp, dict) else None
    print(f"  + front=page {home_id}, blog page {blog_id}; updated={updated}")


def build_menu(home_id: int, page_ids: dict[str, int], extra: dict[str, int]) -> int | None:
    """Try classic-menu API. Returns menu_id or None on failure."""
    items = [
        {"name": "Home",       "type": "page", "type_family": "post_type", "content_id": home_id},
        {"name": "Membership", "type": "page", "type_family": "post_type", "content_id": page_ids["Membership"]},
        {"name": "Amenities",  "type": "page", "type_family": "post_type", "content_id": page_ids["Amenities"]},
        {"name": "Events",     "type": "page", "type_family": "post_type", "content_id": page_ids["Events"]},
        {"name": "Blog",       "type": "page", "type_family": "post_type", "content_id": page_ids["Blog"]},
        {"name": "About",      "type": "page", "type_family": "post_type", "content_id": extra["about"]},
        {"name": "Contact",    "type": "page", "type_family": "post_type", "content_id": page_ids["Contact"]},
    ]
    try:
        resp = api("POST", f"/sites/{SITE}/menus/new", data={"name": "Primary"})
        menu_id = resp["id"]
        api("POST", f"/sites/{SITE}/menus/{menu_id}", data={
            "name":      "Primary",
            "items":     items,
            "locations": ["primary"],
        })
        print(f"  + classic menu created (id={menu_id})")
        return menu_id
    except HTTPError as e:
        print(f"  ! classic menu failed: {e}")
        return None


def build_block_navigation(home_id: int, page_ids: dict[str, int], extra: dict[str, int]) -> int | None:
    """Create a wp_navigation post for block themes (Assembler is one).
    The user can then assign it in the Site Editor → Header block.
    """
    items = [
        ("Membership", page_ids["Membership"]),
        ("Amenities",  page_ids["Amenities"]),
        ("Events",     page_ids["Events"]),
        ("Blog",       page_ids["Blog"]),
        ("About",      extra["about"]),
        ("Contact",    page_ids["Contact"]),
    ]
    blocks = []
    for name, pid in items:
        blocks.append(
            f'<!-- wp:navigation-link {{"label":"{name}","type":"page","id":{pid},'
            f'"url":"https://{SITE_HOST}/?page_id={pid}","kind":"post-type","isTopLevelLink":true}} /-->'
        )
    content = "\n".join(blocks)

    try:
        resp = api("POST", f"/sites/{SITE}/posts/new", data={
            "title":   "Primary",
            "content": content,
            "type":    "wp_navigation",
            "status":  "publish",
        })
        print(f"  + wp_navigation post created (id={resp['ID']})")
        return resp["ID"]
    except HTTPError as e:
        print(f"  ! wp_navigation create failed: {e}")
        return None


# ---------- page bodies ----------

def _membership_html(M):
    img = M["members"]
    return textwrap.dedent(f"""\
    <!-- wp:cover {{"url":"{img['url']}","id":{img['id']},"dimRatio":50,"minHeight":320,"align":"full","layout":{{"type":"constrained"}}}} -->
    <div class="wp-block-cover alignfull" style="min-height:320px"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-50 has-background-dim"></span><img class="wp-block-cover__image-background wp-image-{img['id']}" alt="" src="{img['url']}" data-object-fit="cover"/><div class="wp-block-cover__inner-container">
    <!-- wp:heading {{"textAlign":"center","textColor":"white"}} --><h2 class="wp-block-heading has-text-align-center has-white-color has-text-color">Membership</h2><!-- /wp:heading -->
    </div></div>
    <!-- /wp:cover -->

    <!-- wp:paragraph --><p>Pick the plan that fits how you work today. Upgrade, downgrade, or pause any time — no annual contracts, no setup fees.</p><!-- /wp:paragraph -->

    <!-- wp:columns {{"align":"wide"}} -->
    <div class="wp-block-columns alignwide">
    <!-- wp:column --><div class="wp-block-column">
    <!-- wp:heading {{"level":3}} --><h3 class="wp-block-heading">Day Pass — $25/day</h3><!-- /wp:heading -->
    <!-- wp:list --><ul class="wp-block-list"><li>Any open desk, 8am–8pm</li><li>Wi-Fi, coffee, printing</li><li>1 meeting-room hour</li><li>Pay as you go</li></ul><!-- /wp:list -->
    </div><!-- /wp:column -->

    <!-- wp:column --><div class="wp-block-column">
    <!-- wp:heading {{"level":3}} --><h3 class="wp-block-heading">Flex — $179/month</h3><!-- /wp:heading -->
    <!-- wp:list --><ul class="wp-block-list"><li>10 days/month, any desk</li><li>4 meeting-room hours</li><li>Mail handling</li><li>Member events</li></ul><!-- /wp:list -->
    </div><!-- /wp:column -->

    <!-- wp:column --><div class="wp-block-column">
    <!-- wp:heading {{"level":3}} --><h3 class="wp-block-heading">Resident — $349/month</h3><!-- /wp:heading -->
    <!-- wp:list --><ul class="wp-block-list"><li>Dedicated desk, 24/7</li><li>8 meeting-room hours</li><li>Locker &amp; mail</li><li>Guest passes (4/month)</li></ul><!-- /wp:list -->
    </div><!-- /wp:column -->

    <!-- wp:column --><div class="wp-block-column">
    <!-- wp:heading {{"level":3}} --><h3 class="wp-block-heading">Team Suite — from $1,800</h3><!-- /wp:heading -->
    <!-- wp:list --><ul class="wp-block-list"><li>Private office, 4–12 seats</li><li>Branded entry &amp; signage</li><li>Unlimited meeting rooms</li><li>Account manager</li></ul><!-- /wp:list -->
    </div><!-- /wp:column -->
    </div>
    <!-- /wp:columns -->

    <!-- wp:paragraph --><p>Not sure which plan fits? <a href="/contact/">Talk to our community team</a> — we'll match you to the right one in five minutes.</p><!-- /wp:paragraph -->
    """)


def _amenities_html(M):
    img = M["hotdesk"]
    return textwrap.dedent(f"""\
    <!-- wp:cover {{"url":"{img['url']}","id":{img['id']},"dimRatio":50,"minHeight":320,"align":"full","layout":{{"type":"constrained"}}}} -->
    <div class="wp-block-cover alignfull" style="min-height:320px"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-50 has-background-dim"></span><img class="wp-block-cover__image-background wp-image-{img['id']}" alt="" src="{img['url']}" data-object-fit="cover"/><div class="wp-block-cover__inner-container">
    <!-- wp:heading {{"textAlign":"center","textColor":"white"}} --><h2 class="wp-block-heading has-text-align-center has-white-color has-text-color">Amenities</h2><!-- /wp:heading -->
    </div></div>
    <!-- /wp:cover -->

    <!-- wp:columns {{"align":"wide"}} -->
    <div class="wp-block-columns alignwide">
    <!-- wp:column --><div class="wp-block-column">
    <!-- wp:heading {{"level":3}} --><h3 class="wp-block-heading">Workspace</h3><!-- /wp:heading -->
    <!-- wp:list --><ul class="wp-block-list"><li>60 hot desks across 3 floors</li><li>Standing desks &amp; ergonomic chairs</li><li>Dedicated phone booths</li><li>Quiet zones &amp; collaboration zones</li></ul><!-- /wp:list -->
    </div><!-- /wp:column -->

    <!-- wp:column --><div class="wp-block-column">
    <!-- wp:heading {{"level":3}} --><h3 class="wp-block-heading">Meetings</h3><!-- /wp:heading -->
    <!-- wp:list --><ul class="wp-block-list"><li>Four glass-walled rooms (4–12 ppl)</li><li>4K screens &amp; one-tap video</li><li>Whiteboards &amp; markers</li><li>Online booking, no double-booking ever</li></ul><!-- /wp:list -->
    </div><!-- /wp:column -->

    <!-- wp:column --><div class="wp-block-column">
    <!-- wp:heading {{"level":3}} --><h3 class="wp-block-heading">Hospitality</h3><!-- /wp:heading -->
    <!-- wp:list --><ul class="wp-block-list"><li>Specialty coffee bar</li><li>Snacks, fresh fruit, sparkling water</li><li>Rooftop terrace</li><li>Pet-friendly Fridays</li></ul><!-- /wp:list -->
    </div><!-- /wp:column -->
    </div>
    <!-- /wp:columns -->

    <!-- wp:columns {{"align":"wide"}} -->
    <div class="wp-block-columns alignwide">
    <!-- wp:column --><div class="wp-block-column">
    <!-- wp:heading {{"level":3}} --><h3 class="wp-block-heading">Tech</h3><!-- /wp:heading -->
    <!-- wp:list --><ul class="wp-block-list"><li>1 Gbps fibre, segmented networks</li><li>Backup LTE</li><li>Mono &amp; colour printing</li><li>Lockers with USB-C charging</li></ul><!-- /wp:list -->
    </div><!-- /wp:column -->

    <!-- wp:column --><div class="wp-block-column">
    <!-- wp:heading {{"level":3}} --><h3 class="wp-block-heading">Services</h3><!-- /wp:heading -->
    <!-- wp:list --><ul class="wp-block-list"><li>Mail &amp; package handling</li><li>Member-only events</li><li>Discounted partner perks</li><li>24/7 keycard access (Resident+)</li></ul><!-- /wp:list -->
    </div><!-- /wp:column -->

    <!-- wp:column --><div class="wp-block-column">
    <!-- wp:heading {{"level":3}} --><h3 class="wp-block-heading">Wellbeing</h3><!-- /wp:heading -->
    <!-- wp:list --><ul class="wp-block-list"><li>Showers &amp; bike parking</li><li>Plant-filled atrium</li><li>Mothers' room</li><li>First-aid &amp; AED on each floor</li></ul><!-- /wp:list -->
    </div><!-- /wp:column -->
    </div>
    <!-- /wp:columns -->
    """)


def _events_html(M):
    img = M["community"]
    return textwrap.dedent(f"""\
    <!-- wp:cover {{"url":"{img['url']}","id":{img['id']},"dimRatio":50,"minHeight":320,"align":"full","layout":{{"type":"constrained"}}}} -->
    <div class="wp-block-cover alignfull" style="min-height:320px"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-50 has-background-dim"></span><img class="wp-block-cover__image-background wp-image-{img['id']}" alt="" src="{img['url']}" data-object-fit="cover"/><div class="wp-block-cover__inner-container">
    <!-- wp:heading {{"textAlign":"center","textColor":"white"}} --><h2 class="wp-block-heading has-text-align-center has-white-color has-text-color">Events</h2><!-- /wp:heading -->
    </div></div>
    <!-- /wp:cover -->

    <!-- wp:paragraph --><p>Something on every week. Most events are free for members; non-members welcome on a per-event basis.</p><!-- /wp:paragraph -->

    <!-- wp:heading {{"level":2}} --><h2 class="wp-block-heading">This month</h2><!-- /wp:heading -->

    <!-- wp:list --><ul class="wp-block-list">
    <li><strong>Tuesday Lunches</strong> — 12:30, 2nd-floor lounge. Bring your laptop, leave with a new collaborator.</li>
    <li><strong>Lightning Talks</strong> — last Wednesday of the month, 6pm. Five speakers, five minutes each.</li>
    <li><strong>Roof Drinks</strong> — every Thursday, 5:30pm. Members + plus-ones, weather permitting.</li>
    <li><strong>Office Hours</strong> — Fridays 10am with rotating mentors (design, growth, fundraising).</li>
    </ul><!-- /wp:list -->

    <!-- wp:heading {{"level":2}} --><h2 class="wp-block-heading">Want to host?</h2><!-- /wp:heading -->
    <!-- wp:paragraph --><p>Members can book the rooftop or main lounge for community events at no cost. <a href="/contact/">Drop us a line</a> with what you have in mind.</p><!-- /wp:paragraph -->
    """)


def _contact_html(M):
    img = M["lounge"]
    return textwrap.dedent(f"""\
    <!-- wp:cover {{"url":"{img['url']}","id":{img['id']},"dimRatio":50,"minHeight":320,"align":"full","layout":{{"type":"constrained"}}}} -->
    <div class="wp-block-cover alignfull" style="min-height:320px"><span aria-hidden="true" class="wp-block-cover__background has-background-dim-50 has-background-dim"></span><img class="wp-block-cover__image-background wp-image-{img['id']}" alt="" src="{img['url']}" data-object-fit="cover"/><div class="wp-block-cover__inner-container">
    <!-- wp:heading {{"textAlign":"center","textColor":"white"}} --><h2 class="wp-block-heading has-text-align-center has-white-color has-text-color">Contact</h2><!-- /wp:heading -->
    </div></div>
    <!-- /wp:cover -->

    <!-- wp:columns {{"align":"wide"}} -->
    <div class="wp-block-columns alignwide">
    <!-- wp:column --><div class="wp-block-column">
    <!-- wp:heading {{"level":3}} --><h3 class="wp-block-heading">Visit</h3><!-- /wp:heading -->
    <!-- wp:paragraph --><p>14 Maker Street, 2nd Floor<br/>Open weekdays 8am–8pm<br/>Members 24/7</p><!-- /wp:paragraph -->
    </div><!-- /wp:column -->

    <!-- wp:column --><div class="wp-block-column">
    <!-- wp:heading {{"level":3}} --><h3 class="wp-block-heading">Get in touch</h3><!-- /wp:heading -->
    <!-- wp:paragraph --><p><a href="mailto:hello@wpcrhub.example">hello@wpcrhub.example</a><br/>+1 (555) 014-2025<br/><a href="https://twitter.com/wpcrhub">@wpcrhub</a></p><!-- /wp:paragraph -->
    </div><!-- /wp:column -->

    <!-- wp:column --><div class="wp-block-column">
    <!-- wp:heading {{"level":3}} --><h3 class="wp-block-heading">Tours</h3><!-- /wp:heading -->
    <!-- wp:paragraph --><p>15-minute tours every weekday at 11am and 4pm.<br/>Email us or just walk in — we'll save you a desk.</p><!-- /wp:paragraph -->
    </div><!-- /wp:column -->
    </div>
    <!-- /wp:columns -->
    """)


def main() -> None:
    print("\n[1/6] Categories")
    cats = ensure_categories()
    print("\n[2/6] Tags")
    tags = ensure_tags()
    print("\n[3/6] Categorising posts")
    assign_post_terms(cats, tags)
    print("\n[4/6] Supplemental pages")
    pages = create_supplemental_pages()
    print("\n[4b]   Publishing prior drafts (Home, About, posts)")
    publish_existing_pages_and_posts()
    print("\n[5/6] Front page settings")
    set_front_page(home_id=SEED["home"]["id"], blog_id=pages["Blog"])
    print("\n[6/6] Menus")
    extra = {"about": SEED["about"]["id"]}
    classic_id = build_menu(home_id=SEED["home"]["id"], page_ids=pages, extra=extra)
    nav_id = build_block_navigation(home_id=SEED["home"]["id"], page_ids=pages, extra=extra)

    summary = {
        "categories":     cats,
        "tags":           tags,
        "pages_added":    pages,
        "menu_classic":   classic_id,
        "wp_navigation":  nav_id,
        "front_page":     SEED["home"]["id"],
        "posts_page":     pages["Blog"],
    }
    (ROOT / ".seed-structure-result.json").write_text(json.dumps(summary, indent=2))
    print("\n=== summary ===")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
