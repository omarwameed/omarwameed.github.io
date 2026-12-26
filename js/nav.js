/* Moves the mark on the scale with the page and names the current section. */
export function initNav(scale) {
  const mark = scale.querySelector("i"), links = [...scale.querySelectorAll("a")];
  const stops = links.map((a) => ({ a, el: document.getElementById(a.hash.slice(1)) }));
  let raf = 0, at = [];

  function measure() {
    const end = document.documentElement.scrollHeight - innerHeight, box = scale.getBoundingClientRect();
    at = stops.filter((s) => s.a.offsetWidth).map((s) => {
      const r = s.a.getBoundingClientRect();
      return { a: s.a, x: r.left - box.left + r.width / 2, y: s.el.id === "top" ? 0 : Math.min(end, s.el.getBoundingClientRect().top + scrollY) };
    });
    update();
  }
  function update() {
    raf = 0;
    if (!at.length) return;
    let i = 0;
    while (i < at.length - 1 && scrollY >= at[i + 1].y - 2) i++;
    const a = at[i], b = at[i + 1], t = b ? Math.min(1, Math.max(0, (scrollY - a.y) / Math.max(1, b.y - a.y))) : 0;
    /* rests on a name for most of the section, then crosses over */
    const m = Math.max(0, (t - .55) / .45), e = m * m * (3 - 2 * m);
    mark.style.transform = `translateX(${(a.x + (b ? (b.x - a.x) * e : 0)).toFixed(1)}px)`;
    /* on phones the start has no name on the scale, so the mark waits */
    mark.style.opacity = a.y > 0 && scrollY < a.y - innerHeight * .5 ? 0 : 1;
    const now = b && e > .5 ? b.a : a.a;
    links.forEach((l) => (l === now && (i || e > .5 || now.hash === "#top" ) ? l.setAttribute("aria-current", "true") : l.removeAttribute("aria-current")));
  }
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  new ResizeObserver(measure).observe(document.body);
  addEventListener("resize", measure);
  document.fonts.ready.then(measure);
  return measure;
}
