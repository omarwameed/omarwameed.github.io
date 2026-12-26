/* Page behaviour: language, theme, scroll scenes, small tools.
   No dependencies. Modules: copy.js (English text), pixels.js (canvas),
   barcode.js (Code 128). */
import { EN, AR_EXTRA } from "./copy.js";
import { createPixels } from "./pixels.js";
import { code128, valid } from "./barcode.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const calm = root.classList.contains("calm");
const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const isLight = () => root.dataset.theme === "light";
const isRtl = () => root.dir === "rtl";

/* ---------- language ---------- */

const ATTRS = [["data-i18n", null], ["data-i18n-alt", "alt"], ["data-i18n-aria", "aria-label"]];
const i18nNodes = $$("[data-i18n],[data-i18n-alt],[data-i18n-aria]");
const desc = $('meta[name="description"]');
const AR = { ...AR_EXTRA, docTitle: document.title, docDesc: desc.content };
i18nNodes.forEach((el) => ATTRS.forEach(([key, attr]) => {
  const k = el.getAttribute(key);
  if (k) AR[k] = attr ? el.getAttribute(attr) : el.textContent;
}));
let dict = AR;

function applyLang(lang) {
  dict = lang === "en" ? EN : AR;
  root.lang = lang;
  root.dir = lang === "en" ? "ltr" : "rtl";
  i18nNodes.forEach((el) => ATTRS.forEach(([key, attr]) => {
    const k = el.getAttribute(key);
    if (!k || !(k in dict)) return;
    if (attr) el.setAttribute(attr, dict[k]); else el.textContent = dict[k];
  }));
  document.title = dict.docTitle;
  desc.content = dict.docDesc;
  $("#langLabel").textContent = lang === "en" ? "العربية" : "English";
  $("#langLabel").lang = lang === "en" ? "ar" : "en";
  labelTheme();
  store.set("ow.lang", lang);
  splitWords();
  setScreens();
  drawBars();
}

/* Paragraphs that light up word by word. Split at spaces only, so Arabic letters stay joined. */
let wordSets = [];
function splitWords() {
  if (calm) return;
  wordSets = $$("[data-words]").map((p) => {
    const words = p.textContent.trim().split(/\s+/);
    p.textContent = "";
    const parts = words.map((w, i) => {
      const s = document.createElement("i");
      s.textContent = w;
      p.append(s, i < words.length - 1 ? " " : "");
      return s;
    });
    return { p, parts, last: -1 };
  });
}

/* ---------- theme ---------- */

function labelTheme() {
  $("#themeBtn").setAttribute("aria-label", root.lang === "en"
    ? (isLight() ? "Switch to dark theme" : "Switch to light theme")
    : (isLight() ? "التبديل للوضع الليلي" : "التبديل للوضع الفاتح"));
}
function setTheme(t) {
  root.dataset.theme = t;
  store.set("ow.theme", t);
  labelTheme();
  setScreens();
}

/* ---------- project screens ---------- */

const shots = $$("#screen img");
function setScreens() {
  const v = `${root.lang}-${root.dataset.theme}`;
  shots.forEach((img, i) => {
    const src = `img/loyalty/${img.dataset.view}-${v}.webp`;
    if (i === 0) img.src = src; else { img.loading = "lazy"; img.src = src; }
  });
  buildShapes();
  shots[0].decode().then(buildShapes, () => { /* no picture: the other shapes still work */ });
}

let view = 0;
const viewButtons = $$("[data-go]");
function setView(i) {
  if (i === view) return;
  shots.forEach((s, k) => { s.classList.toggle("was", k === view); s.classList.toggle("on", k === i); });
  view = i;
  viewButtons.forEach((b, k) => b.setAttribute("aria-pressed", k === i));
}

/* ---------- pixel canvas and scroll scenes ---------- */

const el = { hero: $("#hero"), name: $(".px-name"), stage: $("#stage"), screen: $("#screen"), contact: $("#contact"), hello: $(".px-hello"), jobs: $("#experience"), certs: $("#certs"), kit: $("#tools"), skills: $("#skills") };
const px = createPixels(calm);
let ready = false;

