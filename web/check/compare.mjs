import { readFileSync } from "node:fs";
const read = n => JSON.parse(readFileSync("check/out/" + n + ".json", "utf8"));
const [a, b] = [read("before"), read("after")];
let bad = 0, changed = 0;
const want = JSON.parse(readFileSync("check/expected.json", "utf8"));
for (const path of Object.keys(a)) {
  const [x, y] = [a[path], b[path]];
  if (x.status !== 200 || y.status !== 200) { console.log("STATUS", path, x.status, y.status); bad++; }
  if (JSON.stringify(x) === JSON.stringify(y)) continue;
  changed++;
  const i = y.faq.findIndex((f, n) => f[1] !== x.faq[n]?.[1]);
  const added = i < 0 ? "" : y.faq[i][1].slice(0, y.faq[i][1].length - x.faq[i][1].length);
  const undo = value => JSON.stringify(value).replaceAll(JSON.stringify(added).slice(1, -1), "");
  const strip = page => ({ ...page, data: page.data.map(d => d.replace(/"dateModified":"[^"]*"/g, "")) });
  if (!added || undo(strip(y)) !== undo(strip(x)) || !y.data.join("").includes(added)) { console.log("OTHER CHANGE", path, added); bad++; }
  if (added.trim() !== want[path]) { console.log("NOT AS APPROVED", path, added); bad++; }
  console.log("ANSWER | " + path + " | " + y.faq[i]?.[0] + " | " + added);
}
console.log("Pages", Object.keys(a).length, "changed", changed, "problems", bad);
process.exit(bad || changed !== 100 ? 1 : 0);
