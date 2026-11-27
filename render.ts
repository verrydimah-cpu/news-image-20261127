// render.ts — draws the Friday 27 November 2026 world-news poster.
// One page, 1024x1024, pure Node standard library, no network, no
// external assets, fully deterministic (seeded shapes only).
// Run with Node 22:  node render.ts <output.png>
// Stories (all reported 26-27 Nov 2026, Reuters / AP / FCC / CNN):
//   hero  Iranian drones kill two Italian technicians in Kuwait
//   panel SpaceX wins FCC approval for 1,000,000 Starmind satellites
//   panel Karachi building collapse: 4 dead, 17 missing
//   panel Guinea-Bissau junta delays elections to November 2028
//   panel North Korea halts missile shipments to Russia (Kyiv says)
//   panel Cairo fuel-tanker fire: toll 31, suspect arrested
//   panel Dollar heads for a third monthly gain; Brent $96.14
import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;
const pxBuf = new Uint8Array(W * H * 4);

type Rgb = [number, number, number];
const PAPER: Rgb = [247, 243, 233];
const CARD: Rgb = [255, 253, 247];
const INK: Rgb = [18, 24, 38];
const NAVY: Rgb = [13, 27, 56];
const SKYHI: Rgb = [10, 18, 44];
const SKYLO: Rgb = [38, 62, 110];
const RED: Rgb = [186, 22, 34];
const DARKRED: Rgb = [122, 14, 24];
const GOLD: Rgb = [238, 192, 92];
const ORANGE: Rgb = [240, 120, 40];
const TEAL: Rgb = [16, 122, 110];
const BLUE: Rgb = [30, 84, 150];
const GREEN: Rgb = [34, 116, 62];
const PURPLE: Rgb = [96, 58, 150];
const BROWN: Rgb = [140, 88, 34];
const GREY: Rgb = [96, 102, 114];
const LIGHT: Rgb = [226, 220, 203];
const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [8, 10, 14];

function setPx(x: number, y: number, c: Rgb): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  pxBuf[i] = c[0];
  pxBuf[i + 1] = c[1];
  pxBuf[i + 2] = c[2];
  pxBuf[i + 3] = 255;
}

function fillRect(x: number, y: number, w: number, h: number, c: Rgb): void {
  for (let j = y; j < y + h; j++)
    for (let i = x; i < x + w; i++) setPx(i, j, c);
}

function fillCircle(cx: number, cy: number, r: number, c: Rgb): void {
  for (let j = cy - r; j <= cy + r; j++)
    for (let i = cx - r; i <= cx + r; i++) {
      const dx = i - cx;
      const dy = j - cy;
      if (dx * dx + dy * dy <= r * r) setPx(i, j, c);
    }
}

function strokeCircle(cx: number, cy: number, r: number, t: number, c: Rgb): void {
  for (let j = cy - r - t; j <= cy + r + t; j++)
    for (let i = cx - r - t; i <= cx + r + t; i++) {
      const d = Math.sqrt((i - cx) * (i - cx) + (j - cy) * (j - cy));
      if (Math.abs(d - r) <= t / 2) setPx(i, j, c);
    }
}

function drawLine(
  x0: number, y0: number, x1: number, y1: number, c: Rgb, th = 2,
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
  const half = Math.floor(th / 2);
  for (let s = 0; s <= steps; s++) {
    const x = Math.round(x0 + (dx * s) / steps);
    const y = Math.round(y0 + (dy * s) / steps);
    for (let a = -half; a <= half; a++)
      for (let b = -half; b <= half; b++) setPx(x + a, y + b, c);
  }
}

function fillTri(
  x0: number, y0: number, x1: number, y1: number,
  x2: number, y2: number, c: Rgb,
): void {
  const minX = Math.min(x0, x1, x2);
  const maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2);
  const maxY = Math.max(y0, y1, y2);
  const area =
    (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  if (area === 0) return;
  for (let y = minY; y <= maxY; y++)
    for (let x = minX; x <= maxX; x++) {
      const w0 = ((x1 - x) * (y2 - y) - (x2 - x) * (y1 - y)) / area;
      const w1 = ((x2 - x) * (y0 - y) - (x0 - x) * (y2 - y)) / area;
      const w2 = 1 - w0 - w1;
      if (w0 >= 0 && w1 >= 0 && w2 >= 0) setPx(x, y, c);
    }
}

