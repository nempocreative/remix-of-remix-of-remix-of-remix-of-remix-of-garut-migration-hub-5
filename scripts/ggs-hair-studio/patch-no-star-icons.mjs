// Owner request: no star-shaped icons anywhere on the GGS web.
// The upstream source uses Sparkles in a services note and in the account points mark,
// so both are swapped for icons that fit the copy. Missing strings are skipped, so a
// changed upstream line can never break the build.
// Usage: node patch-no-star-icons.mjs <ggs-visit app dir>
import fs from "node:fs";
import path from "node:path";

const app = process.argv[2];
const file = path.join(app, "src/App.tsx");
let s = fs.readFileSync(file, "utf8");

const swaps = [
  ["<Sparkles size={18} />", "<Info size={18} />"],
  ["<Sparkles size={19} />", "<Coins size={19} />"],
];
let swapped = 0;
for (const [from, to] of swaps) {
  if (!s.includes(from)) continue;
  s = s.split(from).join(to);
  swapped++;
}

const match = s.match(/import\s*\{([^}]*)\}\s*from\s*['"]lucide-react['"]/);
if (match) {
  const present = match[1].split(",").map((part) => part.trim()).filter(Boolean);
  const missing = ["Info", "Coins"].filter((name) => !present.includes(name));
  if (missing.length) s = s.replace(match[0], `import { ${[...present, ...missing].join(", ")} } from 'lucide-react'`);
}

fs.writeFileSync(file, s);
console.log(`GGS star icons swapped: ${swapped}`);
