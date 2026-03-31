/**
 * Output formatting and file writing utilities.
 */

import * as fs from 'fs';
import * as path from 'path';

export function formatJson(obj: unknown, indent: number = 2): string {
  return JSON.stringify(obj, null, indent) + '\n';
}

export function writeJsonFile(filePath: string, obj: unknown): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(filePath, formatJson(obj), 'utf-8');
}

export function readJsonFile(filePath: string): unknown {
  const content = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(content);
}

export function buildOutputPath(
  inputFile: string,
  lang: string,
  outputDir?: string
): string {
  const ext = path.extname(inputFile);
  const base = path.basename(inputFile, ext);

  // If input is like "en.json", output is "fr.json"
  // If input is like "messages.json", output is "messages.fr.json"
  const isLangNamed = /^[a-z]{2}(-[a-zA-Z]{2})?$/.test(base);
  const outName = isLangNamed ? `${lang}${ext}` : `${base}.${lang}${ext}`;

  if (outputDir) {
    return path.join(outputDir, outName);
  }
  return path.join(path.dirname(inputFile), outName);
}

/**
 * Simple progress bar for the terminal.
 */
export function renderProgress(done: number, total: number, lang: string): void {
  const width = 30;
  const pct = Math.round((done / total) * 100);
  const filled = Math.round((done / total) * width);
  const bar = '█'.repeat(filled) + '░'.repeat(width - filled);
  const label = `  [${lang}] ${bar} ${pct}% (${done}/${total})`;
  process.stdout.write(`\r${label}`);
  if (done === total) {
    process.stdout.write('\n');
  }
}