/* Pinning needs room: drop it for reduced motion and very short windows. */
const setStatic = () => root.classList.toggle("static", calm || innerHeight < 560);
setStatic();

const rail = $(".rail");
let builds = 0;
async function buildShapes() {
  if (!px) return;
  const id = ++builds;
  await Promise.all([document.fonts.load("900 80px Alexandria", "OMAR"), document.fonts.load("900 80px Alexandria", "عمر")]);
  if (id !== builds) return;
  const light = isLight(), box = (e) => [e.clientWidth, e.clientHeight];
  px.resize();
  px.text("name", dict.pixelName, ...box(el.name), light);
  px.text("hello", dict.pixelHello, ...box(el.hello), light);
  px.field(light);
  if (shots[0].complete && shots[0].naturalWidth) px.image("screen", shots[0], ...box(el.screen), isRtl(), light);
  root.classList.add("px-on");
  ready = true;
  wake();
}

const rectOf = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), e.clientWidth, e.clientHeight]; };
let mx = -9999, my = -9999, push = 0, pushTo = 0, vel = 0, lastY = scrollY, t0 = 0, awake = false, lastT = 0;
if (mouse && !calm) addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; pushTo = 46; }, { passive: true });
document.addEventListener("pointerleave", () => { pushTo = 0; });

function wake() { if (!awake) { awake = true; requestAnimationFrame(frame); } }

function frame(now) {
  awake = false;
  const vh = innerHeight, dt = Math.min(.05, (now - lastT) / 1000 || .016);
  lastT = now;
  if (!t0 && ready) t0 = now;
  const dy = scrollY - lastY; lastY = scrollY;
  vel += (clamp(dy * .35, -16, 16) - vel) * .22;
  push += (pushTo - push) * .1;
  if (calm) { vel = push = 0; }

  const stage = el.stage.getBoundingClientRect(), contact = el.contact.getBoundingClientRect();
  const pinned = !root.classList.contains("static");
  scenes(vh, stage, pinned);
  chrome(vh);

  if (px && ready) {
    let from = "name", to = "screen", t = 0, fr = el.name, tr = el.screen, opacity = 1;
    const full = [0, 0, innerWidth, vh];
    const tScreen = clamp((vh * .98 - stage.top) / (vh * .98));
    const tField = clamp((vh * 1.02 - stage.bottom) / (vh * .8));
    /* finish forming by the time the page runs out of scroll */
    const rest = Math.max(vh * .15, contact.top - (root.scrollHeight - vh - scrollY) + vh * .04);
    const tHello = clamp((vh * .95 - contact.top) / (vh * .95 - rest));
    if (tHello > 0) { from = "field"; to = "hello"; fr = full; tr = el.hello; t = tHello; }
    else if (tField > 0) { from = "screen"; to = "field"; fr = el.screen; tr = full; t = tField; }
    else t = tScreen;

    const covered = () => { const j = el.jobs.getBoundingClientRect(), k = el.kit.getBoundingClientRect(); return j.top <= 0 && k.bottom >= vh; };
    if (calm) {
      /* reduced motion: shapes stay where they belong, nothing flies */
      if (from === "field") { from = "hello"; fr = tr; } else { opacity = from === "name" ? 1 : 0; tr = fr; }
      to = from; tr = fr; t = 0;
    } else if (from === "name" && t >= 1) {
      opacity = 1 - clamp(real * 1.6 - .6);
    } else opacity = 1 - .4 * Math.sin(Math.PI * t); /* keep text readable while points are in flight */

    if (!covered()) px.draw({
      from, to, t, light: isLight(), opacity,
      fromRect: Array.isArray(fr) ? fr : rectOf(fr), toRect: Array.isArray(tr) ? tr : rectOf(tr),
      intro: calm ? 1 : clamp((now - t0) / 2100), time: now / 1000, vel, push, mx, my
    });
  }
  if (!calm && !document.hidden) wake();
}

