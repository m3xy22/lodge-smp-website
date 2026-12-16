/* Procedural pixel-art night scene: sky, moon, mountains, pines, the lodge, a campfire, smoke and fireflies.
   Drawn at low resolution and scaled up with nearest-neighbour. Usage: <canvas class="scene" data-scene="lodge|forest"> */
(function () {
  const H = 200; // logical pixel height
  const FPS = 14;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // deterministic PRNG so the world looks the same on every visit
  function rng(seed) {
    let s = seed >>> 0;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }

  const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

  function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }

  function init(canvas) {
    const mode = canvas.dataset.scene || "lodge";
    const ctx = canvas.getContext("2d");
    let W = 0, layers = null, stars = [], flies = [], smoke = [], embers = [], t = 0;
    let mx = 0, tmx = 0; // parallax
    const R = rng(1337);

    function size() {
      const r = canvas.getBoundingClientRect();
      W = Math.max(240, Math.ceil(H * (r.width / Math.max(1, r.height))));
      canvas.width = W; canvas.height = H;
      build();
    }

    function off(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

    function build() {
      const r = rng(42);
      const PAD = 24; // extra width for parallax
      // --- sky with dithered bands
      const sky = off(W, H);
      const sc = sky.getContext("2d");
      const img = sc.createImageData(W, H);
      const top = hex("#060914"), mid = hex("#141a3a"), low = hex("#3a2a52"), glow = hex("#7a3f45");
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          let f = y / (H * 0.8);
          const d = (BAYER[y & 3][x & 3] / 16 - 0.5) * 0.09;
          f = Math.min(1, Math.max(0, f + d));
          const q = Math.round(f * 7) / 7; // 8 bands
          let a, b, k;
          if (q < 0.55) { a = top; b = mid; k = q / 0.55; }
          else if (q < 0.85) { a = mid; b = low; k = (q - 0.55) / 0.3; }
          else { a = low; b = glow; k = (q - 0.85) / 0.15; }
          const i = (y * W + x) * 4;
          img.data[i] = a[0] + (b[0] - a[0]) * k;
          img.data[i + 1] = a[1] + (b[1] - a[1]) * k;
          img.data[i + 2] = a[2] + (b[2] - a[2]) * k;
          img.data[i + 3] = 255;
        }
      }
      sc.putImageData(img, 0, 0);

      // stars
      stars = [];
      const n = Math.floor(W * 0.35);
      for (let i = 0; i < n; i++) stars.push({ x: Math.floor(r() * W), y: Math.floor(r() ** 1.6 * H * 0.55), p: r() * 6.28, s: r() < 0.08 ? 2 : 1, c: r() < 0.15 ? "#ffd9a8" : "#dfe8ff" });

      // --- mountains (far + near)
      function ridge(color, base, amp, freq, seed, hi) {
        const c = off(W + PAD * 2, H), g = c.getContext("2d");
        const rr = rng(seed);
        const ph = [rr() * 10, rr() * 10, rr() * 10];
        g.fillStyle = color;
        let prev = 0;
        for (let x = 0; x < c.width; x++) {
          const h = Math.sin(x * freq + ph[0]) * amp + Math.sin(x * freq * 2.7 + ph[1]) * amp * 0.45 + Math.sin(x * freq * 6.1 + ph[2]) * amp * 0.15;
          let y = Math.round(base - h);
          // step it so slopes read as blocks
          y = Math.round(y / 2) * 2;
          g.fillRect(x, y, 1, H - y);
          if (hi && y < prev) { g.fillStyle = hi; g.fillRect(x, y, 1, 2); g.fillStyle = color; }
          prev = y;
        }
        return c;
      }
      const far = ridge("#1a1f3d", 122, 22, 0.018, 7, "#2a3159");
      const near = ridge("#121831", 140, 14, 0.03, 19, "#1d2645");

      // --- pine forest layers
      function pine(g, x, base, h, col, edge) {
        const w = Math.max(3, Math.floor(h * 0.42));
        for (let i = 0; i < h; i++) {
          const tier = (i % 5);
          const half = Math.floor(((i + 1) / h) * w * 0.5 + (tier > 2 ? 1 : 0));
          g.fillStyle = col;
          g.fillRect(x - half, base - h + i, half * 2 + 1, 1);
          if (edge && half > 0 && i % 5 === 4) { g.fillStyle = edge; g.fillRect(x - half, base - h + i, 1, 1); }
        }
        g.fillStyle = "#0b0d14";
        g.fillRect(x, base, 1, 2);
      }
      function forest(seed, base, minH, maxH, density, col, edge, gap) {
        const c = off(W + PAD * 2, H), g = c.getContext("2d");
        const rr = rng(seed);
        g.fillStyle = col;
        g.fillRect(0, base, c.width, H - base);
        for (let x = 0; x < c.width; x += density + Math.floor(rr() * density)) {
          const cx = x;
          if (gap && cx > gap[0] && cx < gap[1]) continue;
          pine(g, cx, base + Math.floor(rr() * 3), minH + Math.floor(rr() * (maxH - minH)), col, edge);
        }
        return c;
      }
      const narrow = W <= 260;
      const lodgeX = mode === "lodge" ? Math.floor(W * (narrow ? 0.5 : 0.7)) : -999;
      const treesBack = forest(3, 158, 14, 30, 4, "#0e1626", "#1b2840", null);
      const treesFront = forest(11, 176, 22, 46, 9, "#080d12", "#13202a", mode === "lodge" ? [lodgeX - 50 + PAD, lodgeX + 90 + PAD] : null);

      // --- ground + lodge
      const fg = off(W, H), g = fg.getContext("2d");
      // ground
      g.fillStyle = "#0a110d"; g.fillRect(0, 170, W, H - 170);
      for (let x = 0; x < W; x++) {
        const y = 170 + (Math.sin(x * 0.09) > 0.6 ? -1 : 0);
        g.fillStyle = (x % 7 < 4) ? "#16301d" : "#122617"; g.fillRect(x, y, 1, 2);
        if (r() < 0.12) { g.fillStyle = "#1d3d24"; g.fillRect(x, y - 1 - Math.floor(r() * 2), 1, 1); }
      }
      for (let i = 0; i < W * 0.5; i++) { g.fillStyle = r() < 0.5 ? "#0d1610" : "#08100b"; g.fillRect(Math.floor(r() * W), 173 + Math.floor(r() * 27), 2, 1); }

      let lodge = null, fire = null, chimney = null;
      if (mode === "lodge") {
        const lx = lodgeX, ly = 170; // bottom-left anchor near ground
        const bw = 60, bh = 26;
        const x0 = lx - bw / 2;
        // stone foundation
        for (let x = 0; x < bw + 4; x++) for (let y = 0; y < 4; y++) {
          g.fillStyle = ((x >> 2) + y) % 2 ? "#3a3d45" : "#2d2f36"; g.fillRect(x0 - 2 + x, ly - 4 + y, 1, 1);
        }
        // log walls
        for (let y = 0; y < bh; y++) {
          const row = Math.floor(y / 3);
          g.fillStyle = y % 3 === 2 ? "#24150d" : (row % 2 ? "#5a3a22" : "#4c311d");
          g.fillRect(x0, ly - 4 - bh + y, bw, 1);
          // log ends sticking out
          g.fillStyle = y % 3 === 2 ? "#24150d" : "#7a5434";
          g.fillRect(x0 - 3, ly - 4 - bh + y, 3, 1); g.fillRect(x0 + bw, ly - 4 - bh + y, 3, 1);
        }
        // roof (stepped)
        const roofTop = ly - 4 - bh - 22;
        for (let i = 0; i < 24; i++) {
          const y = roofTop + i;
          const half = Math.floor(i * 1.55) + 2;
          g.fillStyle = i % 3 === 0 ? "#1b1210" : "#2c1a14";
          g.fillRect(lx - half, y, half * 2, 1);
          g.fillStyle = "#4a2c20"; g.fillRect(lx - half, y, 2, 1); g.fillRect(lx + half - 2, y, 2, 1);
        }
        // gable window (round-ish)
        g.fillStyle = "#24150d"; g.fillRect(lx - 4, roofTop + 9, 8, 8);
        // chimney
        chimney = { x: lx + 16, y: roofTop + 2 };
        g.fillStyle = "#3a3d45"; g.fillRect(lx + 14, roofTop - 2, 7, 14);
        g.fillStyle = "#4b4f59"; g.fillRect(lx + 13, roofTop - 3, 9, 2);
        // door
        g.fillStyle = "#24150d"; g.fillRect(lx - 5, ly - 21, 11, 17);
        g.fillStyle = "#6b4527"; g.fillRect(lx - 4, ly - 20, 9, 16);
        g.fillStyle = "#4a2e19"; g.fillRect(lx - 4, ly - 14, 9, 1); g.fillRect(lx, ly - 20, 1, 16);
        g.fillStyle = "#e8ae45"; g.fillRect(lx + 3, ly - 12, 1, 1);
        // porch step
        g.fillStyle = "#3a3d45"; g.fillRect(lx - 8, ly - 4, 17, 2);
        // windows (lit areas drawn each frame for flicker)
        lodge = {
          windows: [
            { x: x0 + 7, y: ly - 22, w: 12, h: 10 },
            { x: x0 + bw - 19, y: ly - 22, w: 12, h: 10 },
            { x: lx - 3, y: roofTop + 10, w: 6, h: 6 },
          ],
        };
        // window frames
        lodge.windows.forEach((w) => { g.fillStyle = "#24150d"; g.fillRect(w.x - 1, w.y - 1, w.w + 2, w.h + 2); });
        // lantern post on the left
        g.fillStyle = "#1b1210"; g.fillRect(x0 - 16, ly - 18, 2, 18);
        g.fillRect(x0 - 18, ly - 19, 6, 2);
        lodge.lantern = { x: x0 - 17, y: ly - 17 };
        // campfire, front-left of the lodge
        fire = narrow ? { x: lx + 22, y: ly + 16 } : { x: x0 + bw + 30, y: ly + 6 };
        // fire stones + logs
        const fx = fire.x, fy = fire.y;
        g.fillStyle = "#3a3d45"; [[-7, 0], [-5, 1], [5, 1], [7, 0], [-3, 2], [3, 2], [0, 2]].forEach(([dx, dy]) => g.fillRect(fx + dx - 1, fy + dy, 3, 2));
        g.fillStyle = "#5e3b20"; g.fillRect(fx - 6, fy - 1, 13, 2);
        g.fillStyle = "#3d2614"; g.fillRect(fx - 4, fy - 2, 9, 1);
        // log benches
        g.fillStyle = "#4c311d"; g.fillRect(fx - 22, fy - 1, 10, 3); g.fillRect(fx + 13, fy - 1, 10, 3);
        g.fillStyle = "#7a5434"; g.fillRect(fx - 22, fy - 1, 2, 3); g.fillRect(fx + 21, fy - 1, 2, 3);
      }

      layers = { sky, far, near, treesBack, treesFront, fg, PAD, lodge, fire, chimney };

      // fireflies
      flies = [];
      for (let i = 0; i < Math.floor(W / 22); i++) flies.push({ x: r() * W, y: 120 + r() * 70, vx: 0, vy: 0, p: r() * 6.28 });
      smoke = []; embers = [];
    }

    function glow(x, y, rad, color, a) {
      const gr = ctx.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, color.replace("A", a));
      gr.addColorStop(1, color.replace("A", 0));
      ctx.fillStyle = gr;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }

    function frame() {
      if (!layers) return;
      t++;
      mx += (tmx - mx) * 0.08;
      const L = layers, P = L.PAD;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(L.sky, 0, 0);

      // stars twinkle
      for (const s of stars) {
        const a = 0.45 + 0.55 * Math.sin(t * 0.15 + s.p);
        if (a < 0.2) continue;
        ctx.globalAlpha = a; ctx.fillStyle = s.c;
        ctx.fillRect(s.x, s.y, s.s, s.s);
      }
      ctx.globalAlpha = 1;

      // moon
      const mxp = Math.floor(W * 0.2 - mx * 2), myp = 34;
      glow(mxp, myp, 34, "rgba(255,232,190,A)", 0.12);
      ctx.fillStyle = "#f3ead2";
      for (let y = -9; y <= 9; y++) { const w = Math.floor(Math.sqrt(81 - y * y)); ctx.fillRect(mxp - w, myp + y, w * 2 + 1, 1); }
      ctx.fillStyle = "#d8ccae"; ctx.fillRect(mxp - 4, myp - 3, 3, 3); ctx.fillRect(mxp + 2, myp + 2, 4, 3); ctx.fillRect(mxp - 2, myp + 5, 2, 2);

      ctx.drawImage(L.far, Math.round(-P - mx * 3), 0);
      ctx.drawImage(L.near, Math.round(-P - mx * 5), 0);
      ctx.drawImage(L.treesBack, Math.round(-P - mx * 8), 0);
      ctx.drawImage(L.treesFront, Math.round(-P - mx * 12), 0);
      ctx.drawImage(L.fg, 0, 0);

      // lodge lights
      if (L.lodge) {
        const fl = 0.85 + 0.15 * Math.sin(t * 0.7) + (Math.random() - 0.5) * 0.08;
        for (const w of L.lodge.windows) {
          ctx.fillStyle = "#ffc65a"; ctx.fillRect(w.x, w.y, w.w, w.h);
          ctx.fillStyle = "#ffe8a3"; ctx.fillRect(w.x + 1, w.y + 1, Math.floor(w.w / 2) - 1, Math.floor(w.h / 2) - 1);
          ctx.fillStyle = "#24150d";
          ctx.fillRect(w.x + Math.floor(w.w / 2), w.y, 1, w.h); ctx.fillRect(w.x, w.y + Math.floor(w.h / 2), w.w, 1);
          ctx.globalCompositeOperation = "lighter";
          glow(w.x + w.w / 2, w.y + w.h / 2, 22, "rgba(255,170,70,A)", 0.22 * fl);
          ctx.globalCompositeOperation = "source-over";
        }
        const ln = L.lodge.lantern;
        ctx.fillStyle = "#ffe8a3"; ctx.fillRect(ln.x, ln.y, 2, 3);
        ctx.globalCompositeOperation = "lighter"; glow(ln.x + 1, ln.y + 1, 14, "rgba(255,190,90,A)", 0.25 * fl); ctx.globalCompositeOperation = "source-over";
      }

      // chimney smoke
      if (L.chimney) {
        if (t % 3 === 0) smoke.push({ x: L.chimney.x + Math.random() * 3, y: L.chimney.y - 4, life: 0, s: 2 + Math.floor(Math.random() * 2) });
        for (const p of smoke) { p.life++; p.y -= 0.5; p.x -= 0.25 + p.life * 0.01; if (p.life % 10 === 0) p.s++; }
        smoke = smoke.filter((p) => p.life < 70);
        for (const p of smoke) { ctx.globalAlpha = 0.28 * (1 - p.life / 70); ctx.fillStyle = "#8b8fa3"; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
        ctx.globalAlpha = 1;
      }

      // campfire
      if (L.fire) {
        const { x, y } = L.fire;
        ctx.globalCompositeOperation = "lighter";
        glow(x, y - 4, 46 + Math.sin(t * 0.9) * 3, "rgba(255,120,40,A)", 0.32);
        ctx.globalCompositeOperation = "source-over";
        const cols = ["#ffe8a3", "#ffc65a", "#ff8a3d", "#c8432f"];
        for (let i = 0; i < 26; i++) {
          const h = Math.random() * 13;
          const spread = (1 - h / 14) * 5;
          const fx = Math.round(x + (Math.random() - 0.5) * spread * 2);
          const fy = Math.round(y - 2 - h);
          ctx.fillStyle = cols[Math.min(3, Math.floor(h / 4 + Math.random()))];
          ctx.fillRect(fx, fy, 1, 2);
        }
        ctx.fillStyle = "#ffe8a3"; ctx.fillRect(x - 1, y - 4, 3, 2);
        if (Math.random() < 0.5) embers.push({ x: x + (Math.random() - 0.5) * 4, y: y - 10, vx: (Math.random() - 0.5) * 0.6, life: 0 });
        for (const e of embers) { e.life++; e.y -= 0.9; e.x += e.vx + Math.sin((e.life + e.y) * 0.3) * 0.3; }
        embers = embers.filter((e) => e.life < 40);
        for (const e of embers) { ctx.fillStyle = e.life < 20 ? "#ffc65a" : "#ff8a3d"; ctx.globalAlpha = 1 - e.life / 40; ctx.fillRect(Math.round(e.x), Math.round(e.y), 1, 1); }
        ctx.globalAlpha = 1;
      }

      // fireflies
      for (const f of flies) {
        f.vx += (Math.random() - 0.5) * 0.12; f.vy += (Math.random() - 0.5) * 0.1;
        f.vx *= 0.92; f.vy *= 0.92;
        f.x = (f.x + f.vx + W) % W; f.y = Math.min(196, Math.max(110, f.y + f.vy));
        const a = Math.max(0, Math.sin(t * 0.18 + f.p));
        if (a < 0.1) continue;
        ctx.globalAlpha = a;
        ctx.fillStyle = "#d9ff7a"; ctx.fillRect(Math.round(f.x), Math.round(f.y), 1, 1);
        ctx.globalAlpha = a * 0.3; ctx.fillRect(Math.round(f.x) - 1, Math.round(f.y), 3, 1); ctx.fillRect(Math.round(f.x), Math.round(f.y) - 1, 1, 3);
      }
      ctx.globalAlpha = 1;
    }

    size();
    frame();
    let last = 0, visible = true;
    function loop(ts) {
      if (visible && ts - last > 1000 / FPS) { last = ts; frame(); }
      requestAnimationFrame(loop);
    }
    if (!reduce) requestAnimationFrame(loop);

    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
    let rt;
    addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { size(); frame(); }, 120); });
    addEventListener("pointermove", (e) => { tmx = (e.clientX / innerWidth - 0.5) * 2; }, { passive: true });
  }

  document.querySelectorAll("canvas[data-scene]").forEach(init);
})();
