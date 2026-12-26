/* Skills focus and the experience list. */

/* The skill group crossing the middle of the screen gets its name in focus. */
export function initSkills(groups) {
  const near = new IntersectionObserver((list) => list.forEach((e) => e.target.classList.toggle("is-near", e.isIntersecting)), { rootMargin: "-35% 0px -45% 0px" });
  groups.forEach((g) => near.observe(g));
}

/* One role open at a time. */
export function initJobs(root) {
  const jobs = [...root.querySelectorAll(".job")];
  const open = (job) => jobs.forEach((j) => {
    j.classList.toggle("is-open", j === job);
    j.querySelector("button").setAttribute("aria-expanded", j === job);
  });
  jobs.forEach((j) => j.querySelector("button").addEventListener("click", () => {
    if (j.classList.contains("is-open")) return;
    const y = j.getBoundingClientRect().top;
    open(j);
    /* on phones a closing role above would pull the page: keep the tapped name in place */
    scrollBy({ top: j.getBoundingClientRect().top - y, behavior: "instant" });
  }));
  open(jobs[0]);
}
