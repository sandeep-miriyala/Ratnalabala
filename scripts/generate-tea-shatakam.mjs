import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const inputFile = path.join(root, "Tea.txt");
const outputDir = path.join(root, "content", "TeaShatakam");

let content;
try {
  content = await readFile(inputFile, "utf8");
} catch (error) {
  if (error?.code === "ENOENT") {
    console.error("Tea.txt was not found in the project root.");
    process.exitCode = 1;
  } else {
    throw error;
  }
}

if (content !== undefined) {
  content = content
    .replace(/\r/g, "")
    .replace(/Become a Medium member/gi, "")
    .replace(/ప్రసాదరావు మిరియాల.*$/gm, "")
    .replace(/శుభోదయం.*$/gm, "")
    .trim();

  const poems = content
    .split(/\n(?=\d+\.\s*)/g)
    .map((poem) => poem.trim())
    .filter((poem) => /^\d+\./.test(poem));

  await mkdir(outputDir, { recursive: true });
  let generated = 0;

  for (const poem of poems) {
    const match = poem.match(/^(\d+)\./);
    if (!match) continue;

    const verseNumber = Number.parseInt(match[1], 10);
    const versePadded = String(verseNumber).padStart(3, "0");
    const cleanPoem = poem
      .replace(/^\d+\.\s*/, "")
      .replace(/[౦-౯]+\.?\s*$/gm, "")
      .replace(/\*టీ\*!?/gu, "టీ")
      .trim();

    const markdown = `---
title: "టీ శతకం – పద్యం ${verseNumber}"
verse: ${versePadded}
author: "ప్రసాదరావు మిరియాల, కాకినాడ"
---

${cleanPoem}
`;

    await writeFile(path.join(outputDir, `${versePadded}.md`), markdown, "utf8");
    generated += 1;
  }

  const finalMatch = content.match(
    /ఈ పద్యములను జదివిన[\s\S]*?గనినన్ వినినన్\.?\s*[౦-౯]*/
  );

  if (finalMatch) {
    const finalPoem = finalMatch[0]
      .replace(/[౦-౯]+\.?\s*$/gm, "")
      .replace(/\*టీ\*!?/gu, "టీ")
      .trim();
    const markdown = `---
title: "టీ శతకం – పద్యం 100"
verse: 100
author: "ప్రసాదరావు మిరియాల, కాకినాడ"
---

${finalPoem}
`;

    await writeFile(path.join(outputDir, "100.md"), markdown, "utf8");
    generated += 1;
  }

  console.log(`Generated ${generated} Markdown files in content/TeaShatakam.`);
}
