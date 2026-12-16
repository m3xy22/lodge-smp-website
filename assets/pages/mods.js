document.addEventListener("DOMContentLoaded", () => {
    const groups = [
      { title: "Build & automate", ids: ["create", "structures"] },
      { title: "Wildlife & world", ids: ["naturalist", "treecap", "ores"] },
      { title: "Comfort", ids: ["jei", "zoom", "punchy"] },
      { title: "The whole thing", ids: ["pack"] },
    ];
    const byId = Object.fromEntries(LODGE_MODS.map((m) => [m.id, m]));
    const inv = document.querySelector("[data-inventory]");
    const det = document.querySelector("[data-detail]");
    inv.innerHTML = groups.map((g) => {
      const slots = [...g.ids.map((id) => byId[id]), ...Array(5 - g.ids.length).fill(null)];
      return `<h4>${esc(g.title)}</h4><div class="inv-row">${slots.map((m) => m
        ? `<button class="slot" type="button" data-id="${m.id}" aria-label="${esc(m.name)}">${PixelIcons.svg(m.icon)}</button>`
        : `<span class="slot is-empty" aria-hidden="true"></span>`).join("")}</div>`;
    }).join("");
    const show = (id) => {
      const m = byId[id];
      inv.querySelectorAll(".slot[data-id]").forEach((s) => { s.classList.toggle("is-active", s.dataset.id === id); s.setAttribute("aria-pressed", s.dataset.id === id); });
      det.innerHTML = `<div class="big">${PixelIcons.svg(m.icon)}</div><span class="kind">${esc(m.kind)}</span><h3>${esc(m.name)}</h3><p>${esc(m.text)}</p>
        <div class="tags">${m.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
        ${m.link ? `<p class="mt-l"><a class="btn btn--moss" href="${esc(safeUrl(m.link))}" target="_blank" rel="noopener noreferrer">Open on Modrinth</a></p>` : ""}`;
    };
    inv.addEventListener("click", (e) => { const s = e.target.closest(".slot[data-id]"); if (s) show(s.dataset.id); });
    show("create");
  });
