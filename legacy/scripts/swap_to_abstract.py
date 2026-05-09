#!/usr/bin/env python3
"""Replace the four people-containing images (community/members/event/wellness)
with abstract office shots, re-issue every page that referenced them, then
delete the old media items.

Reuses page-builder functions from seed_uncommon.py for consistency.
"""
from __future__ import annotations

import json
import pathlib
import sys
import tempfile
import urllib.parse
import urllib.request
from urllib.error import HTTPError

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import seed_uncommon as su  # noqa: E402

TOKEN = su.TOKEN
APP   = su.APP
SITE  = su.SITE
SITE_HOST = su.SITE_HOST
BASE  = su.BASE

SEED   = json.loads((ROOT / ".seed-result.json").read_text())
STRUCT = json.loads((ROOT / ".seed-structure-result.json").read_text())
UNCOMM = json.loads((ROOT / ".seed-uncommon-result.json").read_text())


REPLACEMENTS = [
    {"key": "community",
     "url": "https://images.unsplash.com/photo-1497366858526-0766cadbe8fa?w=1600&q=80&auto=format&fit=crop",
     "title": "Empty boardroom with velvet chairs",
     "alt":   "Empty boardroom with velvet chairs and pendant lights"},
    {"key": "members",
     "url": "https://images.unsplash.com/photo-1497215842964-222b430dc094?w=1600&q=80&auto=format&fit=crop",
     "title": "Open office with plants and standing desk",
     "alt":   "Open-plan office with plants by a wall of windows"},
    {"key": "event",
     "url": "https://images.unsplash.com/photo-1530023367847-a683933f4172?w=1600&q=80&auto=format&fit=crop",
     "title": "Banquet table set for an event",
     "alt":   "Long banquet table set with plates and chairs along a window"},
    {"key": "wellness",
     "url": "https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=1600&q=80&auto=format&fit=crop",
     "title": "Wellness studio with cardio equipment",
     "alt":   "Empty wellness studio with treadmills and ellipticals near windows"},
]


def upload_replacements() -> dict[str, dict]:
    """Download and upload as multipart, return {key: {id,url}}."""
    print(f"[media] downloading {len(REPLACEMENTS)} replacements...")
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="wpcrhub-swap-"))
    files, fields = [], []
    for i, img in enumerate(REPLACEMENTS):
        local = tmp / f"{img['key']}.jpg"
        urllib.request.urlretrieve(img["url"], local)
        print(f"  - {img['key']}: {local.stat().st_size:,} bytes")
        files.append(("media[]", local, "image/jpeg"))
        fields.append((f"attrs[{i}][title]",   img["title"]))
        fields.append((f"attrs[{i}][alt]",     img["alt"]))
        fields.append((f"attrs[{i}][caption]", ""))

    print("[media] uploading...")
    resp = su._multipart_post(f"/sites/{SITE}/media/new", fields, files)
    out: dict[str, dict] = {}
    for idx, m in enumerate(resp.get("media", [])):
        key = REPLACEMENTS[idx]["key"]
        out[key] = {"id": m["ID"], "url": m["URL"]}
        print(f"  + {key}: id={m['ID']} {m['URL']}")
    return out


def build_full_media(new_replacements: dict[str, dict]) -> dict[str, dict]:
    """Combine: original 6 + uncommon's 4 + apply 4 replacements."""
    M: dict[str, dict] = {m["key"]: m for m in SEED["media"]}
    # 4 added by seed_uncommon
    for k, mid in UNCOMM["new_media"].items():
        M[k] = {"id": mid, "url": f"https://{SITE_HOST}/wp-content/uploads/2026/04/{k}.jpg"}
    # Override the 4 swapped
    for k, v in new_replacements.items():
        M[k] = v
    return M


def reissue_pages(M: dict[str, dict]) -> None:
    """Re-render every page/post that references community/members/event/wellness."""
    print("\n[pages] re-rendering all content...")

    su.update_post(SEED["home"]["id"],                   content=su.home_html(M))
    print("  + home")
    su.update_post(SEED["about"]["id"],                  content=su.about_html(M))
    print("  + about")
    su.update_post(STRUCT["pages_added"]["Membership"],  content=su.membership_html(M))
    print("  + membership")
    su.update_post(STRUCT["pages_added"]["Amenities"],   content=su.amenities_html(M))
    print("  + workspace (was amenities)")
    su.update_post(STRUCT["pages_added"]["Events"],      content=su.event_html(M))
    print("  + event space")
    su.update_post(STRUCT["pages_added"]["Contact"],     content=su.contact_html(M))
    print("  + contact")
    su.update_post(UNCOMM["new_pages"]["meeting"],       content=su.meeting_rooms_html(M))
    print("  + meeting rooms")
    su.update_post(UNCOMM["new_pages"]["impact"],        content=su.positive_impact_html(M))
    print("  + positive impact")
    su.update_post(UNCOMM["faq_id"],                     content=su.faq_html(M))
    print("  + faq")
    su.update_post(SEED["post_5tips"]["id"],             content=su.post_5tips_html(M))
    print("  + post 5tips")
    su.update_post(SEED["post_spotlight"]["id"],         content=su.post_spotlight_html(M))
    print("  + post spotlight")


def delete_media(media_id: int) -> None:
    """POST /sites/{site}/media/{id}/delete"""
    url = f"{BASE}/v1.1/sites/{SITE}/media/{media_id}/delete"
    req = urllib.request.Request(url, method="POST", headers={"Authorization": f"Bearer {TOKEN}"})
    try:
        with urllib.request.urlopen(req) as r:
            r.read()
        print(f"  - deleted media {media_id}")
    except HTTPError as e:
        sys.stderr.write(f"  ! delete {media_id} failed: {e.read().decode('utf-8','replace')}\n")


def main() -> None:
    new = upload_replacements()
    M   = build_full_media(new)
    reissue_pages(M)

    print("\n[media] deleting old people-shots...")
    old_ids = {
        "community": SEED["media"][1]["id"],   # 7
        "members":   SEED["media"][4]["id"],   # 10
        "event":     UNCOMM["new_media"]["event"],     # 27
        "wellness":  UNCOMM["new_media"]["wellness"],  # 28
    }
    for k, mid in old_ids.items():
        print(f"  - {k}: id={mid}")
        delete_media(mid)

    summary = {
        "replaced": {k: v["id"] for k, v in new.items()},
        "deleted":  old_ids,
    }
    (ROOT / ".seed-abstract-result.json").write_text(json.dumps(summary, indent=2))
    print("\n=== summary ===")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
