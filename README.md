# Portfolio - Omar Wameed

Bilingual (Arabic / English) portfolio of an IT help desk and full stack developer.
Live at **https://omarwameed.github.io**

Plain HTML, CSS and JavaScript modules. No framework, no dependencies, no build step, no CDN.

## The idea

A picture is three colour channels that line up. The dark theme works like a
screen (red, green and blue light added on black), the light theme like a print
(cyan, magenta and yellow ink on white). `--c1`, `--c2`, `--c3` and `--blend` in
`styles.css` hold that rule, and every section uses it.

## What is in here

| Path | Purpose |
| :-- | :-- |
| `index.html` | The whole page. Arabic copy lives directly in the markup |
| `styles.css` | Channel colours, both themes, layout |
| `js/main.js` | Language, theme, scroll scenes, small tools |
| `js/copy.js` | English text |
| `js/pixels.js` | WebGL points that form the name, the project screen and the greeting |
| `js/barcode.js` | Code 128 encoder for the barcode demo |
| `fonts/` | Alexandria (variable), self hosted, Arabic and Latin subsets |
| `img/loyalty/` | Loyalty platform screens: view, language, theme |
| `img/og.png` | Share image |
| `wrangler.jsonc`, `.assetsignore` | Cloudflare static assets config |

## Language switching

Arabic is the source of truth and sits in `index.html`. English lives in
`js/copy.js`. The script captures the Arabic strings from the page on load.
Arabic strings that never appear in the markup go in `AR_EXTRA`.

| Attribute | Translates |
| :-- | :-- |
| `data-i18n` | element text |
| `data-i18n-alt` | image `alt` |
| `data-i18n-aria` | `aria-label` |

New text needs both an attribute and a matching key in `EN`, otherwise it stays
Arabic while the page is in English. Switching flips `lang` and `dir`, so layout
rules use CSS logical properties. Never split Arabic words into letters: it
breaks the joined forms.

## Motion

One `requestAnimationFrame` loop in `js/main.js` drives everything tied to scroll.
With "reduce motion" on, nothing is pinned, nothing flies, and the loop only runs
when the page scrolls. Without WebGL the text and screenshots show normally.

## Run it locally

```
python -m http.server 8772
```

Then open http://localhost:8772. Opening the file directly will not work, because
browsers block JavaScript modules on `file://`.
