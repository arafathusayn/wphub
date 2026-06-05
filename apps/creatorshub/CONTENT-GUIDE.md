# Creators Hub — Content Guide

This guide tells you exactly how to edit the website by editing WordPress. Each section of the live site corresponds to either a **Page** or a set of **Posts** in WordPress. To change what appears on the site, you edit those Pages and Posts.

---

## ⚠️ Never change these

If any of the following are renamed, deleted, or have their slug changed, the matching section of the website will go blank.

| Thing | Type | Slug (do not change) |
| --- | --- | --- |
| Home hero | Page | `home` |
| Meeting Rooms | Page | `meeting-rooms` |
| Event Spaces | Page | `event-spaces` |
| Memberships | Category | `membership-plan` |
| Dedicated Offices | Category | `dedicated-office` |
| Other Spaces | Category | `other-space` |
| Reviews | Category | `review` |
| "Most Popular" badge | Tag | `featured` |
| Star ratings | Tags | `rating-1`, `rating-2`, `rating-3`, `rating-4`, `rating-5` |

Edit the **title** and **content** of these freely. Just never change their **slug**, and never delete them.

---

## Getting started in WordPress

1. **Log in:** go to the WordPress login page provided to you and sign in.
2. **The left sidebar** is your main menu. The two things you will use most are:
   - **Posts** — for repeating things (each membership plan, each office, each review is one post).
   - **Pages** — for one-of-a-kind content (the home hero, the meeting rooms section, the event spaces section).
3. **To save changes**, click the blue **Update** button at the top right of the editor. Always click Update before leaving a page or your changes are lost.
4. **Featured image** (used for almost every section):
   - Open the post or page you want to edit.
   - In the right-hand sidebar look for a panel called **Featured image**.
   - If you don't see it, click the three-dot menu (⋮) at the top right → **Preferences** → **Panels** → enable **Featured image**.
   - Click **Set featured image**, upload your file (or pick one from the Media Library), then click **Set featured image** at the bottom of the dialog.
   - Click **Update** to save.
5. **Excerpt** panel (used by Memberships, Dedicated Offices, Other Spaces, Reviews):
   - In the right-hand sidebar look for a panel called **Excerpt**.
   - If you don't see it, click the three-dot menu (⋮) → **Preferences** → **Panels** → enable **Excerpt**.

---

## 1. Hero (top of the homepage)

**What it controls:** the large image at the very top of the homepage.

**Where in WP:** Pages → **Home** (slug `home`).

**To change the hero image:**
1. In the left sidebar click **Pages**.
2. Click the page titled **Home**.
3. In the right sidebar, **Featured image** panel — click the existing image and choose **Replace**, then upload or pick a new image.
4. Click **Update** at the top right.

**Field-by-field:**
- **Featured image** → the hero photo shown on the site.
- **Title** → used as the image's alt text (for accessibility). Not visible on the site.
- **Body** → ignored. You can leave it empty.

**Common mistakes:**
- Forgetting to click **Update** after replacing the image.
- Changing the page slug from `home` to something else — the hero will disappear.

---

## 2. Memberships

**What it controls:** the three (or more) pricing cards in the "Membership Plans" section.

**Where in WP:** Posts in the **Membership Plan** category.

### To edit an existing plan
1. Left sidebar → **Posts**.
2. Click the post you want to edit (e.g. "Starter").
3. Edit any of the fields described below.
4. Click **Update**.

### To add a new plan
1. Left sidebar → **Posts** → **Add New**.
2. Fill in the fields as described below.
3. In the right sidebar → **Categories** panel → tick **Membership Plan**.
4. Click **Publish**.

### To remove a plan
1. Left sidebar → **Posts**.
2. Hover the post in the list and click **Trash**.

### Field-by-field
- **Title** → the plan name (e.g. "Starter").
- **Featured image** → the photo at the top of the card.
- **Excerpt** → the four price/hours values, separated by `|` (vertical bar), in this **exact** order:
  ```
  monthly price | monthly hours | quarterly price | quarterly hours
  ```
  Example:
  ```
  ৳3,000|90 hrs / 30 days|৳8,000|160 hrs / 90 days
  ```
  All four values are required. No values can be left blank.
- **Body** → a **bullet list** of features (use the list button in the editor toolbar, or type `-` then a space). Each bullet becomes one line in the card. Example:
  - Access to coworking desk
  - Communal space
- **Tag `featured`** (optional) → in the right sidebar, **Tags** panel, type `featured` and press Enter. The card will get the orange **"Most Popular"** badge. Only one plan should have this tag.

### Display order
The cards appear from newest publish date (leftmost) to oldest (rightmost). To reorder, change the publish date on each post (right sidebar → click the date next to "Publish on").