/* Corner controls: out of the way while reading down, back when scrolling up.
   Below the hero they sit on a solid bar, so they never tangle with text. */
const corners = $(".corners");
let anchorY = scrollY;
function chrome(vh) {
  const y = scrollY;
  if (y < vh * .5) { corners.classList.remove("is-away", "is-bar"); anchorY = y; }
  else if (y > anchorY + 24) { corners.classList.add("is-away", "is-bar"); anchorY = y; }
  else if (y < anchorY - 24) { corners.classList.remove("is-away"); anchorY = y; }
  const j = el.jobs.getBoundingClientRect(), c = el.certs.getBoundingClientRect();
  rail.classList.toggle("on-ink", j.top < vh / 2 && c.top > vh / 2);
}

/* Everything on the page that follows scroll, apart from the canvas. */
let real = 0;
const beams = { box: $(".beams-in"), r: $(".cr"), g: $(".cg"), b: $(".cb") };
const chans = $$(".chan");
const jobs = $$(".job");
function scenes(vh, stage, pinned) {
  if (pinned) {
    const p = clamp(-stage.top / (stage.height - vh));
    const out = clamp((vh * 1.02 - stage.bottom) / (vh * .12));
    real = clamp((p - .03) / .1) * (1 - out);
    el.screen.style.setProperty("--real", real.toFixed(3));
    if (stage.top < vh && stage.bottom > 0) setView(p < .42 ? 0 : p < .7 ? 1 : 2);
  } else real = 1;
  if (calm) return;

  wordSets.forEach((s) => {
    const r = s.p.getBoundingClientRect();
    if (r.top > vh || r.bottom < 0) return;
    const n = s.parts.length, p = clamp((vh * .86 - r.top) / (vh * .42 + r.height * .7)) * (n + 5), step = Math.round(p * 10);
    if (step === s.last) return;
    s.last = step;
    s.parts.forEach((w, i) => { w.style.opacity = clamp(.2 + (p - i) / 5, .2, 1); });
  });

  const sk = el.skills.getBoundingClientRect();
  if (sk.top < vh && sk.bottom > 0) {
    /* the three lights travel in from apart, meet, and the one being read grows */
    const meet = 1 - Math.pow(1 - clamp((vh * .9 - beams.box.getBoundingClientRect().top) / (vh * .75)), 3);
    const size = beams.r.offsetWidth, far = (1 - meet) * size * 1.1;
    let on = -1;
    chans.forEach((c, i) => { if (c.getBoundingClientRect().top < vh * .62) on = i; });
    [["r", -90], ["g", 150], ["b", 30]].forEach(([k, deg], i) => {
      const a = deg * Math.PI / 180, d = size * .3 + (k === "r" ? 0 : far), e = beams[k];
      const goal = on === i ? 1.22 : on < 0 ? 1 : .86;
      e._s = (e._s || 1) + (goal - (e._s || 1)) * .09;
      e.style.transform = `translate(${(Math.cos(a) * d).toFixed(1)}px,${(Math.sin(a) * d).toFixed(1)}px) scale(${e._s.toFixed(3)})`;
    });
  }

  /* job titles gain weight as their panel arrives */
  jobs.forEach((j) => {
    const top = j.getBoundingClientRect().top;
    if (top > vh || top < -vh) return;
    const h = j._h || (j._h = $("h3", j)), wt = Math.round(100 + 800 * clamp(1 - (top - vh * .1) / (vh * .75)));
    if (h._w !== wt) { h._w = wt; h.style.fontWeight = wt; }
  });
}

