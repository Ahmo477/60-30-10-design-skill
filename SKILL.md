---
name: 60-30-10-design
description: Apply and verify the 60-30-10 color rule in web and UI design - 60% dominant color, 30% secondary, 10% accent - with a script that measures the real ratio on the rendered page and checks WCAG contrast between the three roles. Use this whenever the user builds, restyles or reviews a website, landing page, portfolio, dashboard or app screen and color is part of the job, when they mention the 60-30-10 rule, a color palette, "too many colors", "colors feel off", accent or brand colors, or when they ask for a clean, minimal or professional look, even if they never name the rule.
---

# 60-30-10 color rule

A page feels calm and intentional when its colors play three fixed roles:

| Role | Share | Typical surfaces |
|------|-------|------------------|
| **c60 dominant** | ~60% | page background, large empty space, the hero |
| **c30 secondary** | ~30% | body text, cards, dark/contrast sections, nav, footer |
| **c10 accent** | ~10% | primary buttons, one emphasized word, links, small markers |

The point is not the exact numbers. It is that every color has one job, the accent stays rare enough
to pull the eye, and nothing competes with it. Most "AI-looking" or noisy pages fail because a fourth
and fifth hue creep in, or because the accent is spread so wide it stops meaning "click here".

## Workflow

### 1. Pick three colors, one per role

- **c60**: a light or dark neutral with a slight temperature (warm off-white, cool gray, deep navy for
  dark themes). Pure `#fff`/`#000` work but feel flat.
- **c30**: contrasts strongly with c60, because it carries the body text. Aim for 7:1 or more.
- **c10**: a saturated hue that differs in hue from both. It must still reach **4.5:1** against
  whichever role it sits on or holds text for (button label on accent, accent link on c60).
  Saturated oranges/reds/greens often land near 3:1. Darken them until they pass; run the script to check.

If the project already has brand colors, map them onto the three roles instead of inventing new ones.

### 2. Encode the roles as tokens, and only use the tokens

```css
:root {
  --c60: #F3EEE6;  /* dominant  ~60% */
  --c30: #1F2A36;  /* secondary ~30% */
  --c10: #BD3F1B;  /* accent    ~10% */
  --c30-soft: rgba(31, 42, 54, .65);   /* a tint of a role is fine */
  --c60-soft: rgba(243, 238, 230, .7);
}
```

Name them `--c60/--c30/--c10`: the measuring script reads these names. In Tailwind, put the same three
in the theme (`colors: { c60, c30, c10 }`) and still expose the CSS variables.

Tints, shades and alpha versions of a role count as that role (muted text, borders, hover states).
A new **hue** does not. Gradients between two roles are fine in small doses; a gradient that brings a
new hue is a fourth color.

### 3. Assign surfaces before styling details

Decide, section by section, which role is the background. A common pattern:

- hero, work list, contact → c60
- project cards, about section, footer → c30 blocks
- one full-width accent band (announcement, marquee) + buttons + markers → c10

The accent belongs on things you want clicked or noticed first. If you are adding c10 for decoration,
use c30 instead.

### 4. Build, then measure

Load `scripts/measure.js` in the rendered page and run it. Options:

- **Browser tool / Playwright**: inject the file contents, then `ratio603010.measure()`.
- **DevTools**: paste the file into the console, then `ratio603010.measure()`.

```js
ratio603010.measure({ ignore: '#cookie-banner, .debug' })        // skip overlays
ratio603010.measure({ roles: { c60: '#fff', c30: '#111', c10: '#e11' } })  // other token names
```

It samples the whole document (not only the viewport), assigns every sample to the nearest role and
returns:

- `shares`: `{ c60, c30, c10 }` in percent of background area
- `verdict`: `ok` plus notes when a share is outside the range
- `contrast`: WCAG ratio for the four text/background pairs a 60-30-10 page uses
- `topBackgrounds` / `distinctBackgrounds`: if this lists more than three clearly different colors,
  something is using an off-palette color

Accepted ranges, background area only: **c60 50-70%, c30 20-40%, c10 3-15%**. They are wider than
60/30/10 because the script cannot see text or icon pixels, which add c30 and c10 on top.

**Measure at two widths: desktop (~1280px) and mobile (~390px).** Single-column layouts stretch
dark blocks to full width, so a page that is 60/34/6 on desktop can be 51/44/5 on a phone.

### 5. Fix what the numbers say

| Symptom | Fix |
|---------|-----|
| c30 too high | shorten dark sections, reduce card min-height/padding, turn one filled card into an outlined card (`box-shadow: inset 0 0 0 1.5px var(--c30)`) on small screens |
| c30 too low | make one section a c30 block (about, footer, testimonial), or fill the cards |
| c10 too low | add one accent band (announcement or marquee) or make the main CTA larger; do not tint random elements |
| c10 too high | keep accent for the primary action only; secondary buttons become c30 outlines |
| more than 3 distinct backgrounds | replace the extra color with the closest role or a tint of it |
| contrast pair fails | darken c10 (or lighten it on dark themes) until it reaches 4.5:1; never "fix" it by adding a new color |

Re-run the script after each change and report the final shares and contrast to the user.

## Animations and 3D

Scroll-reveal elements often start at `opacity: 0`; the script counts them anyway, so measuring
right after load is fine. Canvas/WebGL scenes are not measured: build them from the same three role
colors (for example accent core, secondary bodies, dominant highlights) so they don't introduce a
fourth hue.

## Limits

The script approximates paint order by DOM order and ignores `z-index`, `position: fixed` and
overflow clipping. For pages built mostly from absolutely positioned layers, check a screenshot
by eye as well.
