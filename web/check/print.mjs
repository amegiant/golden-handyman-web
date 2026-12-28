import sharp from "sharp";
import { readdirSync } from "node:fs";
for (const f of readdirSync("check/out").filter(f => f.endsWith(".png"))) {
  const b = await sharp("check/out/" + f).png({ palette: true, colours: 128 }).toBuffer();
  console.log("PIC " + f);
  for (let i = 0; i < b.length; i += 3000) console.log("B64 " + b.subarray(i, i + 3000).toString("base64"));
  console.log("PICEND");
}