function vGrad(
  x: number, y: number, w: number, h: number, top: Rgb, bot: Rgb,
): void {
  for (let j = 0; j < h; j++) {
    const f = h <= 1 ? 0 : j / (h - 1);
    const c: Rgb = [
      Math.round(top[0] + (bot[0] - top[0]) * f),
      Math.round(top[1] + (bot[1] - top[1]) * f),
      Math.round(top[2] + (bot[2] - top[2]) * f),
    ];
    for (let i = 0; i < w; i++) setPx(x + i, y + j, c);
  }
}

// Deterministic pseudo-random generator (fixed seed, stable layout).
let rngState = 20261127;
function rnd(): number {
  rngState = (rngState * 1103515245 + 12345) % 2147483648;
  return rngState / 2147483648;
}

// ---- 5x7 bitmap font, authored for this poster (rows of 5 bits) ----
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11100", "10010", "10001", "10001", "10001", "10010", "11100"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "10001", "11001", "10101", "10011", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "$": ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "+": ["00000", "00100", "00100", "01110", "00100", "00100", "00000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "·": ["00000", "00000", "00000", "01100", "01100", "00000", "00000"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

function textWidth(s: string, scale: number): number {
  return s.length === 0 ? 0 : s.length * 6 * scale - scale;
}

function drawText(
  x: number, y: number, s: string, scale: number, c: Rgb, bold = false,
): void {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const glyph = FONT[ch] ?? FONT["?"];
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (glyph[r][col] === "1") {
          fillRect(cx + col * scale, y + r * scale, scale, scale, c);
          if (bold) fillRect(cx + col * scale + scale, y + r * scale, scale, scale, c);
        }
    cx += 6 * scale + (bold ? scale : 0);
  }
}

function textWidthB(s: string, scale: number, bold = false): number {
  if (s.length === 0) return 0;
  return bold
    ? s.length * 7 * scale - scale
    : s.length * 6 * scale - scale;
}

function drawTextC(
  cxCenter: number, y: number, s: string, scale: number, c: Rgb,
  bold = false,
): void {
  drawText(cxCenter - Math.floor(textWidthB(s, scale, bold) / 2), y, s, scale, c, bold);
}