if (calm) ["scroll", "resize"].forEach((e) => addEventListener(e, wake, { passive: true }));
document.addEventListener("visibilitychange", wake);
let rz = 0, rw = innerWidth, rh = innerHeight;
addEventListener("resize", () => {
  /* phones fire resize while the address bar slides; ignore those */
  if (innerWidth === rw && Math.abs(innerHeight - rh) < 130) return;
  clearTimeout(rz);
  rz = setTimeout(() => { rw = innerWidth; rh = innerHeight; setStatic(); buildShapes(); }, 160);
});
/* Shapes are drawn for an exact box. Redraw if that box settles at another size (fonts, copy, images). */
const boxes = new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(() => { rw = innerWidth; rh = innerHeight; setStatic(); buildShapes(); }, 160); });
if (px) [el.name, el.hello, el.screen].forEach((e) => boxes.observe(e));
if (px) px.canvas.addEventListener("webglcontextlost", () => { ready = false; root.classList.remove("px-on"); px.canvas.remove(); });

viewButtons.forEach((b, i) => b.addEventListener("click", () => {
  if (root.classList.contains("static")) { setView(i); return; }
  const r = el.stage.getBoundingClientRect(), p = [.24, .56, .84][i];
  scrollTo({ top: scrollY + r.top + p * (r.height - innerHeight) });
}));

/* ---------- switches ---------- */

let switching = false;
$("#langBtn").addEventListener("click", async () => {
  const next = root.lang === "en" ? "ar" : "en";
  if (calm || document.hidden) { applyLang(next); return; }
  if (switching) return;
  switching = true;
  /* three channels cover the screen, the page changes underneath, they leave */
  const s = document.createElement("div");
  s.className = "sweep";
  document.body.append(s);
  const side = isRtl() ? ["right", "left"] : ["left", "right"];
  const bars = ["--c1", "--c2", "--c3"].map((c) => { const i = document.createElement("i"); i.style.background = `var(${c})`; s.append(i); return i; });
  const run = (from, to, origin, ease) => Promise.all(bars.map((b, i) => {
    b.style.transformOrigin = origin;
    return b.animate({ transform: [`scaleX(${from})`, `scaleX(${to})`] }, { duration: 340, delay: i * 70, easing: ease, fill: "both" }).finished;
  }));
  try {
    await run(0, 1, side[0], "cubic-bezier(.65, 0, .35, 1)");
    applyLang(next);
    await run(1, 0, side[1], "cubic-bezier(.65, 0, .35, 1)");
  } finally { s.remove(); switching = false; }
});

let themeGoal = null;
$("#themeBtn").addEventListener("click", (e) => {
  const next = (themeGoal || root.dataset.theme) === "dark" ? "light" : "dark";
  if (!document.startViewTransition || calm || document.hidden) { setTheme(next); return; }
  themeGoal = next;
  const b = e.currentTarget.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const vt = document.startViewTransition(() => setTheme(next));
  vt.finished.finally(() => { if (themeGoal === next) themeGoal = null; });
  vt.ready.then(() => root.animate(
    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
    { duration: 640, easing: "cubic-bezier(.65, 0, .35, 1)", pseudoElement: "::view-transition-new(root)" }
  )).catch(() => {});
});

/* ---------- navigation ---------- */

const spies = $$("[data-spy]");
const setActive = (id) => spies.forEach((a) => {
  const on = a.dataset.spy === id;
  a.classList.toggle("is-active", on);
  if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
});
const spy = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.target === el.hero) rail.classList.toggle("is-open", e.isIntersecting);
  if (e.isIntersecting) setActive(e.target.id);
}), { rootMargin: "-45% 0px -50% 0px" });
[el.hero, ...spies.map((a) => document.getElementById(a.dataset.spy))].forEach((s) => spy.observe(s));

/* headings line their channels up once, on arrival */
const arrive = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add("in"); arrive.unobserve(e.target); }
}), { rootMargin: "0px 0px -14% 0px" });
$$(".conv").forEach((h) => arrive.observe(h));

/* ---------- pointer details (real mouse only) ---------- */

