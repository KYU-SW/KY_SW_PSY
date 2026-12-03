// 브라우저 시험 페이지(index.html)의 판정 시험을 명령줄에서 그대로 돌린다 (GitHub Actions용)
//   node webapp/test/run.mjs
import { readFileSync, rmSync, writeFileSync } from "node:fs";

const lines = [];
const element = () => ({ textContent: "", appendChild(child) { lines.push(child.textContent); } });
const sum = element();
globalThis.document = { title: "", createElement: element, getElementById: (id) => (id === "sum" ? sum : element()) };

const html = readFileSync(new URL("index.html", import.meta.url), "utf8");
const code = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
const temp = new URL("_run_tmp.mjs", import.meta.url);      // core/를 같은 상대 경로로 읽도록 옆에 잠깐 만든다
writeFileSync(temp, code);
try {
  await import(temp.href);
} finally {
  rmSync(temp);
}
console.log(lines.join("\n"));
console.log(`\n${sum.textContent}`);
if (!lines.length || lines.some((line) => !line.startsWith("✅"))) process.exitCode = 1;
