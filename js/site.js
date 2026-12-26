/* Page entry: language, theme, and wiring for each section. */
import { EN } from "./en.js";
import { initFocus } from "./focus.js";
import { initNav } from "./nav.js";
import { createLens } from "./lens.js";
import { initScreens, initBarcode } from "./projects.js";
import { initSkills, initJobs } from "./profile.js";
import { initCertificate, initMail, initCopy } from "./closing.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const save = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

/* ---------- text ---------- */

const ATTR = { i18n: null, i18nAlt: "alt", i18nAria: "aria-label" };
const nodes = $$("[data-i18n],[data-i18n-alt],[data-i18n-aria]");
const desc = $('meta[name="description"]');
const AR = { docTitle: document.title, docDesc: desc.content, themeToLight: "التبديل للوضع الفاتح", themeToDark: "التبديل للوضع الليلي", copyDone: "تم النسخ", copyFail: "ما انسخ", barBad: "Code 128 يقبل حروف إنجليزية وأرقام ورموز بس." };
const each = (fn) => nodes.forEach((el) => Object.entries(ATTR).forEach(([d, attr]) => el.dataset[d] && fn(el, el.dataset[d], attr)));
each((el, key, attr) => { AR[key] = attr ? el.getAttribute(attr) : el.textContent; });
let words = AR;

const t = (key) => words[key];

/* each section adds what it must redo when the language changes */
const onLang = [];
let measureNav = () => {}, heroReady = null;
function setLang(lang) {
  words = lang === "en" ? EN : AR;
  root.lang = lang;
  root.dir = lang === "en" ? "ltr" : "rtl";
  each((el, key, attr) => { if (attr) el.setAttribute(attr, words[key]); else el.textContent = words[key]; });
  document.title = words.docTitle;
  desc.content = words.docDesc;
  $$("[data-lang]").forEach((b) => { b.textContent = lang === "en" ? "العربية" : "English"; b.lang = lang === "en" ? "ar" : "en"; });
  save("ow.lang", lang);
  labelTheme();
  scene();
  heroReady = loadHero();
  onLang.forEach((fn) => fn(lang));
  measureNav();
}

/* ---------- theme ---------- */

function labelTheme() {
  $$("[data-theme-toggle]").forEach((b) => b.setAttribute("aria-label", root.dataset.theme === "light" ? words.themeToDark : words.themeToLight));
}
const themeColor = $('meta[name="theme-color"]');
if (root.dataset.theme === "light") themeColor.content = "#EFEAE1";
function setTheme(theme) {
  root.dataset.theme = theme;
  themeColor.content = theme === "light" ? "#EFEAE1" : "#1B1E23";
  save("ow.theme", theme);
  labelTheme();
  scene();
}

/* ---------- hero ---------- */

const hero = $("#top"), pin = $(".hero-pin"), copy = $(".hero-copy"), picture = $(".hero-scene img");
const lens = createLens($(".hero-scene"), copy, { calm });
const scene = () => lens?.setScene({ theme: root.dataset.theme, ltr: root.dir === "ltr" });
let asked = 0;
function loadHero() {
  const id = ++asked;
  picture.src = `img/loyalty/${innerWidth < 600 ? "dashboard" : "hero"}-${root.lang}${innerWidth < 600 ? "-light" : ""}.webp`;
  if (!lens) return null;
  return picture.decode().then(() => {
    if (id !== asked) return;
    scene();
    lens.setPicture(picture);
    root.classList.add("has-lens");
  }, () => { /* the page works without the picture */ });
}
lens?.canvas.addEventListener("webglcontextlost", () => { root.classList.remove("has-lens"); lens.dispose(); });

/* Scrolling out of the hero: the words lose focus while the screen gains it. */
let raf = 0;
function leaveHero() {
  raf = 0;
  const room = hero.offsetHeight - pin.offsetHeight, t = room > 0 ? Math.min(1, Math.max(0, scrollY / room)) : 0;
  const ease = t * t * (3 - 2 * t), gone = Math.min(1, t * 2.2);
  lens?.setProgress(ease);
  copy.style.filter = gone ? `blur(${(gone * 14).toFixed(1)}px)` : "";
  copy.style.opacity = gone ? (1 - gone).toFixed(3) : "";
  copy.style.visibility = gone === 1 ? "hidden" : "";
}
if (!calm) addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(leaveHero); }, { passive: true });

/* ---------- controls ---------- */

let swapping = false;
$$("[data-lang]").forEach((b) => b.addEventListener("click", async () => {
  const next = root.lang === "en" ? "ar" : "en";
  if (calm || document.hidden) { setLang(next); return; }
  if (swapping) return;
  swapping = true;
  root.classList.add("is-swapping");
  await new Promise((r) => setTimeout(r, 230));
  setLang(next);
  /* stay out of focus until the hero shows the new language too, but never for long */
  await Promise.race([heroReady, new Promise((r) => setTimeout(r, 600))]);
  requestAnimationFrame(() => { root.classList.remove("is-swapping"); swapping = false; });
}));

$$("[data-theme-toggle]").forEach((b) => b.addEventListener("click", () => {
  const next = root.dataset.theme === "light" ? "dark" : "light";
  if (!document.startViewTransition || calm || document.hidden) { setTheme(next); return; }
  const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(() => setTheme(next)).ready.then(() => root.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
    { duration: 700, easing: "cubic-bezier(.16, 1, .3, 1)", pseudoElement: "::view-transition-new(root)" }
  )).catch(() => { /* skipped by the browser: the theme is already set */ });
}));

/* ---------- start ---------- */

onLang.push(initScreens($("#screens")), initBarcode($("#barcode"), { t, calm }));
initSkills($$(".group"));
initJobs($("#jobs"));
initCertificate($(".sheet"), $("#viewer"));
initMail($(".mail"), calm);
initCopy($$("[data-copy]"), $("#copyStatus"), t);
measureNav = initNav($(".scale"));
let lang = "ar";
try { if (localStorage.getItem("ow.lang") === "en") lang = "en"; } catch { /* private mode */ }
setLang(lang);
root.classList.remove("lang-wait");
initFocus();
leaveHero();
