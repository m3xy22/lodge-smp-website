/* Underground layers: generated block textures for sections, jagged edges between them,
   glowing ores in deepslate, and a Y-level depth meter while you scroll. */
(function () {
  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

  const PAL = {
    dirt:      { base: "#1f150e", spots: ["#271a11", "#18100a", "#2c1e14"] },
    stone:     { base: "#16181d", spots: ["#1c1f25", "#111317", "#20232a"] },
    deepslate: { base: "#0f1015", spots: ["#14161c", "#0a0b0e", "#181a20"], streak: true },
    bedrock:   { base: "#0c0c0e", spots: ["#1b1b1f", "#040405", "#121215"] },
  };
  const SCALE = 4; // css px per texture pixel

  function paint(g, pal, w, h, r, test) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (test && !test(x, y)) continue;
        let c = pal.base;
        const n = r();
        if (n > 0.55) c = pal.spots[Math.floor(r() * pal.spots.length)];
        if (pal.streak && y % 4 === 0 && n > 0.3) c = pal.spots[2];
        g.fillStyle = c; g.fillRect(x, y, 1, 1);
      }
    }
  }

  const cache = {};
  function tile(name) {
    if (cache[name]) return cache[name];
    const c = document.createElement("canvas"); c.width = c.height = 16;
    paint(c.getContext("2d"), PAL[name], 16, 16, rng(name.length * 977));
    return (cache[name] = c.toDataURL());
  }

  function edge(from, to, seed) {
    const W = 40, H = 4;
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d"), r = rng(seed);
    const cut = []; for (let x = 0; x < W; x++) cut[x] = Math.floor(r() * (H + 1));
    paint(g, PAL[to], W, H, r);
    paint(g, PAL[from], W, H, r, (x, y) => y < cut[x]);
    return c.toDataURL();
  }

  document.querySelectorAll("[data-strata]").forEach((el) => {
    const name = el.dataset.strata;
    el.style.backgroundColor = PAL[name].base;
    el.style.backgroundImage = `url(${tile(name)})`;
    el.style.backgroundSize = `${16 * SCALE}px`;
  });

  document.querySelectorAll(".edge").forEach((el, i) => {
    el.style.backgroundImage = `url(${edge(el.dataset.from, el.dataset.to, 101 + i * 31)})`;
    el.style.backgroundSize = `${40 * SCALE}px ${4 * SCALE}px`;
  });

  // ores
  const ORES = [["#5fe3e0", "#2aa7a5"], ["#3fd17a", "#1f8a4c"], ["#f5c542", "#a87a14"], ["#ff4a3d", "#9e1d14"]];
  document.querySelectorAll("[data-ores]").forEach((sec) => {
    const r = rng(7);
    const block = 16 * SCALE;
    const place = () => {
      sec.querySelectorAll(".ore").forEach((o) => o.remove());
      const cols = Math.floor(sec.clientWidth / block), rows = Math.floor(sec.clientHeight / block);
      const count = Math.max(6, Math.floor((cols * rows) / 14));
      const used = new Set();
      for (let i = 0; i < count; i++) {
        const cx = Math.floor(r() * cols), cy = Math.floor(r() * rows);
        if (used.has(cx + "," + cy)) continue;
        used.add(cx + "," + cy);
        const [hi, lo] = ORES[Math.floor(r() * (r() < 0.5 ? 2 : ORES.length))];
        const c = document.createElement("canvas"); c.width = c.height = 16;
        const g = c.getContext("2d");
        const ox = 3 + Math.floor(r() * 6), oy = 3 + Math.floor(r() * 6);
        for (let k = 0; k < 7; k++) {
          const x = ox + Math.floor(r() * 5), y = oy + Math.floor(r() * 5);
          g.fillStyle = r() < 0.4 ? hi : lo; g.fillRect(x, y, 2, 1);
          if (r() < 0.5) { g.fillStyle = hi; g.fillRect(x, y + 1, 1, 1); }
        }
        const o = document.createElement("span");
        o.className = "ore";
        o.style.cssText = `left:${cx * block}px;top:${cy * block}px;width:${block}px;height:${block}px;background-image:url(${c.toDataURL()});--glow:${hi};animation-delay:${(r() * 4).toFixed(2)}s`;
        sec.appendChild(o);
      }
    };
    place();
    let t; addEventListener("resize", () => { clearTimeout(t); t = setTimeout(place, 200); });
  });

  // depth meter
  const meter = document.querySelector(".depth");
  if (meter) {
    const yEl = meter.querySelector("[data-depth-y]"), lEl = meter.querySelector("[data-depth-layer]");
    const layers = [...document.querySelectorAll("[data-layer]")];
    const update = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? scrollY / max : 0;
      yEl.textContent = "Y " + Math.round(72 - p * 132);
      const mid = innerHeight * 0.5;
      const cur = layers.find((l) => { const b = l.getBoundingClientRect(); return b.top <= mid && b.bottom >= mid; });
      if (cur) lEl.textContent = cur.dataset.layer;
      meter.classList.toggle("is-on", scrollY > innerHeight * 0.6);
    };
    addEventListener("scroll", update, { passive: true }); update();
  }
})();
