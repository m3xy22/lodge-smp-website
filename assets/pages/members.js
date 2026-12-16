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

  const card = (m, i) => `
    <article class="lodger panel">
      <div class="lodger-stage">
        <span class="nametag">${esc(m.name)}</span>
        <img class="lodger-body" src="https://mc-heads.net/body/${encodeURIComponent(m.name)}/160" alt="${esc(m.name)}'s Minecraft skin" width="80" height="160" loading="lazy" referrerpolicy="no-referrer">
      </div>
      <div class="lodger-info">
        <span class="role role--${esc(m.roleKey)}">${esc(m.role)}</span>
        <h3>${esc(m.name)}</h3>
        ${m.bio ? `<p>${esc(m.bio)}</p>` : ""}
        ${m.socials.length ? `<div class="socials">${m.socials.map((s) => `
          <a class="social" href="${esc(s.href)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(m.name)} on ${esc(S[s.key].label)}" data-tip="${esc(S[s.key].label)}">${PixelIcons.svg(s.key)}</a>`).join("")}</div>`
        : `<p class="no-socials">No socials yet.</p>`}
      </div>
    </article>`;

  const joinCard = `
    <a class="lodger lodger--join panel" href="../apply/">
      <div class="lodger-stage">
        <span class="nametag">You?</span>
        <img class="lodger-body ghost" src="https://mc-heads.net/body/MHF_Steve/160" alt="" width="80" height="160" loading="lazy" referrerpolicy="no-referrer">
      </div>
      <div class="lodger-info">
        <span class="role role--member">Open spot</span>
        <h3>Your card here</h3>
        <p>Apply, get whitelisted, and you'll show up on this wall.</p>
        <span class="join-cta">Apply to join &rarr;</span>
      </div>
    </a>`;

  let current = "all";
  function render() {
    const f = FILTERS.find((x) => x.id === current);
    const list = members.filter(f.test);
    grid.innerHTML = list.map(card).join("") + (current === "all" ? joinCard : "") +
      (list.length === 0 ? `<p class="empty">Nobody here yet. Streaming or making videos? Mention your channel in your application.</p>` : "");
    count.textContent = `${members.length} ${members.length === 1 ? "lodger" : "lodgers"}`;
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
