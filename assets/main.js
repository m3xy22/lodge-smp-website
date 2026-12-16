(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  PixelIcons.hydrate();


  // header
  const head = $(".site-head");
  const onScroll = () => head && head.classList.toggle("is-solid", scrollY > 40);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  const toggle = $(".nav-toggle"), nav = $(".nav");
  toggle && toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", open);
  });

  // toast
  let toastEl, toastT;
  function toast(title, text, icon = "chest") {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast panel panel--night";
      toastEl.setAttribute("role", "status");
      document.body.appendChild(toastEl);
    }
    toastEl.innerHTML = `${PixelIcons.svg(icon)}<div><b>${esc(title)}</b><span>${esc(text)}</span></div>`;
    requestAnimationFrame(() => toastEl.classList.add("is-on"));
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove("is-on"), 2600);
  }

  // hotbar (homepage)
  const hotbar = $(".hotbar[data-hotbar]");
  if (hotbar) {
    const card = $(".item-card");
    const mods = window.LODGE_MODS;
    hotbar.innerHTML = mods.map((m, i) =>
      `<button class="slot" type="button" data-i="${i}" data-name="${esc(m.name)}" aria-label="${esc(m.name)}"><span class="num">${i + 1}</span>${PixelIcons.svg(m.icon)}</button>`
    ).join("");
    const select = (i) => {
      const m = mods[i];
      $$(".slot", hotbar).forEach((s, j) => { s.classList.toggle("is-active", i === j); s.setAttribute("aria-pressed", i === j); });
      card.innerHTML = `<div class="big">${PixelIcons.svg(m.icon)}</div>
        <div><div class="kind">${esc(m.kind)}</div><h3>${esc(m.name)}</h3><p>${esc(m.text)}</p>
        ${m.link ? `<p class="mt-s"><a class="btn btn--moss" href="${esc(safeUrl(m.link))}" target="_blank" rel="noopener noreferrer">Get it on Modrinth</a></p>` : ""}</div>`;
    };
    hotbar.addEventListener("click", (e) => { const s = e.target.closest(".slot"); if (s) select(+s.dataset.i); });
    let inView = false;
    new IntersectionObserver(([e]) => (inView = e.isIntersecting), { threshold: 0.4 }).observe(hotbar);
    addEventListener("keydown", (e) => {
      if (!inView || e.target.closest("input, textarea")) return;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= mods.length) select(n - 1);
    });
    hotbar.addEventListener("wheel", (e) => {
      e.preventDefault();
      const cur = $$(".slot", hotbar).findIndex((s) => s.classList.contains("is-active"));
      select((cur + (e.deltaY > 0 ? 1 : -1) + mods.length) % mods.length);
    }, { passive: false });
    select(0);
  }

  // reveal on scroll
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { threshold: 0.12 });
  $$(".reveal").forEach((el) => io.observe(el));

  window.LodgeToast = toast;
})();
