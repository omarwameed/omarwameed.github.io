/* Brings [data-focus] elements into focus once, when they arrive on screen.
   Give siblings style="--i:1", "--i:2" to follow one another. */
export function initFocus(root = document) {
  const items = root.querySelectorAll("[data-focus]:not(.is-clear)");
  const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("is-clear");
    seen.unobserve(e.target);
  }), { rootMargin: "0px 0px -12% 0px" });
  items.forEach((el) => seen.observe(el));
  return () => seen.disconnect();
}
