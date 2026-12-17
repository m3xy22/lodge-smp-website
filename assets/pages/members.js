document.addEventListener("DOMContentLoaded", () => {
  const S = window.LODGE_SOCIALS;
  const ROLE_ORDER = { owner: 0, moderator: 1, creator: 2, member: 3 };
  const clean = (h) => String(h).trim().replace(/^@/, "").replace(/[^A-Za-z0-9._-]/g, "");

  const members = (window.LODGE_MEMBERS || [])
    .filter((m) => m && /^[A-Za-z0-9_]{1,16}$/.test(m.name))
    .map((m) => {
      const socials = Object.entries(m.socials || {})
        .filter(([k, v]) => S[k] && clean(v))
        .map(([k, v]) => ({ key: k, handle: clean(v), href: safeUrl(S[k].url(encodeURIComponent(clean(v)))) }));
      const role = String(m.role || "Member");
      return { name: m.name, role, roleKey: role.toLowerCase(), bio: m.bio ? String(m.bio) : "", socials };
    })
    .sort((a, b) => (ROLE_ORDER[a.roleKey] ?? 9) - (ROLE_ORDER[b.roleKey] ?? 9) || a.name.localeCompare(b.name));

  const has = (m, keys) => m.socials.some((s) => keys.includes(s.key));
  const FILTERS = [
    { id: "all", label: "Everyone", test: () => true },
    { id: "streamers", label: "Streamers", test: (m) => has(m, ["twitch", "kick"]) },
    { id: "youtube", label: "YouTube", test: (m) => has(m, ["youtube"]) },
    { id: "tiktok", label: "TikTok", test: (m) => has(m, ["tiktok"]) },
    { id: "staff", label: "Staff", test: (m) => ["owner", "moderator"].includes(m.roleKey) },
  ];

  const grid = document.querySelector("[data-lodgers]");
  const bar = document.querySelector("[data-filters]");
  const count = document.querySelector("[data-lodger-count]");

  const card = (m) => `
    <article class="lodger">
      <div class="lodger-stage">
        <img class="lodger-body" src="https://visage.surgeplay.com/full/512/${encodeURIComponent(m.name)}" alt="${esc(m.name)}'s Minecraft skin" loading="lazy" referrerpolicy="no-referrer">
        ${m.socials.length ? `<div class="socials">${m.socials.map((s) => `
          <a class="social" href="${esc(s.href)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(m.name)} on ${esc(S[s.key].label)}">${PixelIcons.svg(s.key)}</a>`).join("")}</div>` : ""}
      </div>
      <div class="lodger-info">
        <h3>${esc(m.name)}</h3>
        <span class="role role--${esc(m.roleKey)}">${esc(m.role)}</span>
      </div>
    </article>`;

  const joinCard = `
    <a class="lodger lodger--join" href="../apply/">
      <div class="lodger-stage">
        <img class="lodger-body ghost" src="https://visage.surgeplay.com/full/512/MHF_Steve" alt="" loading="lazy" referrerpolicy="no-referrer">
      </div>
      <div class="lodger-info">
        <h3>You?</h3>
        <span class="role role--member">Apply to join</span>
      </div>
    </a>`;

  let current = "all";
  function render() {
    const f = FILTERS.find((x) => x.id === current);
    const list = members.filter(f.test);
    grid.innerHTML = list.map(card).join("") + (current === "all" ? joinCard : "") +
      (list.length === 0 ? `<p class="empty">Nobody here yet. Streaming or making videos? Mention your channel in your application.</p>` : "");
    count.textContent = `${members.length} ${members.length === 1 ? "lodger" : "lodgers"}`;
    grid.querySelectorAll(".lodger-body").forEach((img) => img.addEventListener("error", () => {
      const name = img.src.split("/").pop();
      img.src = `https://mc-heads.net/body/${name}/240`;
    }, { once: true }));
    bar.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.f === current));
  }

  bar.innerHTML = FILTERS.map((f) => {
    const n = members.filter(f.test).length;
    if (n === 0 && f.id !== "all") return "";
    return `<button type="button" class="chip" data-f="${f.id}" aria-pressed="false">${esc(f.label)} <span>${n}</span></button>`;
  }).join("");
  bar.addEventListener("click", (e) => { const b = e.target.closest("button[data-f]"); if (b) { current = b.dataset.f; render(); } });
  render();
});
