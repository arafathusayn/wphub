#!/usr/bin/env python3
"""Re-issue pages with single-location copy, delete the Locations page, and
prune Locations from the primary navigation.

Reuses the (now single-location) builders from seed_uncommon.py.
"""
from __future__ import annotations

import json
import pathlib
import sys
import urllib.request
from urllib.error import HTTPError

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import seed_uncommon as su  # noqa: E402

TOKEN, SITE, SITE_HOST, BASE = su.TOKEN, su.SITE, su.SITE_HOST, su.BASE

SEED   = json.loads((ROOT / ".seed-result.json").read_text())
STRUCT = json.loads((ROOT / ".seed-structure-result.json").read_text())
UNCOMM = json.loads((ROOT / ".seed-uncommon-result.json").read_text())
ABSTR  = json.loads((ROOT / ".seed-abstract-result.json").read_text())


def media_dict() -> dict[str, dict]:
    """Build the current M dict reflecting the abstract-image swap."""
    M: dict[str, dict] = {m["key"]: m for m in SEED["media"]}
    # 4 added by seed_uncommon
    for k, mid in UNCOMM["new_media"].items():
        M[k] = {"id": mid, "url": f"https://{SITE_HOST}/wp-content/uploads/2026/04/{k}.jpg"}
    # 4 swapped to abstract
    for k, mid in ABSTR["replaced"].items():
        M[k] = {"id": mid, "url": f"https://{SITE_HOST}/wp-content/uploads/2026/04/{k}-1.jpg"}
    return M


def reissue_pages(M: dict[str, dict]) -> None:
    print("[pages] re-rendering...")
    su.update_post(SEED["home"]["id"],                  content=su.home_html(M),
                    excerpt="Day passes, dedicated desks, and private offices designed by people who use them.")
    print("  + home")
    su.update_post(SEED["about"]["id"],                 content=su.about_html(M))
    print("  + about")
    su.update_post(STRUCT["pages_added"]["Membership"], content=su.membership_html(M))
    print("  + membership")
    su.update_post(STRUCT["pages_added"]["Events"],     content=su.event_html(M))
    print("  + event space")
    su.update_post(STRUCT["pages_added"]["Contact"],    content=su.contact_html(M))
    print("  + contact")
    su.update_post(UNCOMM["new_pages"]["meeting"],      content=su.meeting_rooms_html(M))
    print("  + meeting rooms")
    su.update_post(UNCOMM["new_pages"]["impact"],       content=su.positive_impact_html(M))
    print("  + positive impact")
    su.update_post(UNCOMM["faq_id"],                    content=su.faq_html(M))
    print("  + faq")
    su.update_post(SEED["post_spotlight"]["id"],        content=su.post_spotlight_html(M))
    print("  + post spotlight")


def delete_page(page_id: int) -> None:
    url = f"{BASE}/v1.1/sites/{SITE}/posts/{page_id}/delete"
    req = urllib.request.Request(url, method="POST", headers={"Authorization": f"Bearer {TOKEN}"})
    try:
        with urllib.request.urlopen(req) as r:
            r.read()
        print(f"  - deleted page {page_id}")
    except HTTPError as e:
        sys.stderr.write(f"  ! delete page {page_id}: {e.read().decode('utf-8','replace')}\n")
        raise


def update_nav() -> None:
    pages_dict = {
        "membership": STRUCT["pages_added"]["Membership"],
        "meeting":    UNCOMM["new_pages"]["meeting"],
        "events":     STRUCT["pages_added"]["Events"],
        "journal":    STRUCT["pages_added"]["Blog"],
        "impact":     UNCOMM["new_pages"]["impact"],
        "about":      SEED["about"]["id"],
        "contact":    STRUCT["pages_added"]["Contact"],
    }
    nav_id = STRUCT["wp_navigation"]
    su.update_post(nav_id, title="Primary", content=su.build_nav_content(pages_dict))
    print(f"  + wp_navigation {nav_id} updated (Locations removed)")


def update_uncommon_result() -> None:
    """Remove `locations` from the cached new_pages so future runs don't reference it."""
    UNCOMM["new_pages"].pop("locations", None)
    (ROOT / ".seed-uncommon-result.json").write_text(json.dumps(UNCOMM, indent=2))
    print("  + .seed-uncommon-result.json updated")


def main() -> None:
    M = media_dict()
    reissue_pages(M)

    print("\n[nav] removing Locations item")
    update_nav()

    print("\n[page] deleting Locations")
    locations_id = UNCOMM["new_pages"].get("locations")
    if locations_id:
        delete_page(int(locations_id))

    print("\n[bookkeeping]")
    update_uncommon_result()

    print("\nDone.")


if __name__ == "__main__":
    main()
