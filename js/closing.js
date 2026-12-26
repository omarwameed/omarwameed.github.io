/* Certificate viewer, contact lens and copy buttons. */

export function initCertificate(link, dialog) {
  /* the lamp follows the pointer across the sheet */
  link.addEventListener("pointermove", (e) => {
    const r = link.getBoundingClientRect();
    link.style.setProperty("--x", `${((e.clientX - r.left) / r.width * 100).toFixed(1)}%`);
    link.style.setProperty("--y", `${((e.clientY - r.top) / r.height * 100).toFixed(1)}%`);
  });
  if (!dialog.showModal) return;
  const big = dialog.querySelector("img"), small = link.querySelector("img");
  link.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    big.src = small.currentSrc || small.src;
    big.alt = small.alt;
    dialog.showModal();
  });
  dialog.addEventListener("click", (e) => { if (e.target !== big) dialog.close(); });
}

export function initMail(mail, calm) {
  if (calm) return;
  mail.classList.add("wait");
  new IntersectionObserver(([e], seen) => {
    if (!e.isIntersecting) return;
    seen.disconnect();
    mail.classList.add("is-open");
    mail.classList.remove("wait");
  }, { rootMargin: "0px 0px -22% 0px" }).observe(mail);
}

function copyOld(text) {
  const box = Object.assign(document.createElement("textarea"), { value: text });
  box.style.cssText = "position:fixed;opacity:0";
  document.body.append(box);
  box.select();
  const ok = document.execCommand("copy");
  box.remove();
  if (!ok) throw new Error("copy refused");
}

export function initCopy(buttons, status, t) {
  buttons.forEach((b) => {
    let back = 0;
    b.addEventListener("click", async () => {
      let ok = true;
      try { await navigator.clipboard.writeText(b.dataset.copy); }
      catch { try { copyOld(b.dataset.copy); b.focus(); } catch { ok = false; } }
      b.textContent = status.textContent = t(ok ? "copyDone" : "copyFail");
      b.classList.toggle("is-done", ok);
      b.classList.toggle("is-bad", !ok);
      clearTimeout(back);
      back = setTimeout(() => { b.textContent = t("copyIdle"); status.textContent = ""; b.classList.remove("is-done", "is-bad"); }, 2200);
    });
  });
}
