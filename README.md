# Portfolio - Omar Wameed

Bilingual (Arabic / English) portfolio of an IT help desk and full stack developer.
Live at **https://omarwameed.github.io**

Plain HTML, CSS and JavaScript modules. No framework, no dependencies, no build step, no CDN.

## The idea

From blurred to clear. The page behaves like a camera lens: what matters is sharp
and lit, the rest waits quietly out of focus. One warm light on charcoal, or on
ivory in the light theme.

## What is in here

| Path | Purpose |
| :-- | :-- |
| `index.html` | The whole page. Arabic copy lives directly in the markup |
| `css/tokens.css` | Every colour, size, space and duration. Start here |
| `css/base.css`, `css/components.css` | Page defaults, grid, shared parts |
| `css/hero.css`, `nav.css`, `projects.css`, `profile.css`, `closing.css` | One file per part of the page |
| `js/site.js` | Entry: language, theme, and wiring |
| `js/en.js` | English text |
| `js/lens.js` | The hero lens (WebGL 2, drawn only when something changes) |
| `js/nav.js`, `focus.js` | The focus scale, and the blur-to-clear entrance |
| `js/projects.js`, `profile.js`, `closing.js` | Section interactions |
| `js/barcode.js` | Code 128 encoder for the barcode demo |
| `fonts/` | Reem Kufi and Readex Pro (variable), self hosted, Arabic and Latin subsets |
| `img/loyalty/` | Loyalty platform screens. `hero-*` are larger, for the lens |
| `img/og.jpg` | Share image |
| `wrangler.jsonc`, `.assetsignore` | Cloudflare static assets config |

## Language switching

Arabic is the source of truth and sits in `index.html`. English lives in `js/en.js`.
The script captures the Arabic strings from the page on load. Arabic strings that
never appear in the markup go in `AR` in `js/site.js`.

| Attribute | Translates |
| :-- | :-- |
| `data-i18n` | element text |
| `data-i18n-alt` | image `alt` |
| `data-i18n-aria` | `aria-label` |

New text needs both an attribute and a matching key in `EN`. Switching flips `lang`
and `dir`, so layout rules use CSS logical properties. Never split Arabic words into
letters: it breaks the joined forms.

## Motion

Things arrive blurred and clear once. Nothing loops. Add `data-focus` to an element
for that entrance, and `style="--i:1"` to make it follow its neighbour. Scroll-linked
motion uses CSS `animation-timeline`; browsers without it show the final state.
With "reduce motion" on, everything is simply there. Without WebGL a plain picture
replaces the lens, and without JavaScript all the text is readable.

## Run it locally

```
python -m http.server 8772
```

Then open http://localhost:8772. Opening the file directly will not work, because
browsers block JavaScript modules on `file://`.
