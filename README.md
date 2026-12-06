# 60-30-10 Design Skill

A Claude skill that designs web pages with the **60-30-10 color rule** and then **measures** the
result on the rendered page instead of eyeballing it.

- **60%** dominant color: background, open space
- **30%** secondary color: text, cards, contrast sections
- **10%** accent: buttons, links, the one word you want read first

Other 60-30-10 skills tell Claude to follow the rule. This one also checks the rendered page:

1. **Measures the real ratio.** `scripts/measure.js` samples the whole rendered page, maps every
   background to its role and reports `c60 / c30 / c10` percentages with a pass/fail verdict.
2. **Checks desktop and mobile.** Stacked layouts change the ratio. On a test page that measured
   60/34/6 on desktop, the same page measured 51/44/5 on mobile.
3. **Checks contrast between the roles.** Saturated accents often fail WCAG AA. On the same test page,
   an orange accent measured 3.19:1 against the background and had to be darkened to 4.67:1.

## Install

**Claude Code**

```bash
git clone https://github.com/ahmo477/60-30-10-design-skill ~/.claude/skills/60-30-10-design
```

On Windows (PowerShell):

```powershell
git clone https://github.com/ahmo477/60-30-10-design-skill "$env:USERPROFILE\.claude\skills\60-30-10-design"
```

**Claude.ai / Claude desktop:** download the repo as a ZIP and upload it under
*Settings → Capabilities → Skills*.

The skill triggers on its own when you ask Claude to build or restyle a page. You can also ask for it
directly: *"use the 60-30-10 rule"*.

## Use the measurer on any page

The script also works without Claude. Open any site, paste [`scripts/measure.js`](scripts/measure.js)
into the DevTools console, then run:

```js
ratio603010.measure()
```

```
60-30-10: 59.9 / 34.5 / 5.7  ->  OK
┌──────────────┬─────────────────────────────┬───────┬──────┐
│ pair         │ use                         │ ratio │ aa   │
│ c30 on c60   │ body text on page           │ 12.6  │ true │
│ c60 on c10   │ button label on accent      │ 4.67  │ true │
└──────────────┴─────────────────────────────┴───────┴──────┘
```

Roles come from the CSS variables `--c60`, `--c30`, `--c10`. If those are missing, pass the colors
in with `measure({ roles: {...} })`. With no roles at all, the script uses the three largest
background colors.

Accepted ranges (background area only, text pixels are not counted): **c60 50-70%, c30 20-40%,
c10 3-15%**.

## Files

```
SKILL.md                  instructions Claude reads
scripts/measure.js        ratio + contrast measurer (browser), pure helpers (Node)
scripts/measure.test.js   node scripts/measure.test.js
```

## Credits

The 60-30-10 rule comes from interior design and is widely used in graphic and web design.

## License

MIT