### Common mistakes
- Excerpt has fewer than four `|`-separated values → the card disappears.
- Any of the four values is blank → the card disappears.
- Putting paragraphs in the body instead of a bullet list → features won't show.
- More than one plan tagged `featured` → multiple cards get the "Most Popular" badge.

---

## 3. Dedicated Offices

**What it controls:** the office cards in the "Dedicated Offices" section.

**Where in WP:** Posts in the **Dedicated Office** category.

### To edit an existing office
1. Left sidebar → **Posts** → click the office.
2. Edit fields below → **Update**.

### To add a new office
1. **Posts** → **Add New**.
2. Fill in fields below.
3. **Categories** panel → tick **Dedicated Office**.
4. **Publish**.

### To remove
1. **Posts** → hover the row → **Trash**.

### Field-by-field
- **Title** → office name (e.g. "4-Person Cabin").
- **Featured image** → the office photo on the card.
- **Excerpt** → two prices separated by `|`, in this order:
  ```
  short-term price | long-term price
  ```
  Example:
  ```
  ৳34,000 / month|৳20,000 / month
  ```
- **Body** → short description shown under the office name. Use a single short paragraph. Example: *"Best for small teams"*.

### Common mistakes
- Excerpt missing the `|` separator → prices won't display correctly.
- Leaving the excerpt blank → no prices shown.

---

## 4. Other Spaces

**What it controls:** the cards in the "Other Spaces" section (coworking pass, meeting space, venue for events, etc.).

**Where in WP:** Posts in the **Other Space** category.

### To edit / add / remove
Same steps as Dedicated Offices — just tick the **Other Space** category instead of "Dedicated Office" when adding.

### Field-by-field
- **Title** → space name (e.g. "Coworking Pass").
- **Featured image** → photo on the card.
- **Excerpt** → the "from" price as plain text. Example: `From ৳100 / hr`.
- **Body** → one short description paragraph.

### Common mistakes
- Adding `|` to the excerpt — there's no second value for this section; just one plain price string.

---

## 5. Meeting Rooms

**What it controls:** the "Meeting Rooms" section (image + paragraphs).

**Where in WP:** Pages → **Meeting Rooms** (slug `meeting-rooms`).

### To edit
1. Left sidebar → **Pages** → click **Meeting Rooms**.
2. Edit fields below → **Update**.

### Field-by-field
- **Title** → not shown on the site (used internally).
- **Featured image** → the photo shown next to the text on the site.
- **Body** → each **paragraph** in the body becomes one paragraph on the site. Write as many paragraphs as you want, in the order you want them to appear. Press **Enter** between paragraphs to create a new one.

### Common mistakes
- Using bullet lists or headings in the body — only **paragraphs** are displayed.
- Forgetting to set a featured image → the image area will be blank.

---

## 6. Event Spaces

**What it controls:** the "Event Spaces" section (image + paragraphs).

**Where in WP:** Pages → **Event Spaces** (slug `event-spaces`).

### To edit / field-by-field / common mistakes
Same as Meeting Rooms above — just edit the **Event Spaces** page instead.

---

## 7. Reviews

**What it controls:** the customer review cards in the "Reviews" section.

**Where in WP:** Posts in the **Review** category.

### To edit an existing review
1. **Posts** → click the review (the post title is the reviewer's name).
2. Edit fields below → **Update**.

### To add a new review
1. **Posts** → **Add New**.
2. Fill in fields below.
3. **Categories** panel → tick **Review**.
4. **Publish**.

### To remove
1. **Posts** → hover the row → **Trash**.

### Field-by-field
- **Title** → the reviewer's name (e.g. "Nusrat Jahan").
- **Featured image** → the reviewer's photo (optional). If left blank, no photo shows.
- **Body** → the review text itself, as a paragraph.
- **Excerpt** → the reviewer's role / company (e.g. "Designer, Studio Nine"). **Optional** — leave blank if there's no role.
- **Tags** (optional) → to show star rating, add a tag named `rating-5` for 5 stars, `rating-4` for 4 stars, down to `rating-1` for 1 star. If you don't add a rating tag, no stars will show.

### Common mistakes
- Writing the role in the body instead of the Excerpt → the role won't appear in the right place.
- Using a tag like `5-stars` instead of `rating-5` → the stars won't show. The name must be exactly `rating-1` through `rating-5`.

---

## Quick reference

| Section | WP type | Category / Page slug |
| --- | --- | --- |
| Hero | Page | `home` |
| Memberships | Posts | `membership-plan` |
| Dedicated Offices | Posts | `dedicated-office` |
| Other Spaces | Posts | `other-space` |
| Meeting Rooms | Page | `meeting-rooms` |
| Event Spaces | Page | `event-spaces` |
| Reviews | Posts | `review` |

If a section vanishes from the site, the first thing to check is whether the slug was accidentally changed.