if (mouse && !calm) {
  $$("[data-magnet]").forEach((b) => {
    b.addEventListener("pointermove", (e) => {
      const r = b.getBoundingClientRect();
      b.firstElementChild.style.transform = `translate(${((e.clientX - r.left) / r.width - .5) * 14}px,${((e.clientY - r.top) / r.height - .5) * 10}px)`;
    });
    b.addEventListener("pointerleave", () => { b.firstElementChild.style.transform = ""; });
  });
  const cert = $(".cert-media");
  cert.addEventListener("pointermove", (e) => {
    const r = cert.getBoundingClientRect();
    cert.style.transform = `rotateY(${((e.clientX - r.left) / r.width - .5) * 9}deg) rotateX(${(.5 - (e.clientY - r.top) / r.height) * 7}deg)`;
  });
  cert.addEventListener("pointerleave", () => { cert.style.transform = ""; });
}

/* ---------- project 2: the deal slider ---------- */

const range = $("#dealRange"), steps = $$("#deal li"), deal = $("#deal");
function moveDeal() {
  const v = range.value / 50;
  steps.forEach((s, i) => s.style.setProperty("--wt", Math.round(100 + 800 * Math.pow(clamp(1 - Math.abs(v - i)), 1.4))));
  const at = Math.round(v);
  deal.style.setProperty("--deal", `var(--c${at + 1})`);
  range.setAttribute("aria-valuetext", steps[at].textContent);
}
range.addEventListener("input", moveDeal);

/* ---------- project 3: barcode ---------- */

const bars = $("#bars"), input = $("#barInput"), note = $("#barNote");
function drawBars() {
  const text = input.value, ok = text === "" || valid(text);
  note.textContent = ok ? dict.barNote : dict.barBad;
  input.setAttribute("aria-invalid", String(!ok));
  if (!ok || !text) return;
  const code = code128(text), old = bars.childElementCount;
  bars.setAttribute("viewBox", `0 0 ${code.width} 100`);
  bars.replaceChildren(...code.bars.map(([x, w]) => {
    const r = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    for (const [k, v] of [["x", x], ["width", w], ["height", 100]]) r.setAttribute(k, v);
    return r;
  }));
  if (!calm && old) [...bars.children].slice(old - 12 > 0 ? old - 12 : 0).forEach((r, i) => r.animate(
    { transform: ["scaleY(0)", "scaleY(1)"] }, { duration: 380, delay: Math.min(i * 9, 240), easing: "cubic-bezier(.16, 1, .3, 1)", fill: "backwards" }));
}
input.addEventListener("input", drawBars);

/* ---------- certificate viewer ---------- */

const lb = $("#lightbox"), certLink = $(".cert-media");
const unlock = () => root.classList.remove("lb-open");
certLink.addEventListener("click", (e) => {
  e.preventDefault();
  $("#lbImg").src = certLink.getAttribute("href");
  $("#lbImg").alt = $("img", certLink).alt;
  lb.showModal();
  root.classList.add("lb-open");
});
const closeLb = () => { lb.close(); unlock(); };
$("#lbClose").addEventListener("click", closeLb);
lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });
lb.addEventListener("cancel", unlock);
lb.addEventListener("close", unlock);

/* ---------- copy buttons ---------- */

function legacyCopy(text) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.cssText = "position:fixed;opacity:0";
  document.body.append(ta);
  ta.select();
  const ok = document.execCommand("copy");
  ta.remove();
  if (!ok) throw new Error("copy refused");
}
$$(".copy").forEach((b) => {
  const label = b.firstElementChild, status = $("#copyStatus");
  let timer = 0;
  b.addEventListener("click", async () => {
    let ok = true;
    try { await navigator.clipboard.writeText(b.dataset.copy); } catch { try { legacyCopy(b.dataset.copy); } catch { ok = false; } }
    b.classList.toggle("is-done", ok);
    b.classList.toggle("is-fail", !ok);
    label.textContent = status.textContent = ok ? dict.copyDone : dict.copyFail;
    clearTimeout(timer);
    timer = setTimeout(() => { b.classList.remove("is-done", "is-fail"); label.textContent = dict.copyIdle; status.textContent = ""; }, 1800);
  });
});

/* ---------- start ---------- */

applyLang(store.get("ow.lang") === "en" ? "en" : "ar");
moveDeal();
if (!px) root.classList.add("no-gl");
wake();
