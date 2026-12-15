import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import sharp from "sharp";

/*
 * Pictures of the fictitious demo wedding: simple drawn landscapes (no photo of anyone), written
 * to weddings/camille-sacha/pictures/ as JPEG like a couple’s own photos. Run once; the results
 * are committed.
 */

type Scene = { file: string; sky: [string, string]; sun: string; hills: string[]; water?: string; extra?: string };

const scenes: Scene[] = [
  { file: "home/lake-dawn.jpg", sky: ["#f6d7b0", "#e9a982"], sun: "#fff3d6", hills: ["#7d8fb3", "#56688f"], water: "#8fa7c9" },
  { file: "gallery/01-mountains.jpg", sky: ["#cfe3f1", "#9fc3dd"], sun: "#ffffff", hills: ["#8aa3b8", "#5d7891", "#3e566d"] },
  { file: "gallery/02-boat.jpg", sky: ["#fde4c8", "#f4b98f"], sun: "#fff1dc", hills: ["#a98d9c"], water: "#7f9cc0", extra: '<path d="M700 760 L900 760 L860 800 L740 800 Z" fill="#3b3b4f"/><path d="M800 560 L800 755 L700 755 Z" fill="#fffaf0"/>' },
  { file: "gallery/03-meadow.jpg", sky: ["#e4f0d9", "#c4dcb0"], sun: "#fffbe6", hills: ["#9cbf7d", "#6f9a55"], extra: '<g fill="#f2f0ea"><circle cx="300" cy="900" r="14"/><circle cx="420" cy="940" r="12"/><circle cx="1200" cy="920" r="16"/><circle cx="1350" cy="960" r="12"/></g>' },
  { file: "gallery/04-lanterns.jpg", sky: ["#2d3557", "#1b2140"], sun: "#f7e6b5", hills: ["#2a2f4a"], extra: '<g fill="#f3c76b"><circle cx="400" cy="300" r="22"/><circle cx="640" cy="240" r="18"/><circle cx="900" cy="320" r="24"/><circle cx="1180" cy="260" r="20"/></g>' },
  { file: "gallery/05-vineyard.jpg", sky: ["#f8e9d2", "#eec9a0"], sun: "#fff4e0", hills: ["#b9a36e", "#8d7b4a"], extra: '<g stroke="#6d5e35" stroke-width="6">' + Array.from({ length: 9 }, (_, i) => `<line x1="${200 + i * 150}" y1="1067" x2="${700 + i * 40}" y2="760"/>`).join("") + "</g>" },
  { file: "gallery/06-reception-garden.jpg", sky: ["#f3e3ea", "#dcbccb"], sun: "#fff6f8", hills: ["#93ad8f", "#6d8a69"], extra: '<g fill="#fffdf8" stroke="#c9a96e" stroke-width="4"><rect x="560" y="640" width="480" height="180" rx="8"/><path d="M540 650 L800 520 L1060 650 Z"/></g>' },
  { file: "story/letters.jpg", sky: ["#f1e7da", "#e2d2bd"], sun: "#fffaf2", hills: ["#c7b39a"], extra: '<g fill="#fffdf8" stroke="#a08a6c" stroke-width="3"><rect x="520" y="420" width="380" height="260" transform="rotate(-6 710 550)"/><rect x="760" y="460" width="380" height="260" transform="rotate(5 950 590)"/></g>' },
  { file: "info/map-sketch.jpg", sky: ["#eef1ea", "#dfe6d8"], sun: "#ffffff", hills: [], water: "#a9c2da", extra: '<path d="M200 900 C500 700 800 950 1400 600" stroke="#7a5c2e" stroke-width="10" fill="none" stroke-dasharray="30 20"/><circle cx="1400" cy="600" r="26" fill="#1f2a44"/>' },
];

const W = 1600;
const H = 1067;

function svg(scene: Scene) {
  const hills = scene.hills
    .map((color, i) => {
      const base = 640 + i * 90;
      return `<path d="M0 ${base} C ${W * 0.25} ${base - 220 + i * 40}, ${W * 0.55} ${base - 60}, ${W} ${base - 180 + i * 30} L ${W} ${H} L 0 ${H} Z" fill="${color}"/>`;
    })
    .join("");
  const water = scene.water ? `<rect x="0" y="${H * 0.7}" width="${W}" height="${H * 0.3}" fill="${scene.water}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${scene.sky[0]}"/><stop offset="1" stop-color="${scene.sky[1]}"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#sky)"/>
    <circle cx="${W * 0.68}" cy="${H * 0.3}" r="90" fill="${scene.sun}" opacity="0.9"/>
    ${hills}${water}${scene.extra ?? ""}
  </svg>`;
}

const root = join(import.meta.dirname, "..", "weddings", "camille-sacha", "pictures");
for (const scene of scenes) {
  const path = join(root, scene.file);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, await sharp(Buffer.from(svg(scene))).jpeg({ quality: 82, mozjpeg: true }).toBuffer());
}
console.log(`${scenes.length} demo pictures written to weddings/camille-sacha/pictures/.`);