function wrapText(s: string, maxChars: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur === "" ? w : cur + " " + w;
    if (next.length <= maxChars) {
      cur = next;
    } else {
      if (cur !== "") lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

// ---- scene motifs ----
function drawDrone(cx: number, cy: number, c: Rgb): void {
  // X-frame quadcopter silhouette with four rotor rings
  drawLine(cx - 26, cy - 14, cx + 26, cy + 14, c, 4);
  drawLine(cx - 26, cy + 14, cx + 26, cy - 14, c, 4);
  fillRect(cx - 10, cy - 6, 20, 12, c);
  const rotors: Array<[number, number]> = [
    [cx - 30, cy - 17], [cx + 30, cy - 17],
    [cx - 30, cy + 17], [cx + 30, cy + 17],
  ];
  for (const [rx, ry] of rotors) strokeCircle(rx, ry, 8, 3, c);
  fillCircle(cx, cy + 12, 3, RED);
}

function drawBurst(cx: number, cy: number): void {
  for (let k = 0; k < 12; k++) {
    const ang = (k * Math.PI) / 6;
    const len = k % 2 === 0 ? 58 : 40;
    drawLine(
      cx + Math.round(Math.cos(ang) * 20),
      cy + Math.round(Math.sin(ang) * 20),
      cx + Math.round(Math.cos(ang) * len),
      cy + Math.round(Math.sin(ang) * len),
      ORANGE, 5,
    );
  }
  fillCircle(cx, cy, 36, DARKRED);
  fillCircle(cx, cy, 27, ORANGE);
  fillCircle(cx, cy, 17, GOLD);
  fillCircle(cx, cy, 8, WHITE);
}

function drawHeroScene(x: number, y: number, w: number, h: number): void {
  vGrad(x, y, w, h, SKYHI, SKYLO);
  // stars (seeded, deterministic)
  for (let s = 0; s < 46; s++) {
    const sx = x + 8 + Math.floor(rnd() * (w - 16));
    const sy = y + 6 + Math.floor(rnd() * (h * 0.45));
    setPx(sx, sy, WHITE);
    setPx(sx + 1, sy, WHITE);
  }
  // moon
  fillCircle(x + w - 70, y + 34, 16, GOLD);
  fillCircle(x + w - 62, y + 28, 13, SKYHI);
  // distant Gulf skyline silhouette
  const base = y + h;
  const towers: Array<[number, number]> = [
    [0, 44], [52, 66], [110, 38], [168, 78], [230, 52],
    [292, 92], [356, 58], [420, 70], [486, 44], [548, 84],
    [618, 56], [684, 74], [752, 48], [818, 88], [884, 60],
  ];
  for (const [tx, th] of towers) {
    if (x + tx >= x + w) continue;
    fillRect(x + tx, base - th, 46, th, BLACK);
    for (let wy = base - th + 8; wy < base - 8; wy += 12)
      for (let wx = x + tx + 7; wx < x + tx + 38; wx += 11)
        if (rnd() > 0.45) fillRect(wx, wy, 5, 6, GOLD);
  }
  // air-defence radar dome on the left of the skyline
  fillCircle(x + 96, base - 30, 24, INK);
  fillRect(x + 40, base - 32, 120, 6, INK);
  drawLine(x + 96, base - 48, x + 150, base - 84, GOLD, 4);
  fillCircle(x + 152, base - 86, 5, GOLD);
  // the attack: drones inbound, one burst over the city
  drawDrone(x + 300, y + 52, WHITE);
  drawDrone(x + 520, y + 34, LIGHT);
  drawBurst(x + 700, y + 74);
  drawLine(x + 560, y + 60, x + 668, y + 70, RED, 3);
}

function drawTagIcon(kind: string, cx: number, cy: number): void {
  const c = WHITE;
  if (kind === "sat") {
    fillRect(cx - 4, cy - 5, 9, 10, c);
    fillRect(cx - 17, cy - 4, 10, 8, GOLD);
    fillRect(cx + 8, cy - 4, 10, 8, GOLD);
    drawLine(cx - 7, cy, cx - 4, cy, c, 2);
    drawLine(cx + 5, cy, cx + 8, cy, c, 2);
  } else if (kind === "ruin") {
    fillRect(cx - 16, cy - 9, 9, 18, c);
    fillRect(cx + 4, cy - 4, 9, 13, c);
    fillTri(cx - 2, cy + 9, cx + 8, cy - 2, cx + 16, cy + 9, GOLD);
    fillRect(cx - 18, cy + 8, 36, 3, c);
  } else if (kind === "vote") {
    fillRect(cx - 12, cy - 9, 24, 18, c);
    fillRect(cx - 12, cy - 9, 24, 6, RED);
    drawLine(cx - 6, cy + 1, cx + 6, cy + 7, RED, 3);
    drawLine(cx + 6, cy + 1, cx - 6, cy + 7, RED, 3);
  } else if (kind === "missile") {
    drawLine(cx - 12, cy + 8, cx + 6, cy - 10, c, 5);
    fillTri(cx + 6, cy - 10, cx + 14, cy - 12, cx + 12, cy - 4, GOLD);
    strokeCircle(cx, cy, 15, 3, RED);
    drawLine(cx - 11, cy + 11, cx + 11, cy - 11, RED, 3);
  } else if (kind === "flame") {
    fillTri(cx, cy - 13, cx - 9, cy + 6, cx + 9, cy + 6, ORANGE);
    fillCircle(cx, cy + 4, 8, ORANGE);
    fillTri(cx, cy - 4, cx - 5, cy + 6, cx + 5, cy + 6, GOLD);
    fillCircle(cx, cy + 5, 4, GOLD);
  } else if (kind === "chart") {
    drawLine(cx - 15, cy + 10, cx + 15, cy + 10, c, 2);
    drawLine(cx - 15, cy + 10, cx - 15, cy - 10, c, 2);
    drawLine(cx - 13, cy + 6, cx - 4, cy + 1, GOLD, 3);
    drawLine(cx - 4, cy + 1, cx + 3, cy + 4, GOLD, 3);
    drawLine(cx + 3, cy + 4, cx + 13, cy - 7, GOLD, 3);
    fillTri(cx + 13, cy - 7, cx + 6, cy - 8, cx + 12, cy - 1, GOLD);
  }
}

// ---- page composition ----
fillRect(0, 0, W, H, PAPER);

// masthead
fillRect(0, 0, W, 110, NAVY);
drawTextC(512, 14, "THE WORLD IN ONE PICTURE", 6, WHITE, true);
fillRect(212, 64, 600, 3, GOLD);
drawText(28, 78, "EST. 2026", 2, LIGHT);
drawTextC(512, 76, "FRIDAY · 27 NOVEMBER 2026", 3, GOLD, true);
const rightNote = "GLOBAL EDITION";
drawText(W - 28 - textWidthB(rightNote, 2), 78, rightNote, 2, LIGHT);
fillRect(0, 110, W, 6, RED);

// hero panel
const HX = 24;
const HY = 130;
const HW = 976;
const HH = 408;
fillRect(HX, HY, HW, HH, INK);
fillRect(HX + 3, HY + 3, HW - 6, HH - 6, CARD);
fillRect(HX + 18, HY + 16, 452, 36, RED);
drawText(HX + 32, HY + 24, "MIDDLE EAST · KUWAIT", 3, WHITE, true);
drawText(HX + 18, HY + 66, "IRANIAN DRONES KILL", 6, INK, true);
drawText(HX + 18, HY + 122, "TWO ITALIANS IN KUWAIT", 6, RED, true);
const heroSub =
  "ROME SAYS RHEINMETALL TECHNICIANS DIED AT AN AIR-DEFENCE POST; " +
  "TWO MORE PEOPLE WERE HURT. TEHRAN DENIES FIRING THE DRONES.";
const heroLines = wrapText(heroSub, 74);
heroLines.forEach((ln, i) =>
  drawText(HX + 18, HY + 182 + i * 20, ln, 2, GREY));
drawHeroScene(HX + 18, HY + 232, HW - 36, 158);
drawText(HX + 18, HY + HH - 4 - 14, "", 1, INK);

// story panels
interface Panel {
  tag: string;
  tagColor: Rgb;
  icon: string;
  head: string[];
  sub: string;
}
const panels: Panel[] = [
  {
    tag: "SPACE · USA", tagColor: PURPLE, icon: "sat",
    head: ["US CLEARS 1M", "SPACEX", "SATELLITES"],
    sub: "FCC APPROVES STARMIND ORBITAL AI DATA-CENTRE FLEET; FIRST BY 2033",
  },
  {
    tag: "PAKISTAN", tagColor: BROWN, icon: "ruin",
    head: ["KARACHI BLOCK", "FALLS: 4 DEAD,", "17 MISSING"],
    sub: "RESCUERS DIG AT ILLEGAL SIX-STOREY SITE; OFFICIALS SACKED",
  },
  {
    tag: "WEST AFRICA", tagColor: GREEN, icon: "vote",
    head: ["JUNTA DELAYS", "VOTE TO 2028"],
    sub: "MILITARY RULERS BREAK ONE-YEAR TRANSITION PLEDGE AFTER 2025 COUP",
  },
  {
    tag: "UKRAINE WAR", tagColor: BLUE, icon: "missile",
    head: ["N KOREA HALTS", "MISSILES TO", "RUSSIA"],
    sub: "KYIV INTEL SAYS KN-23 DELIVERIES PAUSED AMID RIFT WITH MOSCOW",
  },
  {
    tag: "EGYPT", tagColor: DARKRED, icon: "flame",
    head: ["CAIRO FIRE:", "TOLL 31, MAN", "ARRESTED"],
    sub: "PROSECUTORS HOLD MAN BLAMED FOR FUEL-TANKER BLAZE ON BUSY HIGHWAY",
  },
  {
    tag: "MARKETS", tagColor: TEAL, icon: "chart",
    head: ["DOLLAR SET", "FOR 3RD", "MONTHLY GAIN"],
    sub: "BRENT CRUDE $96.14 A BARREL; NIKKEI +0.7% AS SHARES STEADY",
  },
];

const PW = 316;
const PH = 202;
panels.forEach((p, idx) => {
  const col = idx % 3;
  const row = Math.floor(idx / 3);
  const x = 24 + col * (PW + 14);
  const y = 554 + row * (PH + 14);
  fillRect(x, y, PW, PH, INK);
  fillRect(x + 2, y + 2, PW - 4, PH - 4, CARD);
  fillRect(x + 2, y + 2, PW - 4, 32, p.tagColor);
  drawText(x + 12, y + 9, p.tag, 2, WHITE, true);
  drawTagIcon(p.icon, x + PW - 30, y + 17);
  p.head.forEach((ln, i) =>
    drawText(x + 14, y + 46 + i * 30, ln, 3, INK, true));
  const subLines = wrapText(p.sub, 24);
  subLines.forEach((ln, i) =>
    drawText(x + 14, y + 140 + i * 19, ln, 2, GREY));
});

// footer
fillRect(24, 982, 976, 2, INK);
drawTextC(
  512, 992,
  "SOURCES: REUTERS, AP, FCC, CNN - REPORTED 26-27 NOV 2026",
  2, INK,
);

// ---- PNG encoding (deterministic) ----
const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++)
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // colour type RGBA
const raw = Buffer.alloc(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 4)] = 0;
  Buffer.from(pxBuf.buffer, y * W * 4, W * 4).copy(raw, y * (1 + W * 4) + 1);
}
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);
const outPath = process.argv[2] ?? "entry.png";
writeFileSync(outPath, png);
console.log(`wrote ${outPath}: ${png.length} bytes`);
