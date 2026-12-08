"use strict";
// Core Dive scene: the reactor cross-section art (one SVG per layer), the barrier bands between layers,
// ambient particles, the player's neutron and sound. All art is drawn here in code.
const SCENE = (() => {
  const VB = 'viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"';
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const r1 = (a, b) => a + (b - a) * rnd();
  const lbl = (x, y, t, anchor = "start", cls = "lb") => `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}">${t}</text>`;

  // ---------- 0: the plant site on the Gulf coast at dusk ----------
  function site() {
    let stars = "";
    for (let i = 0; i < 90; i++) stars += `<circle class="tw" style="animation-delay:${r1(0, 4).toFixed(2)}s" cx="${r1(0, 1600).toFixed(0)}" cy="${r1(0, 420).toFixed(0)}" r="${r1(0.8, 2.2).toFixed(1)}"/>`;
    const palm = (x, s) => `<g transform="translate(${x} 772) scale(${s})" class="palm"><path d="M0 0 C4 -40 -6 -80 4 -118" stroke="#3a2a3e" stroke-width="7" fill="none"/>
      <g transform="translate(4 -118)" fill="#2c3a3a"><path d="M0 0 C30 -18 60 -6 74 16 C50 0 26 -2 0 0Z"/><path d="M0 0 C-30 -18 -60 -6 -74 16 C-50 0 -26 -2 0 0Z"/>
      <path d="M0 0 C18 -34 46 -44 66 -36 C40 -30 20 -18 0 0Z"/><path d="M0 0 C-18 -34 -46 -44 -66 -36 C-40 -30 -20 -18 0 0Z"/></g></g>`;
    const unit = (x, n) => `<g transform="translate(${x} 0)">
      <rect x="0" y="540" width="170" height="232" fill="url(#cbody)"/>
      <path d="M0 541 A85 74 0 0 1 170 541Z" fill="url(#cdome)"/>
      <rect x="0" y="600" width="170" height="5" fill="#9aa0c4" opacity=".5"/>
      <circle cx="85" cy="470" r="4" class="beacon"/>
      ${lbl(85, 700, "UNIT " + n, "middle", "lb dark")}</g>`;
    let tower = `<g stroke="#2a2550" stroke-width="3" fill="none"><path d="M330 772 L360 560 L390 772 M342 690 L378 690 M350 630 L370 630 M332 600 L388 600 M360 560 L360 540"/>
      <path d="M332 600 C 250 640 150 650 0 640 M388 600 C 300 620 260 640 240 650" stroke-width="1.5"/></g>`;
    let waves = "";
    for (let i = 0; i < 6; i++) waves += `<path class="wave" style="animation-delay:${-i * 0.7}s" d="M1150 ${800 + i * 30} q 25 -6 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0" stroke="#8fb4ff" stroke-opacity="${0.35 - i * 0.04}" fill="none" stroke-width="2"/>`;
    return `<svg ${VB}><defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#11143a"/><stop offset=".42" stop-color="#3d2f6e"/><stop offset=".66" stop-color="#b65a62"/><stop offset=".77" stop-color="#ffb066"/></linearGradient>
      <linearGradient id="cbody" x1="0" x2="1"><stop offset="0" stop-color="#8c91b4"/><stop offset=".45" stop-color="#e5e7f4"/><stop offset="1" stop-color="#6f7499"/></linearGradient>
      <linearGradient id="cdome" x1="0" x2="1"><stop offset="0" stop-color="#9aa0c4"/><stop offset=".4" stop-color="#ffffff"/><stop offset="1" stop-color="#7d82a8"/></linearGradient>
      <linearGradient id="sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9774a"/><stop offset="1" stop-color="#4a2b33"/></linearGradient>
      <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4d5a9a"/><stop offset="1" stop-color="#16204a"/></linearGradient>
      <radialGradient id="sun"><stop offset="0" stop-color="#fff1c4"/><stop offset=".35" stop-color="#ffc06a"/><stop offset="1" stop-color="#ffc06a" stop-opacity="0"/></radialGradient></defs>
      <rect width="1600" height="1000" fill="url(#sky)"/><g fill="#fff">${stars}</g>
      <circle cx="1300" cy="760" r="150" fill="url(#sun)" opacity=".9"/>
      <rect x="1080" y="772" width="520" height="228" fill="url(#sea)"/>${waves}
      <path d="M0 790 C200 760 420 770 600 772 L1110 772 C1130 790 1100 1000 1100 1000 L0 1000Z" fill="url(#sand)"/>
      <path d="M0 860 C250 830 480 880 760 860 C900 850 1000 880 1100 870 L1100 1000 L0 1000Z" fill="#5a3438" opacity=".55"/>
      ${tower}${palm(190, 1)}${palm(250, 0.8)}${palm(1190, 0.9)}
      <rect x="560" y="650" width="560" height="122" fill="#a7acd0"/><g fill="#5f6590">${Array.from({ length: 13 }, (_, i) => `<rect x="${590 + i * 40}" y="${680}" width="18" height="10"/>`).join("")}</g>
      <rect x="1000" y="610" width="200" height="162" fill="#7b80aa"/><rect x="1000" y="610" width="200" height="10" fill="#ffc93c" opacity=".8"/>
      <rect x="960" y="430" width="16" height="220" fill="#c9cde6"/><circle cx="968" cy="426" r="5" class="beacon"/>
      ${unit(590, 1)}${unit(800, 2)}
      <g class="plume"><circle cx="1150" cy="590" r="22"/><circle cx="1175" cy="560" r="30"/><circle cx="1210" cy="525" r="38"/></g>
      ${lbl(800, 830, "KHOR DUWAIHEEN · 2 × APR1400", "middle", "lb big")}
    </svg>`;
  }

  // ---------- 1: inside the containment building ----------
  function containment() {
    let tendons = "";
    for (let y = 30; y < 1000; y += 60) tendons += `<circle cx="300" cy="${y}" r="6"/><circle cx="1300" cy="${y}" r="6"/><circle cx="270" cy="${y + 30}" r="4"/><circle cx="1330" cy="${y + 30}" r="4"/>`;
    const sg = (x) => `<g transform="translate(${x} 0)"><rect x="-38" y="330" width="76" height="380" rx="38" fill="#8a8fb8"/><rect x="-50" y="300" width="100" height="160" rx="50" fill="#a6abd2"/>
      <rect x="-38" y="500" width="76" height="6" fill="#646a96"/></g>`;
    return `<svg ${VB}><defs>
      <linearGradient id="cin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2150"/><stop offset="1" stop-color="#0e1233"/></linearGradient>
      <linearGradient id="conc" x1="0" x2="1"><stop offset="0" stop-color="#4c5179"/><stop offset=".5" stop-color="#6c7199"/><stop offset="1" stop-color="#4c5179"/></linearGradient>
      <radialGradient id="spot" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#fff6d0" stop-opacity=".35"/><stop offset="1" stop-color="#fff6d0" stop-opacity="0"/></radialGradient></defs>
      <rect width="1600" height="1000" fill="url(#cin)"/>
      <rect x="230" width="120" height="1000" fill="url(#conc)"/><rect x="1250" width="120" height="1000" fill="url(#conc)"/>
      <rect x="350" width="6" height="1000" fill="#c9d3ff"/><rect x="1244" width="6" height="1000" fill="#c9d3ff"/>
      <g fill="#2e3257">${tendons}</g>
      <path d="M560 0 L420 1000 L1180 1000 L1040 0Z" fill="url(#spot)"/>
      <rect x="356" y="110" width="888" height="26" fill="#ffc93c"/><g fill="#1b2150">${Array.from({ length: 22 }, (_, i) => `<rect x="${370 + i * 40}" y="116" width="22" height="14"/>`).join("")}</g>
      <g class="crane"><rect x="700" y="136" width="70" height="30" fill="#e0b030"/><line x1="735" y1="166" x2="735" y2="300" stroke="#c9cde6" stroke-width="3"/><path d="M722 300 h26 v10 q-13 16 -26 0Z" fill="#c9cde6"/></g>
      ${sg(560)}${sg(1040)}
      <path d="M598 640 H760 M840 640 H1002" stroke="#ff7a59" stroke-width="22"/><path d="M598 700 H760 M840 700 H1002" stroke="#4fa3ff" stroke-width="22"/>
      <rect x="740" y="540" width="120" height="260" rx="60" fill="#5c628f"/><rect x="752" y="470" width="96" height="80" rx="20" fill="#7c82b0"/>
      <g stroke="#9aa0c4" stroke-width="5">${[770, 790, 810, 830].map((x) => `<line x1="${x}" y1="400" x2="${x}" y2="470"/>`).join("")}</g>
      <rect x="356" y="860" width="888" height="16" fill="#2c3263"/><g stroke="#3d4478" stroke-width="2">${Array.from({ length: 45 }, (_, i) => `<line x1="${360 + i * 20}" y1="876" x2="${360 + i * 20}" y2="1000"/>`).join("")}</g>
      ${lbl(380, 190, "POLAR CRANE")}${lbl(1220, 190, "STEEL LINER 6 mm", "end")}${lbl(560, 760, "STEAM GENERATOR", "middle")}${lbl(800, 830, "REACTOR", "middle")}
      ${lbl(290, 980, "CONCRETE 1.2 m", "middle", "lb dim")}
    </svg>`;
  }

  // ---------- 2: steam generator ----------
  function steamGen() {
    let tubes = "";
    for (let i = 0; i < 12; i++) {
      const w = 40 + i * 20, top = 380 - i * 18;
      tubes += `<path d="M${800 - w} 900 V${top + w} A${w} ${w} 0 0 1 ${800 + w} ${top + w} V900" stroke="url(#tube)" stroke-width="6" fill="none"/>`;
    }
    let bubbles = "";
    for (let i = 0; i < 26; i++) bubbles += `<circle class="bub" style="animation-delay:${r1(0, 5).toFixed(2)}s;animation-duration:${r1(3, 6).toFixed(2)}s" cx="${r1(580, 1020).toFixed(0)}" cy="${r1(500, 900).toFixed(0)}" r="${r1(3, 9).toFixed(1)}"/>`;
    return `<svg ${VB}><defs>
      <linearGradient id="sgbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#10173f"/><stop offset="1" stop-color="#0b1a45"/></linearGradient>
      <linearGradient id="tube" x1="0" x2="1"><stop offset="0" stop-color="#ff6a4d"/><stop offset=".5" stop-color="#d07cc0"/><stop offset="1" stop-color="#4fa3ff"/></linearGradient>
      <linearGradient id="shell" x1="0" x2="1"><stop offset="0" stop-color="#5b6191"/><stop offset=".5" stop-color="#a9aed6"/><stop offset="1" stop-color="#5b6191"/></linearGradient></defs>
      <rect width="1600" height="1000" fill="url(#sgbg)"/>
      <path d="M540 -10 V140 Q540 200 590 230 V1010 H1010 V230 Q1060 200 1060 140 V-10" fill="#16245a" stroke="url(#shell)" stroke-width="22"/>
      <rect x="600" y="60" width="400" height="16" fill="#7c82b0" opacity=".6"/><rect x="600" y="110" width="400" height="16" fill="#7c82b0" opacity=".6"/>
      ${tubes}<g fill="none" stroke="#bfe6ff" stroke-width="2" opacity=".75">${bubbles}</g>
      <rect x="590" y="900" width="420" height="22" fill="#8a8fb8"/>
      <path d="M560 -10 C400 40 260 40 120 30" stroke="#d6dcff" stroke-width="26" fill="none" opacity=".85"/>
      <path class="flow" d="M560 -10 C400 40 260 40 120 30" stroke="#fff" stroke-width="4" stroke-dasharray="14 26" fill="none" opacity=".6"/>
      ${lbl(140, 80, "STEAM ≈285 °C → TURBINE")}${lbl(300, 520, "HOT WATER IN 324 °C", "start", "lb hot")}${lbl(1300, 520, "BACK TO REACTOR 291 °C", "end", "lb cold")}
      ${lbl(800, 975, "13,000+ ALLOY 690 U-TUBES", "middle")}
      <path d="M400 560 H660" stroke="#ff7a59" stroke-width="10"/><path d="M940 560 H1200" stroke="#4fa3ff" stroke-width="10"/>
    </svg>`;
  }

  // ---------- 3: reactor pressure vessel ----------
  function vessel() {
    let arrows = "";
    for (let y = 120; y < 900; y += 90) arrows += `<path class="down" d="M570 ${y} v40 m-8 -12 l8 12 l8 -12" /><path class="down" d="M1030 ${y} v40 m-8 -12 l8 12 l8 -12"/>`;
    let up = "";
    for (let x = 700; x <= 900; x += 50) up += `<path class="upa" d="M${x} 400 v-40 m-8 12 l8 -12 l8 12"/>`;
    let rods = "";
    for (let x = 640; x <= 960; x += 24) rods += `<rect x="${x}" y="470" width="14" height="330" rx="3" fill="#2b4a8f"/>`;
    return `<svg ${VB}><defs>
      <linearGradient id="steel" x1="0" x2="1"><stop offset="0" stop-color="#3c4168"/><stop offset=".5" stop-color="#9ca2c8"/><stop offset="1" stop-color="#3c4168"/></linearGradient>
      <radialGradient id="coreglow" cx=".5" cy=".62" r=".35"><stop offset="0" stop-color="#3cc8ff" stop-opacity=".55"/><stop offset="1" stop-color="#3cc8ff" stop-opacity="0"/></radialGradient></defs>
      <rect width="1600" height="1000" fill="#0b1030"/>
      <path d="M460 -10 V820 A340 180 0 0 0 1140 820 V-10 H1080 V820 A280 130 0 0 1 520 820 V-10Z" fill="url(#steel)"/>
      <path d="M520 -10 V820 A280 130 0 0 0 1080 820 V-10Z" fill="#0d2a66"/>
      <path d="M520 -10 V820 A280 130 0 0 0 1080 820 V-10" stroke="#e6ebff" stroke-width="4" fill="none" opacity=".6"/>
      <rect x="610" y="-10" width="8" height="860" fill="#6f76a6"/><rect x="982" y="-10" width="8" height="860" fill="#6f76a6"/>
      <rect width="1600" height="1000" fill="url(#coreglow)" class="pulse"/>
      ${rods}
      <g fill="none" stroke="#9fd4ff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${arrows}${up}</g>
      <rect x="250" y="160" width="210" height="70" fill="url(#steel)"/><rect x="1140" y="160" width="210" height="70" fill="url(#steel)"/>
      <rect x="250" y="178" width="210" height="34" fill="#4fa3ff"/><rect x="1140" y="178" width="210" height="34" fill="#ff7a59"/>
      ${lbl(270, 150, "COLD WATER IN", "start", "lb cold")}${lbl(1330, 150, "HOT WATER OUT", "end", "lb hot")}
      ${lbl(330, 620, "SA-508 STEEL", "middle")}${lbl(330, 645, "≈25 cm WALL", "middle", "lb dim")}${lbl(1270, 620, "15.5 MPa", "middle")}${lbl(1270, 645, "150 × AIR PRESSURE", "middle", "lb dim")}
      ${lbl(800, 450, "CORE", "middle", "lb big")}
    </svg>`;
  }

  // ---------- 4: the core with Cherenkov glow ----------
  function core() {
    let fa = "";
    for (let i = 0; i < 15; i++) {
      const x = 290 + i * 68, ctrl = [2, 5, 9, 12].includes(i);
      fa += `<g transform="translate(${x} 0)"><rect x="0" y="40" width="56" height="920" fill="#1a3c7a" stroke="#6fa9ff" stroke-opacity=".5"/>`;
      for (let k = 0; k < 6; k++) fa += `<rect x="${4 + k * 8.4}" y="40" width="5" height="920" fill="#8fc5ff" opacity=".35"/>`;
      for (let y = 140; y < 960; y += 160) fa += `<rect x="-2" y="${y}" width="60" height="10" fill="#9aa6d6" opacity=".7"/>`;
      if (ctrl) fa += `<g class="rod" style="animation-delay:${-i * 0.7}s"><rect x="18" y="-300" width="20" height="640" fill="#262a45" stroke="#ffc93c" stroke-width="2"/></g>`;
      fa += `</g>`;
    }
    return `<svg ${VB}><defs>
      <radialGradient id="cher" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#7fe6ff" stop-opacity=".95"/><stop offset=".45" stop-color="#2f7dff" stop-opacity=".55"/><stop offset="1" stop-color="#0a1440" stop-opacity="0"/></radialGradient></defs>
      <rect width="1600" height="1000" fill="#07103a"/>
      <rect width="1600" height="1000" fill="url(#cher)" class="pulse"/>
      ${fa}
      <rect width="1600" height="1000" fill="url(#cher)" opacity=".35" class="pulse slow"/>
      ${lbl(800, 30, "241 FUEL ASSEMBLIES · CHERENKOV GLOW", "middle", "lb big")}
      ${lbl(300, 990, "CONTROL RODS: BORON CARBIDE", "start", "lb gold")}
    </svg>`;
  }

  // ---------- 5: a fuel rod, magnified ----------
  function rod() {
    let pel = "";
    for (let y = -40; y < 1000; y += 132) pel += `<rect x="668" y="${y}" width="264" height="124" rx="10" fill="url(#pel)"/><rect x="690" y="${y + 4}" width="220" height="6" rx="3" fill="#1a0a0a" opacity=".35"/>`;
    let bubbles = "";
    for (let i = 0; i < 30; i++) { const x = rnd() < 0.5 ? r1(420, 630) : r1(970, 1180); bubbles += `<circle class="bub" style="animation-delay:${r1(0, 5).toFixed(2)}s;animation-duration:${r1(2.5, 5).toFixed(2)}s" cx="${x.toFixed(0)}" cy="${r1(300, 1000).toFixed(0)}" r="${r1(3, 8).toFixed(1)}"/>`; }
    return `<svg ${VB}><defs>
      <linearGradient id="pel" x1="0" x2="1"><stop offset="0" stop-color="#5a1a1a"/><stop offset=".3" stop-color="#d0502a"/><stop offset=".5" stop-color="#ffb347"/><stop offset=".7" stop-color="#d0502a"/><stop offset="1" stop-color="#5a1a1a"/></linearGradient>
      <linearGradient id="clad" x1="0" x2="1"><stop offset="0" stop-color="#6b7090"/><stop offset=".5" stop-color="#e3e6f5"/><stop offset="1" stop-color="#6b7090"/></linearGradient></defs>
      <rect width="1600" height="1000" fill="#0a2a6a"/>
      <g stroke="#3f7fd6" stroke-width="2" opacity=".5">${Array.from({ length: 16 }, (_, i) => `<line class="flowv" x1="${380 + (i < 8 ? i * 32 : 560 + i * 32)}" y1="0" x2="${380 + (i < 8 ? i * 32 : 560 + i * 32)}" y2="1000" stroke-dasharray="30 50"/>`).join("")}</g>
      <rect x="640" y="0" width="22" height="1000" fill="url(#clad)"/><rect x="938" y="0" width="22" height="1000" fill="url(#clad)"/>
      ${pel}<g fill="none" stroke="#cfe9ff" stroke-width="2" opacity=".8">${bubbles}</g>
      ${lbl(620, 120, "ZIRCONIUM-ALLOY CLADDING", "end")}${lbl(620, 145, "≈0.6 mm", "end", "lb dim")}${lbl(980, 400, "UO₂ PELLET", "start", "lb gold")}${lbl(980, 425, "≈8 mm ACROSS", "start", "lb dim")}
      ${lbl(1200, 900, "WATER · COOLANT AND MODERATOR", "middle", "lb dim")}
    </svg>`;
  }

  // ---------- 6: inside the pellet: UO2 grains ----------
  function pellet() {
    // Jittered hex grid, with shared corner positions so the grains tile.
    const R = 70, w = Math.sqrt(3) * R, jit = {};
    const corner = (x, y) => { const k = Math.round(x) + "," + Math.round(y); if (!jit[k]) jit[k] = [x + r1(-14, 14), y + r1(-14, 14)]; return jit[k]; };
    let g = "", gas = "";
    for (let row = -1; row < 1000 / (1.5 * R) + 1; row++) for (let col = -1; col < 1600 / w + 1; col++) {
      const cx = col * w + (row % 2 ? w / 2 : 0), cy = row * 1.5 * R;
      const pts = [];
      for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; pts.push(corner(cx + R * Math.cos(a), cy + R * Math.sin(a))); }
      const d = Math.hypot((cx - 800) / 800, (cy - 500) / 500), heat = Math.max(0, 1 - d);
      const c = `hsl(${12 + heat * 26} ${70 + heat * 20}% ${16 + heat * 34}%)`;
      g += `<polygon points="${pts.map((p) => p.map((v) => v.toFixed(0)).join(",")).join(" ")}" fill="${c}"/>`;
      if (rnd() < 0.5) { const p = pts[Math.floor(rnd() * 6)]; gas += `<circle cx="${p[0].toFixed(0)}" cy="${p[1].toFixed(0)}" r="${r1(4, 10).toFixed(1)}"/>`; }
    }
    return `<svg ${VB}><rect width="1600" height="1000" fill="#2a0c10"/>
      <g stroke="#ffcf8a" stroke-width="3" stroke-opacity=".55">${g}</g>
      <g fill="#1a0608" stroke="#ffd9a0" stroke-width="1.5" opacity=".85">${gas}</g>
      <rect width="1600" height="1000" fill="url(#hot)" class="pulse slow"/>
      <defs><radialGradient id="hot"><stop offset="0" stop-color="#ffe0a0" stop-opacity=".35"/><stop offset="1" stop-color="#ff8040" stop-opacity="0"/></radialGradient></defs>
      ${lbl(800, 60, "UO₂ CERAMIC GRAINS ≈10 µm", "middle", "lb big")}${lbl(800, 960, "BUBBLES = FISSION GASES (XENON, KRYPTON)", "middle", "lb dim")}
    </svg>`;
  }

  // ---------- 7: the U-235 nucleus, splitting on a loop ----------
  function nucleus() {
    // 46 visible nucleons packed in a disc; the left and right halves split apart in the animation.
    let L = "", Rr = "", n = 0;
    for (let ring = 0; ring < 5; ring++) {
      const count = ring === 0 ? 1 : ring * 6 + (ring > 2 ? 3 : 0), rad = ring * 26;
      for (let k = 0; k < count; k++) {
        const a = (k / count) * Math.PI * 2 + ring * 0.4, x = 800 + rad * Math.cos(a), y = 500 + rad * Math.sin(a);
        const proton = (n++ * 7) % 5 < 2;
        const c = `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="19" fill="url(#${proton ? "pr" : "ne"})"/>`;
        if (x < 800 || (x === 800 && y < 500)) L += c; else Rr += c;
      }
    }
    let stars = "";
    for (let i = 0; i < 70; i++) stars += `<circle class="tw" style="animation-delay:${r1(0, 4).toFixed(2)}s" cx="${r1(0, 1600).toFixed(0)}" cy="${r1(0, 1000).toFixed(0)}" r="${r1(0.6, 1.8).toFixed(1)}"/>`;
    const neut = (cls) => `<circle class="${cls}" cx="800" cy="500" r="11" fill="url(#ne)"/>`;
    return `<svg ${VB}><defs>
      <radialGradient id="pr" cx=".35" cy=".35"><stop offset="0" stop-color="#ffd0c8"/><stop offset=".5" stop-color="#ff5b6e"/><stop offset="1" stop-color="#8a1730"/></radialGradient>
      <radialGradient id="ne" cx=".35" cy=".35"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#9fb2e0"/><stop offset="1" stop-color="#3a4778"/></radialGradient>
      <radialGradient id="flash"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#ffe9a0"/><stop offset="1" stop-color="#ffc93c" stop-opacity="0"/></radialGradient></defs>
      <rect width="1600" height="1000" fill="#050719"/><g fill="#8f86ff">${stars}</g>
      <circle cx="800" cy="500" r="330" fill="none" stroke="#8f86ff" stroke-opacity=".15" stroke-width="2" stroke-dasharray="4 10"/>
      <circle class="fl" cx="800" cy="500" r="260" fill="url(#flash)"/>
      <g class="nuc"><g class="hl">${L}</g><g class="hr">${Rr}</g></g>
      <circle class="inn" cx="800" cy="500" r="11" fill="url(#ne)"/>
      ${neut("o1")}${neut("o2")}${neut("o3")}
      ${lbl(800, 120, "U-235 · 92 PROTONS · 143 NEUTRONS", "middle", "lb big")}
      ${lbl(800, 900, "ONE FISSION ≈ 200 MeV", "middle", "lb gold fl2")}
      ${lbl(560, 520, "Ba-141", "middle", "lb fragl")}${lbl(1040, 520, "Kr-92", "middle", "lb fragr")}
    </svg>`;
  }

  // Barrier bands between layers: what you pass through on the way in.
  const BANDS = [
    ["concrete", "PRESTRESSED CONCRETE 1.2 m + STEEL LINER"],
    ["steel", "STEAM GENERATOR SHELL · LOW-ALLOY STEEL"],
    ["steel thick", "SA-508 VESSEL WALL ≈25 cm"],
    ["barrel", "CORE BARREL · STAINLESS STEEL"],
    ["zirc", "ZIRCONIUM-ALLOY CLADDING ≈0.6 mm"],
    ["uo2", "UO₂ PELLET SURFACE"],
    ["cloud", "ELECTRON CLOUD → 0.00000000000001 m"],
  ];

  const ART = [site, containment, steamGen, vessel, core, rod, pellet, nucleus];
  function build(world) {
    world.innerHTML = ART.map((f, i) => `<section class="sec s${i}">${f()}</section>` +
      (i < BANDS.length ? `<div class="band ${BANDS[i][0]}"><span>▼ ${BANDS[i][1]}</span></div>` : "")).join("");
  }

  // ---------- particles ----------
  const fx = { c: null, x: null, parts: [], layer: 0, diving: 0, W: 0, H: 0, dpr: 1 };
  const STYLE = [
    { col: "#ffe1b0", n: 30, vy: -0.05, size: 1.4, kind: "dust" },
    { col: "#c9cfee", n: 40, vy: 0.04, size: 1.6, kind: "dust" },
    { col: "#cfe9ff", n: 40, vy: -0.6, size: 3, kind: "bubble" },
    { col: "#9fd4ff", n: 50, vy: 0.5, size: 2, kind: "dust" },
    { col: "#7fe6ff", n: 70, vy: -0.15, size: 2.2, kind: "spark" },
    { col: "#cfe9ff", n: 40, vy: -0.8, size: 3, kind: "bubble" },
    { col: "#ffb347", n: 60, vy: -0.3, size: 2, kind: "spark" },
    { col: "#b18cff", n: 60, vy: 0, size: 1.8, kind: "spark" },
  ];
  function fxInit(canvas) {
    fx.c = canvas; fx.x = canvas.getContext("2d");
    const size = () => { fx.dpr = Math.min(2, window.devicePixelRatio || 1); fx.W = innerWidth; fx.H = innerHeight;
      canvas.width = fx.W * fx.dpr; canvas.height = fx.H * fx.dpr; fx.x.setTransform(fx.dpr, 0, 0, fx.dpr, 0, 0); };
    size(); addEventListener("resize", size);
    fxSet(0);
    let last = performance.now();
    const loop = (t) => { const dt = Math.min(50, t - last) / 16.7; last = t; tick(dt); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  function fxSet(layer) {
    fx.layer = layer; const s = STYLE[layer];
    fx.parts = Array.from({ length: s.n }, () => ({ x: Math.random() * fx.W, y: Math.random() * fx.H, p: Math.random() * 6.28, s: 0.5 + Math.random() }));
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function tick(dt) {
    const g = fx.x, s = STYLE[fx.layer];
    g.clearRect(0, 0, fx.W, fx.H);
    if (reduced) return;
    const dive = fx.diving;
    for (const p of fx.parts) {
      p.p += 0.03 * dt;
      p.y += (s.vy * p.s - dive * 26 * p.s) * dt;
      p.x += Math.sin(p.p) * 0.3 * dt;
      if (p.y < -30) { p.y = fx.H + 20; p.x = Math.random() * fx.W; }
      if (p.y > fx.H + 30) { p.y = -20; p.x = Math.random() * fx.W; }
      g.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(p.p));
      if (dive > 0.05) {
        g.strokeStyle = s.col; g.lineWidth = s.size * p.s; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x, p.y + dive * 60 * p.s); g.stroke();
      } else if (s.kind === "bubble") {
        g.strokeStyle = s.col; g.lineWidth = 1.2; g.beginPath(); g.arc(p.x, p.y, s.size * p.s, 0, 6.28); g.stroke();
      } else {
        g.fillStyle = s.col; g.beginPath(); g.arc(p.x, p.y, s.size * p.s * (s.kind === "spark" ? 0.7 + 0.5 * Math.sin(p.p * 3) : 1), 0, 6.28); g.fill();
      }
    }
    g.globalAlpha = 1;
  }

  // ---------- sound (Web Audio, made in code) ----------
  const snd = { ctx: null, on: true };
  function audio() {
    if (!snd.on) return null;
    if (!snd.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; snd.ctx = new AC(); }
    if (snd.ctx.state === "suspended") snd.ctx.resume();
    return snd.ctx;
  }
  function noise(ac, dur) { const b = ac.createBuffer(1, Math.max(1, ac.sampleRate * dur), ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(); s.buffer = b; return s; }
  function click(vol = 0.25) { // a Geiger-counter click
    const ac = audio(); if (!ac) return; const t = ac.currentTime, s = noise(ac, 0.012), f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = "highpass"; f.frequency.value = 2500; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.012);
    s.connect(f).connect(g).connect(ac.destination); s.start(t);
  }
  function whoosh(dur = 2) {
    const ac = audio(); if (!ac) return; const t = ac.currentTime, s = noise(ac, dur), f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = "bandpass"; f.Q.value = 1.2; f.frequency.setValueAtTime(1600, t); f.frequency.exponentialRampToValueAtTime(180, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(ac.destination); s.start(t);
    for (let i = 0; i < 14; i++) setTimeout(() => click(0.12 + Math.random() * 0.12), Math.random() * dur * 900);
  }
  function chime(level) { // level 0..6: rarer = higher and longer
    const ac = audio(); if (!ac) return; const t = ac.currentTime;
    const notes = level <= 0 ? [196, 147] : [262, 330, 392, 523, 659, 784, 1047].slice(0, level + 1);
    notes.forEach((fq, i) => {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = level <= 0 ? "sawtooth" : "triangle"; o.frequency.value = fq;
      const s = t + i * 0.09; g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(level <= 0 ? 0.08 : 0.16, s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.5);
      o.connect(g).connect(ac.destination); o.start(s); o.stop(s + 0.55);
    });
  }
  function buzz() { const ac = audio(); if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = "square"; o.frequency.value = 110;
    g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.2); }

  return { build, fxInit, fxSet, fx, BANDS, snd, audio, click, whoosh, chime, buzz };
})();
