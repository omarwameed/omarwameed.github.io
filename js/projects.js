/* Project interactions: the loyalty screens and the barcode demo. */
import { code128, valid } from "./barcode.js";

export function initScreens(root) {
  const shots = [...root.querySelectorAll("[data-view]")], picks = [...root.querySelectorAll("[data-pick]")];
  function bring(b) {
    if (b.getAttribute("aria-pressed") === "true") return;
    /* the chosen screen moves to the front, the rest keep their order behind it */
    const order = shots.slice().sort((p, q) => p.dataset.depth - q.dataset.depth);
    const front = order.find((s) => s.dataset.view === b.dataset.pick);
    [front, ...order.filter((s) => s !== front)].forEach((s, i) => { s.dataset.depth = i; });
    picks.forEach((x) => x.setAttribute("aria-pressed", x === b));
  }
  picks.forEach((b) => b.addEventListener("click", () => bring(b)));

  /* a screen at the back comes forward when touched; a swipe goes to the next or previous one */
  const stage = root.querySelector(".stage"), now = () => picks.findIndex((b) => b.getAttribute("aria-pressed") === "true");
  let from = null;
  stage.addEventListener("pointerdown", (e) => { from = e.clientX; });
  stage.addEventListener("pointercancel", () => { from = null; });
  stage.addEventListener("pointerup", (e) => {
    if (from === null) return;
    const moved = (e.clientX - from) * (document.documentElement.dir === "rtl" ? -1 : 1);
    from = null;
    if (Math.abs(moved) > 36) bring(picks[(now() + (moved < 0 ? 1 : picks.length - 1)) % picks.length]);
    else if (e.target.dataset.view) bring(picks.find((b) => b.dataset.pick === e.target.dataset.view));
  });
  stage.addEventListener("dragstart", (e) => e.preventDefault());

  return (lang) => shots.forEach((s) => { s.src = `img/loyalty/${s.dataset.view}-${lang}-light.webp`; });
}

export function initBarcode(root, { t, calm }) {
  const svg = root.querySelector(".bars"), input = root.querySelector("input"), note = root.querySelector("#barNote");
  let shown = "";
  function draw() {
    const text = input.value.trim(), bad = text !== "" && !valid(text);
    input.setAttribute("aria-invalid", bad);
    note.textContent = t(bad ? "barBad" : "barNote");
    if (bad || !text || text === shown) return;
    shown = text;
    const { width, bars } = code128(text);
    svg.setAttribute("viewBox", `0 0 ${width} 10`);
    svg.innerHTML = `<path d="${bars.map(([x, w]) => `M${x} 0h${w}v10h-${w}z`).join("")}"/>`;
    if (!calm) svg.animate({ filter: ["blur(9px)", "blur(0)"], opacity: [.5, 1] }, { duration: 500, easing: "cubic-bezier(.16, 1, .3, 1)" });
  }
  input.addEventListener("input", draw);
  draw();

  const scan = root.querySelector(".scan"), beam = scan.querySelector("i");
  if (!calm) {
    scan.classList.add("wait");
    new IntersectionObserver(([e], seen) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      scan.classList.remove("wait");
      const time = { duration: 1300, easing: "cubic-bezier(.45, 0, .25, 1)" };
      svg.animate({ clipPath: ["inset(0 100% 0 0)", "inset(0 0 0 0)"] }, time);
      beam.animate({ transform: ["none", `translateX(${scan.clientWidth}px)`], opacity: [1, 1] }, time);
    }, { threshold: .45 }).observe(scan);
  }
  return draw;
}
