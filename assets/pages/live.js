/* Lodge Live: channels come from LODGE_MEMBERS (assets/members.js).
   Anyone with a twitch or kick handle gets a channel; every social shows up in the feed. */
document.addEventListener("DOMContentLoaded", () => {
  const S = window.LODGE_SOCIALS;
  const ROLE_ORDER = { owner: 0, moderator: 1, creator: 2, member: 3 };
  const STREAM = ["twitch", "kick"];
  const REFRESH_MS = 120000;
  const clean = (h) => String(h).trim().replace(/^@/, "").replace(/[^A-Za-z0-9._-]/g, "");
  const enc = encodeURIComponent;
  const icon = (k) => PixelIcons.svg(k);
  const head = (name, size) => `https://mc-heads.net/avatar/${enc(name)}/${size}`;

  const members = (window.LODGE_MEMBERS || [])
    .filter((m) => m && /^[A-Za-z0-9_]{1,16}$/.test(m.name))
    .map((m) => {
      const socials = Object.entries(m.socials || {})
        .filter(([k, v]) => S[k] && clean(v))
        .map(([k, v]) => ({ key: k, handle: clean(v), href: safeUrl(S[k].url(enc(clean(v)))) }));
      const role = String(m.role || "Member");
      return { name: m.name, role, roleKey: role.toLowerCase(), socials };
    })
    .sort((a, b) => (ROLE_ORDER[a.roleKey] ?? 9) - (ROLE_ORDER[b.roleKey] ?? 9) || a.name.localeCompare(b.name));

  const channels = members.flatMap((m) => m.socials
    .filter((s) => STREAM.includes(s.key))
    .map((s) => ({ id: `${s.key}:${s.handle}`, member: m, platform: s.key, handle: s.handle, href: s.href })));

  // status per channel id: { live: true | false | null, uptime, title, game }
  const status = new Map(channels.map((c) => [c.id, { live: c.platform === "twitch" ? undefined : null }]));
  let selected = null;
  let picked = false;          // the visitor chose a channel themselves
  const forced = new Set();    // offline channels the visitor asked to load anyway
  let embedded = null;         // id currently in the iframe

  const $ = (s) => document.querySelector(s);
  const screen = $("[data-screen]"), bar = $("[data-tvbar]"), list = $("[data-channels]");
  const onair = $("[data-onair]"), onairText = $("[data-onair-text]"), feed = $("[data-feed]");

  const platformLabel = (p) => S[p].label;
  const isLive = (c) => status.get(c.id).live === true;

  function badge(c) {
    const st = status.get(c.id);
    if (st.live === true) return `<span class="air air--live">Live</span>`;
    if (st.live === false) return `<span class="air">Offline</span>`;
    if (st.live === null) return `<span class="air air--unknown">On ${esc(platformLabel(c.platform))}</span>`;
    return `<span class="air air--checking">&hellip;</span>`;
  }

  function embedUrl(c) {
    if (c.platform === "twitch") return `https://player.twitch.tv/?channel=${enc(c.handle)}&parent=${enc(location.hostname)}&muted=true`;
    return `https://player.kick.com/${enc(c.handle)}?muted=true`;
  }

  function renderScreen() {
    if (!channels.length) {
      embedded = null;
      screen.innerHTML = `<div class="tv-off"><p class="tv-off-big">No signal</p><p>No channels yet. Streamers on the Lodge will show up here.</p></div>`;
      return;
    }
    const c = selected;
    const play = isLive(c) || forced.has(c.id);
    if (play) {
      if (embedded === c.id) return;
      const f = document.createElement("iframe");
      f.src = embedUrl(c);
      f.title = `${c.handle} on ${platformLabel(c.platform)}`;
      f.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media";
      f.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox");
      screen.replaceChildren(f);
      embedded = c.id;
      return;
    }
    embedded = null;
    const st = status.get(c.id);
    const msg = st.live === false ? `${esc(c.handle)} is offline right now.`
      : st.live === null ? `Live status isn't available for ${esc(platformLabel(c.platform))}.`
      : `Checking if ${esc(c.handle)} is live&hellip;`;
    screen.innerHTML = `
      <div class="tv-off">
        <img class="tv-off-head" src="${head(c.member.name, 96)}" alt="" width="96" height="96" referrerpolicy="no-referrer">
        <p class="tv-off-big">${st.live === false ? "Off air" : "Stand by"}</p>
        <p>${msg}</p>
        <div class="tv-off-actions">
          <button type="button" class="btn btn--fire" data-force>Load player</button>
          <a class="btn" href="${esc(c.href)}" target="_blank" rel="noopener noreferrer">${icon(c.platform)}Open on ${esc(platformLabel(c.platform))}</a>
        </div>
      </div>`;
  }

  function renderBar() {
    if (!selected) { bar.innerHTML = ""; return; }
    const c = selected, m = c.member, st = status.get(c.id);
    const extra = m.socials.filter((s) => s.key !== c.platform);
    const kofi = extra.find((s) => s.key === "kofi");
    const meta = st.live === true
      ? [st.game && `Playing <b>${esc(st.game)}</b>`, st.uptime && `live for ${esc(st.uptime)}`].filter(Boolean).join(" · ")
      : `${esc(platformLabel(c.platform))} · ${esc(c.handle)}`;
    bar.innerHTML = `
      <img class="tv-bar-head" src="${head(m.name, 48)}" alt="" width="48" height="48" referrerpolicy="no-referrer">
      <div class="tv-bar-main">
        <div class="tv-bar-name">${esc(m.name)} ${badge(c)} <span class="role role--${esc(m.roleKey)}">${esc(m.role)}</span></div>
        ${st.live === true && st.title ? `<p class="tv-bar-title">${esc(st.title)}</p>` : ""}
        <p class="tv-bar-meta">${meta}</p>
      </div>
      <div class="tv-bar-side">
        <div class="socials">${extra.filter((s) => s.key !== "kofi").map((s) => `
          <a class="social" href="${esc(s.href)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(m.name)} on ${esc(S[s.key].label)}" data-tip="${esc(S[s.key].label)}">${icon(s.key)}</a>`).join("")}
        </div>
        ${kofi ? `<a class="btn btn--tip" href="${esc(kofi.href)}" target="_blank" rel="noopener noreferrer">${icon("kofi")}Tip ${esc(m.name)}</a>` : ""}
      </div>`;
  }

  function renderList() {
    const sorted = [...channels].sort((a, b) => (isLive(b) - isLive(a)));
    list.innerHTML = sorted.map((c) => `
      <li><button type="button" class="ch${isLive(c) ? " is-live" : ""}" data-ch="${esc(c.id)}" aria-pressed="${c === selected}">
        <img src="${head(c.member.name, 40)}" alt="" width="40" height="40" loading="lazy" referrerpolicy="no-referrer">
        <span class="ch-text"><b>${esc(c.member.name)}</b><small>${icon(c.platform)}${esc(c.handle)}</small></span>
        ${badge(c)}
      </button></li>`).join("") + `
      <li><a class="ch ch--open" href="https://discord.gg/4DtjrRRU2F" target="_blank" rel="noopener noreferrer">
        <span class="ch-plus" aria-hidden="true">+</span>
        <span class="ch-text"><b>Open slot</b><small>More channels soon</small></span>
      </a></li>`;
  }

  function renderOnAir() {
    const n = channels.filter(isLive).length;
    const pending = channels.some((c) => status.get(c.id).live === undefined);
    onair.classList.toggle("is-live", n > 0);
    onairText.textContent = n > 0 ? `${n} ${n === 1 ? "channel" : "channels"} live now`
      : pending ? "Tuning in…" : "Nobody's live right now";
  }

  function renderFeed() {
    const tiles = members.flatMap((m) => m.socials.map((s) => ({ m, s })));
    feed.innerHTML = tiles.length ? tiles.map(({ m, s }) => `
      <a class="feed-tile panel feed-tile--${esc(s.key)}" href="${esc(s.href)}" target="_blank" rel="noopener noreferrer">
        <span class="feed-icon">${icon(s.key)}</span>
        <span class="feed-text"><b>${s.key === "kofi" ? "Tip on Ko-fi" : esc(S[s.key].label)}</b><small>${s.key === "youtube" || s.key === "tiktok" ? "@" : ""}${esc(s.handle)}</small></span>
        <span class="feed-who"><img src="${head(m.name, 24)}" alt="" width="24" height="24" loading="lazy" referrerpolicy="no-referrer">${esc(m.name)}</span>
      </a>`).join("")
      : `<p class="muted">No socials yet.</p>`;
  }

  function render() {
    if (!picked || !selected) selected = channels.find(isLive) || selected || channels[0] || null;
    renderScreen(); renderBar(); renderList(); renderOnAir();
  }

  // DecAPI sometimes returns its own server errors (SQL errors, stack traces, HTML)
  // as a normal 200 response. Anything matching this is treated as a failed request.
  const BAD = /SQLSTATE|Exception|Connection:|Duplicate entry|Integrity constraint|Stack trace|Whoops|Server Error|Internal Server|Bad Gateway|Service Unavailable|Too Many Requests|<\/?[a-z!]|\.php\b/i;

  async function text(url) {
    const r = await fetch(url, { credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer" });
    if (!r.ok) throw new Error(r.status);
    const body = (await r.text()).trim();
    if (!body || body.length > 300 || BAD.test(body)) throw new Error("bad response");
    return body.slice(0, 160);
  }

  async function check(c) {
    if (c.platform !== "twitch") return;
    const st = status.get(c.id);
    try {
      const up = await text(`https://decapi.me/twitch/uptime/${enc(c.handle)}`);
      const live = /\b(second|minute|hour|day)s?\b/i.test(up) && !/offline|error|not found|invalid|exception/i.test(up);
      const parts = up.split(/,\s*/).filter((x) => !/second/.test(x));
      st.live = live;
      st.uptime = live ? (parts.length ? parts.slice(0, 2).join(", ") : "a few seconds") : "";
    } catch {
      // keep the last known status if we had one; only fall back to "unknown" on first failure
      if (st.live === undefined) st.live = null;
    }
    render();
  }

  async function details(c) {
    const st = status.get(c.id);
    const [title, game] = await Promise.allSettled([
      text(`https://decapi.me/twitch/title/${enc(c.handle)}`),
      text(`https://decapi.me/twitch/game/${enc(c.handle)}`),
    ]);
    // on failure keep the last good value instead of showing junk
    if (title.status === "fulfilled") st.title = title.value;
    else if (st.title === undefined) st.title = "";
    if (game.status === "fulfilled") st.game = game.value;
    else if (st.game === undefined) st.game = "";
  }

  let busy = false;
  async function refresh(force) {
    if (busy || (document.hidden && force !== true)) return;
    busy = true;
    try {
      await Promise.all(channels.map(check));          // each channel renders as soon as it answers
      await Promise.all(channels.filter(isLive).map(details));
      render();
    } finally { busy = false; }
  }

  list.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-ch]");
    if (!b) return;
    selected = channels.find((c) => c.id === b.dataset.ch) || selected;
    picked = true;
    render();
    if (matchMedia("(max-width: 900px)").matches) screen.scrollIntoView({ behavior: "smooth", block: "center" });
  });
  screen.addEventListener("click", (e) => {
    if (!e.target.closest("[data-force]") || !selected) return;
    forced.add(selected.id);
    renderScreen();
  });

  renderFeed();
  render();
  refresh(true);
  setInterval(refresh, REFRESH_MS);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
});
