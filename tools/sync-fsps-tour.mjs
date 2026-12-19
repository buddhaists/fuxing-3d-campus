// 同步 360fsps2026 Marzipano 導覽站的場景資料 → data/tour.js
// 用法：node tools/sync-fsps-tour.mjs            （從線上導覽站抓 data.js）
//       node tools/sync-fsps-tour.mjs ./data.js  （改讀本機的 Marzipano Tool 匯出檔）
// 導覽站在 Marzipano Tool 重新匯出、新增或調整場景後，執行一次即可更新 3D 校園內的 360° 導覽。
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const BASE = 'https://buddhaists.github.io/360fsps2026/';
const src = process.argv[2];
const text = src ? await readFile(src, 'utf8') : await (await fetch(BASE + 'data.js')).text();

// data.js 內容為 `var APP_DATA = {...};`，只取 JSON 本體解析，不執行任何程式碼
const json = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
const data = JSON.parse(json);

const r = n => Math.round(n * 1e4) / 1e4;
// 「E010學校大門」「復興運動場R0010328OK」「中庭_面對北棟愛悅樓_」→ 去掉拍攝編號與底線
const cleanName = n => n.replace(/^E\d+\s*/i, '').replace(/R\d{6,}(OK)?/gi, '').replace(/OK$/i, '')
  .replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();
const stripHtml = h => String(h || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();

const scenes = data.scenes.map(s => ({
  id: s.id,
  name: s.name,
  title: cleanName(s.name),
  faceSize: s.faceSize,
  levels: s.levels,
  view: [r(s.initialViewParameters.yaw), r(s.initialViewParameters.pitch), r(s.initialViewParameters.fov)],
  links: (s.linkHotspots || []).map(h => [h.target, r(h.yaw), r(h.pitch), r(h.rotation || 0)]),
  infos: (s.infoHotspots || []).map(h => [r(h.yaw), r(h.pitch), stripHtml(h.title), stripHtml(h.text)])
}));

const out = '// 360fsps2026 Marzipano 導覽站場景資料（由 tools/sync-fsps-tour.mjs 自動產生，請勿手動修改）\n'
  + `// 來源：${BASE}data.js　圖磚：${BASE}tiles/<id>/{z}/{f}/{y}/{x}.jpg\n`
  + '// links: [目標場景, yaw, pitch, 箭頭旋轉]　infos: [yaw, pitch, 標題, 內文]（角度皆為弧度）\n'
  + 'window.CAMPUS_TOUR = {\n'
  + `  "name": ${JSON.stringify(data.name)},\n  "base": ${JSON.stringify(BASE)},\n  "scenes": [\n`
  + scenes.map(s => '    ' + JSON.stringify(s)).join(',\n') + '\n  ]\n};\n';   // 一個場景一行，方便比對差異

const dest = fileURLToPath(new URL('../data/tour.js', import.meta.url));
await writeFile(dest, out);
console.log(`已寫入 ${dest}：${scenes.length} 個場景`);
