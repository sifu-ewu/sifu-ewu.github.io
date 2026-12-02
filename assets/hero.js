// Home page: three pixel-art hero scenes (320×180, scaled up crisply), the dithered aurora behind the rest of the
// page (WebGL), the résumé terminal's tabs, and the fold: as you scroll, the hero shrinks into the name badge in
// the top bar and the page appears beneath. The canvases are decoration only; every word is in the HTML.
(() => {
  // Every pixel canvas on the page: the hero (scene picked by the visitor) and the closing band (data-scene-fixed).
  const targets = [...document.querySelectorAll(".hero-art, .closing-art, .room-art")].map((c) => ({ c, ctx: c.getContext("2d"), fixed: c.dataset.sceneFixed, visible: true }));
  if (!targets.length) return;
  const canvas = targets[0].c, W = canvas.width, H = canvas.height; // all canvases are 320×180
  let ctx = targets[0].ctx; // the helpers below draw on whichever canvas is current
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  // ---------- drawing helpers ----------
  const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; // same art on every visit
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const disc = (cx, cy, r, c) => { for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); px(cx - w, cy + y, w * 2 + 1, 1, c); } };
  // Ordered-dither fill: covers `level` (0–1) of the pixels, the classic pixel-art way to shade.
  const dith = (x0, y0, w, h, c, level, test = () => true) => {
    ctx.fillStyle = c;
    for (let y = Math.max(0, y0 | 0); y < Math.min(H, y0 + h); y++) for (let x = Math.max(0, x0 | 0); x < Math.min(W, x0 + w); x++) {
      const l = typeof level === "function" ? level(x, y) : level;
      if (BAYER[(y & 3) * 4 + (x & 3)] / 16 < l && test(x, y)) ctx.fillRect(x, y, 1, 1);
    }
  };
  const poly = (pts, c) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); };
  const disc2 = (cx, cy, r, c, level) => dith(cx - r, cy - r, r * 2 + 1, r * 2 + 1, c, level, (x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r);

  // A dithered vertical gradient through colour stops, rendered once per scene.
  function gradient(stops, y0 = 0, y1 = H) {
    const img = ctx.createImageData(W, H), cols = stops.map(hex), bands = cols.length - 1, steps = 6;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0))) * bands, band = Math.min(bands - 1, Math.floor(t));
      const local = (t - band) * steps, level = Math.floor(local) + ((local % 1) > BAYER[(y & 3) * 4 + (x & 3)] / 16 ? 1 : 0);
      const k = Math.min(1, level / steps), a = cols[band], b = cols[band + 1], i = (y * W + x) * 4;
      for (let c = 0; c < 3; c++) img.data[i + c] = a[c] + (b[c] - a[c]) * k;
      img.data[i + 3] = 255;
    }
    return img;
  }
  const stars = (seed, n, maxY) => { const r = rng(seed); return Array.from({ length: n }, () => [r() * W, r() * maxY, r() * 6.28, r() < 0.15]); };
  const drawStars = (list, t) => list.forEach(([x, y, p, big]) => { const s = Math.sin(t * 1.3 + p); if (s > -0.4) px(x, y, 1, 1, s > 0.6 ? "#ffffff" : "#c9d5ff"); if (big && s > 0.3) { px(x - 1, y, 3, 1, "#e6ecff"); px(x, y - 1, 1, 3, "#e6ecff"); } });
  const moon = (cx, cy, r) => { disc2(cx, cy, r + 4, "#9fb3ff", 0.22); disc(cx, cy, r, "#f4f6ff"); disc(cx - 5, cy - 4, 3, "#d6defa"); disc(cx + 5, cy + 5, 2, "#d6defa"); disc(cx + 3, cy - 7, 2, "#e1e7fc"); disc2(cx + 3, cy + 1, r - 2, "#dfe5fb", 0.3); };

  // ---------- WebGL: a full-canvas fragment shader ----------
  // Shared GLSL: r = canvas size in pixels, t = seconds, c = a colour from the page; value noise, fbm, and an
  // ordered 4×4 dither threshold (the same Bayer pattern as BAYER above).
  const GLSL = `precision mediump float;uniform vec2 r;uniform float t;uniform vec4 c;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p*=2.;a*=.5;}return v;}
float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
float bayer(vec2 a){return b2(.5*a)*.25+b2(a);}
`;
  // Returns draw(t, colour) for the canvas, or null without WebGL (the page then keeps its plain background).
  function shader(canvas, main) {
    const gl = canvas.getContext("webgl", { antialias: false });
    if (!gl) return null;
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, "attribute vec2 v;void main(){gl_Position=vec4(v,0,1);}"], [gl.FRAGMENT_SHADER, GLSL + main]].forEach(([type, src]) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
    });
    gl.bindAttribLocation(p, 0, "v"); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); // one triangle covers the canvas
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const [uR, uT, uC] = ["r", "t", "c"].map((u) => gl.getUniformLocation(p, u));
    return (t, colour = [0, 0, 0, 0]) => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uR, canvas.width, canvas.height); gl.uniform1f(uT, t); gl.uniform4fv(uC, colour);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  // The aurora: two layers of noise, the second warped by the first, lit where it runs high. Each pixel is on
  // or off by the dither, in colour c (premultiplied), so the page shows through everywhere else.
  const AURORA = `void main(){vec2 uv=gl_FragCoord.xy/r;vec2 q=vec2(uv.x*r.x/r.y,uv.y)*1.6;
float w=fbm(q+vec2(t*.04,-t*.02));float v=fbm(q*1.3+w*1.6+vec2(-t*.03,t*.015));
gl_FragColor=c*step(bayer(gl_FragCoord.xy)+.03,smoothstep(.5,.85,v)*.55);}`;

  // ---------- scenes ----------
  const SCENES = {
    // Dhaka at night: layered skyline in haze, lit windows, the metro crossing the viaduct.
    dhaka: (() => {
      const bg = gradient(["#1c2db4", "#2c45dc", "#4a68f2", "#89a2ff", "#c3d0ff"], 0, 150);
      const st = stars(5, 90, 80), r = rng(23);
      const layer = (base, minH, maxH, minW, maxW, gap) => { const out = []; for (let x = -4; x < W;) { const w = minW + Math.floor(r() * (maxW - minW)); out.push({ x, w, h: minH + Math.floor(r() * (maxH - minH)), cap: r(), win: Array.from({ length: 60 }, () => r()) }); x += w + gap; } return out.map((b) => ({ ...b, base })); };
      const far = layer(124, 18, 46, 10, 22, 1), mid = layer(138, 22, 62, 12, 26, 2), near = layer(180, 18, 34, 18, 34, 3);
      const building = (b, c, winC, t, winRate) => {
        px(b.x, b.base - b.h, b.w, b.h, c);
        if (b.cap > 0.8) px(b.x + b.w / 2 - 1, b.base - b.h - 6, 2, 6, c); // antenna
        else if (b.cap > 0.6) px(b.x + 2, b.base - b.h - 3, b.w - 4, 3, c); // roof box
        if (!winC) return;
        for (let i = 0; i < b.win.length; i++) {
          const wx = b.x + 3 + (i % 5) * 4, wy = b.base - b.h + 4 + Math.floor(i / 5) * 5;
          if (wx < b.x + b.w - 3 && wy < b.base - 3 && b.win[i] < winRate && Math.sin(t * 0.3 + b.win[i] * 50) > -0.7) px(wx, wy, 2, 2, winC);
        }
      };
      return (t) => {
        ctx.putImageData(bg, 0, 0); drawStars(st, t); moon(262, 40, 15);
        far.forEach((b) => building(b, "#6a84f6"));
        dith(0, 96, W, 34, "#a9bbff", (x, y) => 0.15 + ((y - 96) / 34) * 0.35);
        mid.forEach((b) => building(b, "#3c55db", "#ffe6a0", t, 0.28));
        px(0, 126, W, 4, "#22309f"); px(0, 130, W, 1, "#3c55db");
        for (let x = 10; x < W; x += 34) px(x, 131, 5, 49, "#22309f");
        const tx = ((t * 38) % (W + 180)) - 150;
        px(tx, 115, 126, 11, "#f5f7ff"); px(tx + 126, 117, 4, 9, "#f5f7ff"); px(tx + 128, 119, 3, 5, "#f5f7ff");
        for (let i = 0; i < 12; i++) px(tx + 5 + i * 10, 117, 6, 4, "#2c45dc");
        px(tx, 123, 130, 2, "#ff6b81");
        near.forEach((b) => building(b, "#1e2a93", "#ffd98a", t, 0.18));
      };
    })(),

    // A desk by a window at night: the window on the left, the desk on the right, a calm wall behind the text.
    desk: (() => {
      const wall = gradient(["#2a3fcf", "#3550e2", "#4865f0"], 0, 150), st = stars(9, 22, 60), r = rng(4);
      const code = Array.from({ length: 48 }, () => [Math.floor(r() * 4) * 3, 6 + Math.floor(r() * 24), r() < 0.25 ? "#ffd166" : r() < 0.5 ? "#c3b1ff" : "#7df0e0"]);
      const sky = Array.from({ length: 8 }, () => [5 + Math.floor(r() * 8), 6 + Math.floor(r() * 16)]);
      return (t) => {
        ctx.putImageData(wall, 0, 0);
        // window, left
        px(8, 14, 92, 104, "#1a2690");
        px(12, 18, 84, 96, "#2236c0"); dith(12, 60, 84, 54, "#4a68f2", (x, y) => (y - 60) / 70);
        ctx.save(); ctx.beginPath(); ctx.rect(12, 18, 84, 96); ctx.clip();
        drawStars(st.map(([x, y, p, b]) => [12 + (x / W) * 84, 18 + y, p, b]), t); moon(70, 40, 9);
        let sx = 12; sky.forEach(([w, h]) => { px(sx, 114 - h, w, h, "#3c55db"); sx += w + 1; });
        ctx.restore();
        px(52, 18, 3, 96, "#1a2690"); px(12, 64, 84, 3, "#1a2690"); px(4, 116, 100, 5, "#1a2690");
        px(100, 10, 12, 108, "#8199ff"); dith(100, 10, 12, 108, "#b3c3ff", (x) => ((x - 100) % 4 < 2 ? 0.55 : 0));
        // floor, with the window's light on it
        px(0, 146, W, 34, "#2438bd"); for (let x = 0; x < W; x += 22) px(x, 146, 1, 34, "#1f31ab");
        poly([[8, 146], [100, 146], [140, 180], [30, 180]], "#3550e2");
        // plant under the window
        px(112, 134, 14, 14, "#1a2690"); disc(119, 126, 8, "#2e8f6b"); disc(114, 120, 5, "#3fb385"); disc(124, 122, 5, "#35a079");
        // desk, right: person, monitor, lamp, mug
        px(222, 128, 98, 5, "#141d6e"); px(226, 133, 4, 26, "#141d6e"); px(314, 133, 4, 26, "#141d6e");
        disc2(272, 104, 26, "#7df0e0", 0.16);
        px(250, 88, 46, 34, "#0f165a"); px(253, 91, 40, 27, "#0b1650"); px(270, 122, 6, 6, "#0f165a");
        const off = Math.floor(t * 2.5) % code.length;
        for (let i = 0; i < 8; i++) { const [ind, len, c] = code[(i + off) % code.length]; px(256 + ind, 94 + i * 3, Math.min(len, 34 - ind), 1, c); }
        if (Math.floor(t * 2) % 2) px(256, 94 + 7 * 3, 3, 2, "#ffffff");
        px(222, 104, 5, 42, "#0f165a"); px(218, 140, 24, 4, "#0f165a"); px(228, 144, 3, 16, "#0f165a");
        px(227, 106, 15, 28, "#141f7a"); disc(235, 98, 7, "#141f7a"); px(229, 90, 12, 4, "#0f165a");
        const tap = Math.floor(t * 7) % 2; px(240, 114 + tap, 12, 3, "#141f7a"); px(250, 116 - tap, 4, 2, "#141f7a");
        px(300, 121, 7, 7, "#f4f6ff"); px(307, 123, 2, 3, "#f4f6ff");
        for (let i = 0; i < 3; i++) { const y = 117 - ((t * 7 + i * 4) % 12); px(302 + Math.round(Math.sin(t * 2 + i)), y, 1, 2, "rgba(255,255,255,.6)"); }
        poly([[312, 98], [298, 128], [320, 128]], "rgba(255,230,160,.16)");
        px(313, 86, 2, 42, "#0f165a"); px(306, 84, 10, 4, "#0f165a"); px(306, 88, 6, 2, "#ffe6a0");
      };
    })(),

    // A server hall: rack banks on both sides with blinking LEDs, packets running along the floor between them.
    servers: (() => {
      const bg = gradient(["#1f33c2", "#2f48df", "#4f6cf2"], 0, 150), r = rng(11);
      const racks = [[2, 34], [38, 34], [248, 34], [284, 34]].map(([x, w]) => ({ x, w, leds: Array.from({ length: 64 }, () => [r() * 6.28, r() < 0.2 ? "#ffd166" : r() < 0.6 ? "#7df0e0" : "#a7f3c5", 0.6 + r() * 2.6]) }));
      return (t) => {
        ctx.putImageData(bg, 0, 0);
        // ceiling: cable trays and soft light panels
        px(0, 0, W, 8, "#1a2a9e"); for (let x = 96; x < 230; x += 44) { px(x, 8, 30, 2, Math.sin(t * 0.6 + x) > -0.9 ? "#e6ecff" : "#9fb3ff"); dith(x - 6, 10, 42, 16, "#9fb3ff", (px_, y) => 0.35 - (y - 10) / 40); }
        px(0, 12, 76, 3, "#1a2690"); px(244, 12, 76, 3, "#1a2690");
        racks.forEach(({ x, w, leds }, k) => {
          px(x, 22, w, 126, "#141d6e"); px(x + 2, 24, w - 4, 122, "#1b2795");
          for (let c = 0; c < 4; c++) px(x + 6 + c * 7, 15, 1, 9, "#1a2690"); // cables down from the tray
          for (let u = 0; u < 16; u++) {
            const y = 27 + u * 7.4;
            px(x + 4, y, w - 8, 5, u % 4 === 3 ? "#22309f" : "#2a3aa8");
            for (let l = 0; l < 4; l++) { const [p, c, sp] = leds[(u * 4 + l) % leds.length]; if (Math.sin(t * sp * 3 + p + k) > 0.1) px(x + w - 8 - l * 3, y + 2, 2, 1, c); }
          }
        });
        // floor with tiles and the cable trench
        px(0, 148, W, 32, "#3550e2"); for (let x = 0; x < W; x += 20) px(x, 148, 1, 32, "#2e47d8"); px(0, 160, W, 1, "#2e47d8");
        px(0, 152, W, 4, "#1f2fa6");
        for (let i = 0; i < 5; i++) { px(((t * 46 + i * 70) % (W + 8)) - 4, 153, 3, 2, "#7df0e0"); px(W - (((t * 34 + i * 63) % (W + 8)) - 4), 153, 3, 2, "#ffd166"); }
      };
    })(),

    // The Penguins Club meetup room: a talk on the projector, penguins at laptops, the mirror rack and free booklets.
    room: (() => {
      const wall = gradient(["#2a3fcf", "#3550e2", "#4865f0"], 0, 140), r = rng(31);
      const PENGUIN = ["..KKKK..", ".KKKKKK.", ".KWKKWK.", ".KKOOKK.", "KKWWWWKK", "KKWWWWKK", "KKWWWWKK", ".KWWWWK.", "..O..O.."];
      const COL = { K: "#141a3d", W: "#f4f6ff", O: "#ffb02e" };
      const penguin = (x, y, s = 1) => PENGUIN.forEach((row, j) => [...row].forEach((ch, i) => { if (COL[ch]) px(x + i * s, y + j * s, s, s, COL[ch]); }));
      const cmds = ["$ sudo pacman -Syu", "$ apt install tux", "$ git push origin main", "$ systemctl status mirror", "$ bpftrace -e 'tracepoint...'"];
      const leds = Array.from({ length: 40 }, () => [r() * 6.28, r() < 0.3 ? "#ffd166" : "#7df0e0", 0.8 + r() * 2]);
      const desks = [[66, 116], [106, 116], [186, 116], [226, 116], [50, 136], [92, 136], [200, 136], [242, 136]];
      return (t) => {
        ctx.putImageData(wall, 0, 0);
        // floor
        px(0, 142, W, 38, "#2438bd"); for (let x = 0; x < W; x += 22) px(x, 142, 1, 38, "#1f31ab");
        // projector beam, then the screen with a terminal and a Tux
        poly([[156, 7], [164, 7], [222, 80], [98, 80]], "rgba(195,208,255,.10)");
        px(154, 2, 12, 5, "#1a2690");
        px(96, 12, 128, 70, "#1a2690"); px(99, 15, 122, 64, "#0e1660");
        const k = Math.floor(t / 2.2) % cmds.length;
        for (let i = 0; i < 4; i++) { const line = cmds[(k + i) % cmds.length]; px(104, 21 + i * 9, Math.min(70, line.length * 3), 2, i === 3 ? "#7df0e0" : "#c9d2fb"); }
        if (Math.floor(t * 2) % 2) px(104, 21 + 4 * 9, 4, 3, "#ffffff");
        penguin(190, 46, 2);
        // calendar on the right wall: one meetup a month
        px(268, 26, 38, 40, "#eef2ff"); px(268, 26, 38, 8, "#ff6b81");
        for (let i = 0; i < 20; i++) px(271 + (i % 5) * 7, 37 + Math.floor(i / 5) * 7, 4, 4, i === 13 ? "#2c45dc" : "#c3cdf5");
        // mirror rack on the left
        px(8, 58, 34, 84, "#141d6e"); px(10, 60, 30, 80, "#1b2795");
        for (let u = 0; u < 10; u++) { px(12, 63 + u * 7.6, 26, 5, "#2a3aa8"); for (let l = 0; l < 2; l++) { const [p, c, sp] = leds[u * 2 + l]; if (Math.sin(t * sp * 3 + p) > 0) px(32 - l * 4, 65 + u * 7.6, 2, 1, c); } }
        // the speaker (you) at the podium, with a laptop
        penguin(70, 84, 2);
        px(62, 110, 34, 32, "#1a2690"); px(64, 112, 30, 2, "#3c55db");
        px(70, 103, 18, 7, "#0f165a"); px(72, 104, 14, 5, Math.floor(t) % 2 ? "#7df0e0" : "#5fd8c8");
        // audience: penguins at desks with laptops, bobbing a little
        desks.forEach(([x, y], i) => {
          const bob = Math.sin(t * 2 + i * 1.7) > 0.6 ? 1 : 0;
          penguin(x + 9, y - 13 - bob);
          px(x, y, 28, 3, "#141d6e"); px(x + 2, y + 3, 2, 8, "#141d6e"); px(x + 24, y + 3, 2, 8, "#141d6e");
          px(x + 15, y - 5, 10, 5, "#0f165a"); px(x + 16, y - 4, 8, 3, i % 3 ? "#7df0e0" : "#ffd166");
        });
        // free booklets and stickers on the table, right
        px(258, 122, 56, 4, "#141d6e"); px(262, 126, 3, 16, "#141d6e"); px(307, 126, 3, 16, "#141d6e");
        [["#ffd166", 0], ["#7df0e0", 1], ["#ff8fa3", 2]].forEach(([c, j]) => { for (let h = 0; h < 3; h++) px(264 + j * 14, 118 - h * 2, 11, 2, h % 2 ? "#eef2ff" : c); });
        penguin(300, 109);
      };
    })(),
  };

  // ---------- scene switching and the frame loop ----------
  let current = "dhaka", last = 0;
  try { const saved = localStorage.getItem("heroScene"); if (SCENES[saved]) current = saved; } catch (e) {}
  const buttons = [...document.querySelectorAll("[data-scene]")];
  // On a tall screen (a phone held upright) the scene is cropped to its middle third, which leaves the desk and the
  // server hall as bare wall; only Dhaka (stars over a skyline) reads at that crop, so it is the one shown there
  // and the switcher is hidden (CSS). The visitor's pick comes back on a wide screen.
  const tall = matchMedia("(max-aspect-ratio: 4/5)");
  // The aurora behind the page, in 3px pixels. Skipped while the full-screen hero still covers it.
  const sky = document.querySelector(".page-sky"), drawSky = sky && shader(sky, AURORA);
  const skyFrame = (t) => {
    if (!drawSky || (document.documentElement.classList.contains("fold") && scrollY < 2)) return;
    const w = Math.ceil(sky.clientWidth / 3), h = Math.ceil(sky.clientHeight / 3);
    if (sky.width !== w || sky.height !== h) { sky.width = w; sky.height = h; }
    const [r, g, b, a] = window.cssColour(getComputedStyle(sky).color); // follows the theme switch
    drawSky(t, [(r / 255) * a, (g / 255) * a, (b / 255) * a, a]);
  };
  const draw = (now) => { targets.forEach((tg) => { if (tg.visible) { ctx = tg.ctx; SCENES[tg.fixed || (tall.matches ? "dhaka" : current)](now / 1000); } }); skyFrame(now / 1000); };
  tall.addEventListener?.("change", () => draw(last));
  const select = (id) => {
    current = id;
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.scene === id)));
    try { localStorage.setItem("heroScene", id); } catch (e) {}
    draw(last);
  };
  buttons.forEach((b) => b.addEventListener("click", () => select(b.dataset.scene)));
  select(current);
  if (!reduced) {
    // About 12 frames a second is plenty for pixel art; paused while the hero is off screen.
    const loop = (now) => { requestAnimationFrame(loop); if (now - last >= 80) { last = now; draw(now); } };
    requestAnimationFrame(loop);
    targets.forEach((tg) => new IntersectionObserver(([e]) => { tg.visible = e.isIntersecting; }).observe(tg.c));
  } else {
    // No animation: the still frame is redrawn when the window, the theme or the scroll (past the hero) changes it.
    const still = () => draw(last);
    ["resize", "scroll"].forEach((ev) => addEventListener(ev, still, { passive: true }));
    new MutationObserver(still).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", still);
  }

  // ---------- the fold: the hero shrinks into the name badge as you scroll ----------
  const hero = document.querySelector("[data-hero]"), brand = document.querySelector(".hero-badge"), root = document.documentElement;
  // Not on phones: pinning a full-screen hero and clipping it while the browser's address bar slides in and out
  // leaves torn strips of the scene on screen, so there the hero simply scrolls away like the rest of the page.
  const phone = matchMedia("(max-width: 640px)");
  if (hero && brand) {
    const inner = hero.querySelector(".hero-inner");
    const ease = (k) => k * k * (3 - 2 * k); // smoothstep: the hero shrinks as fast as the page rises
    const update = () => {
      // The fold pins the hero to the screen, so it is only used when everything in the hero fits on it
      // (on a short phone screen the hero simply scrolls like the rest of the page).
      const fits = !reduced && !phone.matches && inner.offsetHeight + 40 <= innerHeight; // inner includes the padding that clears the scene buttons
      root.classList.toggle("fold", fits);
      // No fold: the top bar turns solid once the hero is gone, or on a phone as soon as the page moves, so the logo
      // and the menu never sit on top of the hero's text.
      if (!fits) { hero.style.clipPath = ""; root.classList.remove("folding"); root.classList.toggle("folded", scrollY > (phone.matches ? 8 : hero.offsetHeight - 60)); return; }
      const p = Math.min(1, Math.max(0, scrollY / (innerHeight * 0.6))), e = ease(p);
      // Target: the logo and name inside the badge, plus a little padding.
      const rs = [...brand.children].map((c) => c.getBoundingClientRect()), padX = 12, padY = 7;
      const b = { left: Math.min(...rs.map((r) => r.left)), right: Math.max(...rs.map((r) => r.right)), top: Math.min(...rs.map((r) => r.top)), bottom: Math.max(...rs.map((r) => r.bottom)) };
      b.height = b.bottom - b.top;
      const t = (b.top - padY) * e, l = (b.left - padX) * e, rgt = (hero.clientWidth - b.right - padX) * e, btm = (hero.clientHeight - b.bottom - padY) * e; // the hero, not the window: the scrollbar takes width
      hero.style.clipPath = `inset(${t}px ${rgt}px ${btm}px ${l}px round ${(b.height / 2 + padY) * e + 0.001}px)`;
      hero.style.setProperty("--fold", p.toFixed(3));
      root.classList.toggle("folding", p > 0.3);
      root.classList.toggle("folded", p >= 0.999);
    };
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    phone.addEventListener?.("change", update);
    // Re-check when the hero changes size, e.g. when the web fonts arrive and the text gets taller.
    if ("ResizeObserver" in window) new ResizeObserver(update).observe(inner);
    document.fonts?.ready.then(update);
    update();
    brand.addEventListener("click", (ev) => { if (root.classList.contains("folded")) { ev.preventDefault(); scrollTo({ top: 0, behavior: "smooth" }); } });
  }

  // ---------- the meetup room: click an object to read about it ----------
  const room = document.querySelector("[data-room]");
  if (room) {
    const spots = [...room.querySelectorAll("[data-spot]")], cards = [...room.querySelectorAll("[data-card]")];
    const pick = (id) => {
      spots.forEach((s) => s.setAttribute("aria-pressed", String(s.dataset.spot === id)));
      cards.forEach((c) => c.classList.toggle("active", c.dataset.card === id));
    };
    spots.forEach((s) => s.addEventListener("click", () => pick(s.dataset.spot)));
    room.classList.add("room-ready"); // only now are the other cards hidden, so nothing is lost without script
    pick(spots[0].dataset.spot);
  }

  // ---------- the API console's tabs (no script: all three panels simply show one after another) ----------
  const term = document.querySelector("[data-tabs]");
  if (term) {
    const tabs = [...term.querySelectorAll("[role=tab]")], panels = [...term.querySelectorAll("[role=tabpanel]")];
    const open = (id) => {
      tabs.forEach((t) => t.setAttribute("aria-selected", String(t.dataset.tab === id)));
      panels.forEach((p) => { const on = p.dataset.panel === id; p.classList.toggle("active", on); if (on) { p.classList.remove("typed"); void p.offsetWidth; p.classList.add("typed"); } });
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => open(t.dataset.tab));
      t.addEventListener("keydown", (e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); open(n.dataset.tab); } });
    });
    // On short screens the JSON is cut to fit (CSS); mark it so the bottom fades only when there is more below.
    const outs = [...term.querySelectorAll(".cv-out.json")];
    const mark = (o) => { const cut = o.scrollHeight > o.clientHeight + 2; o.classList.toggle("cut", cut); o.classList.toggle("end", cut && o.scrollTop + o.clientHeight >= o.scrollHeight - 4); };
    const markAll = () => outs.forEach(mark);
    outs.forEach((o) => o.addEventListener("scroll", () => mark(o), { passive: true }));
    addEventListener("resize", markAll);
    document.fonts?.ready.then(markAll);
    tabs.forEach((t) => t.addEventListener("click", () => requestAnimationFrame(markAll)));
    term.querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", async () => {
      const label = b.textContent;
      try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = "copied"; setTimeout(() => (b.textContent = label), 1500); } catch (e) {}
    }));

    // POST /ask: the answer streams in word by word, like a model's reply. The answers are the preset ones
    // already in the page (the <dl> that shows without script); no model is called.
    const answers = [...term.querySelectorAll(".qa dd")].map((d) => d.textContent);
    const chips = [...term.querySelectorAll("[data-q]")], out = term.querySelector(".ask-out");
    let timer = 0;
    const ask = (i) => {
      clearInterval(timer);
      chips.forEach((c, j) => c.setAttribute("aria-pressed", String(j === i)));
      const words = answers[i].split(" ");
      if (reduced) { out.textContent = answers[i]; return; }
      out.textContent = ""; out.classList.add("streaming");
      let k = 0;
      timer = setInterval(() => { out.textContent += (k ? " " : "") + words[k++]; if (k >= words.length) { clearInterval(timer); out.classList.remove("streaming"); } }, 55);
    };
    chips.forEach((c, i) => c.addEventListener("click", () => ask(i)));
    let asked = false;
    tabs.forEach((t) => t.addEventListener("click", () => { if (t.dataset.tab === "ask" && !asked) { asked = true; ask(0); } }));
    open("profile");
    markAll();
  }
})();
