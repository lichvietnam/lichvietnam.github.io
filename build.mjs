// Build: gộp src/ + React + font → index.html (1 file chạy độc lập) và sw.js
// Chạy: npm install (1 lần) → npm run build
import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync, rmSync, existsSync } from "fs";
import { createHash } from "crypto";

const FONTS = [
  { pkg: "eb-garamond", files: ["400", "600", "700", "400-italic"] },
  { pkg: "playfair-display", files: ["400", "700", "900"] }
];
const SUBSETS = ["vietnamese", "latin"]; // bộ "vietnamese" đã đủ dấu tiếng Việt

// 1. Font: chỉ lấy bộ chữ Việt + Latin, định dạng woff2, chép vào fonts/
if (existsSync("fonts")) rmSync("fonts", { recursive: true });
mkdirSync("fonts");
let fontCss = "";
const fontFiles = [];
for (const f of FONTS) {
  for (const w of f.files) {
    const css = readFileSync(`node_modules/@fontsource/${f.pkg}/${w}.css`, "utf8");
    for (const block of css.split("/*").slice(1)) {
      const name = block.slice(0, block.indexOf("*/")).trim();
      if (!new RegExp(`-(${SUBSETS.join("|")})-\\d`).test(name)) continue;
      const file = `${name}.woff2`;
      copyFileSync(`node_modules/@fontsource/${f.pkg}/files/${file}`, `fonts/${file}`);
      fontFiles.push(`./fonts/${file}`);
      const face = block.slice(block.indexOf("@font-face")).trim()
        .replace(/src:[^;]+;/, `src: url(./fonts/${file}) format('woff2');`);
      fontCss += "    " + face.replace(/\n/g, "\n    ") + "\n";
    }
  }
}

// 2. Bundle code app (JSX → JS)
const out = await build({
  entryPoints: ["src/app.jsx"],
  bundle: true,
  format: "iife",
  jsxFactory: "React.createElement",
  jsxFragment: "React.Fragment",
  target: ["es2018", "safari12"],
  minify: true,
  charset: "utf8",
  write: false,
  legalComments: "none"
});
const appJs = out.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");

// 3. Ghép index.html
const tpl = readFileSync("src/index.template.html", "utf8");
const react = readFileSync("vendor/react.production.min.js", "utf8");
const reactDom = readFileSync("vendor/react-dom.production.min.js", "utf8");
const fill = (t, build) => t
  .replace("{{FONT_CSS}}", () => fontCss.trimEnd())
  .replace("{{REACT}}", () => react)
  .replace("{{REACT_DOM}}", () => reactDom)
  .replace("{{APP}}", () => appJs)
  .replace("{{BUILD}}", build);
const draft = fill(tpl, "");
const icons = readdirSync("icons").map(f => `./icons/${f}`);
const assets = ["./", "./index.html", "./manifest.webmanifest", ...icons, ...fontFiles];
const hash = createHash("sha1").update(draft + JSON.stringify(assets) + readFileSync("manifest.webmanifest")).digest("hex").slice(0, 10);
const buildId = hash; // chỉ đổi khi nội dung đổi → không báo "bản mới" thừa
writeFileSync("index.html", fill(tpl, buildId));

// 4. Service worker
const sw = readFileSync("src/sw.template.js", "utf8").replace("{{BUILD}}", buildId).replace("{{ASSETS}}", JSON.stringify(assets, null, 2));
writeFileSync("sw.js", sw);
console.log(`Build ${buildId}: index.html ${(Buffer.byteLength(readFileSync("index.html")) / 1024).toFixed(0)} KB, ${fontFiles.length} font, ${icons.length} icon`);
