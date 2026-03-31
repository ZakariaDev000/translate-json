#!/usr/bin/env node

/**
 * translate-json — Translate i18n JSON files to multiple languages.
 * Zero dependencies. Uses MyMemory free translation API.
 */

import * as fs from 'fs';
import * as path from 'path';
import { extractStrings, rebuildObject } from './parser';
import { translateBatch, getSupportedLanguages } from './translator';
import { readJsonFile, writeJsonFile, buildOutputPath, renderProgress } from './formatter';

interface CliArgs {
  inputFile?: string;
  dir?: string;
  from: string;
  to: string[];
  outputDir?: string;
  dryRun: boolean;
  skipExisting: boolean;
}

function printUsage(): void {
  console.log(`
translate-json — Translate i18n JSON files to multiple languages.

Usage:
  translate-json <file> --to <langs>           Translate a single file
  translate-json --dir <dir> --from <lang> --to <langs>  Translate all JSON in dir

Options:
  --to <langs>        Target languages, comma-separated (fr,es,de,ar)
  --from <lang>       Source language (default: en)
  --output <dir>      Output directory (default: same as input)
  --dir <dir>         Translate all JSON files in directory
  --dry-run           Preview translations without writing files
  --skip-existing     Skip files that already exist
  --help              Show this help

Supported languages: ${getSupportedLanguages().join(', ')}

Examples:
  translate-json en.json --to fr
  translate-json en.json --to fr,es,ar,de
  translate-json en.json --to fr --output locales/
  translate-json --dir locales/ --from en --to fr,es
  translate-json en.json --to fr --dry-run
  translate-json en.json --to fr --skip-existing
`);
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = {
    from: 'en',
    to: [],
    dryRun: false,
    skipExisting: false,
  };

  const positional: string[] = [];
  let i = 0;

  while (i < argv.length) {
    const arg = argv[i];

    switch (arg) {
      case '--to':
        args.to = (argv[++i] || '').split(',').map(s => s.trim()).filter(Boolean);
        break;
      case '--from':
        args.from = argv[++i] || 'en';
        break;
      case '--output':
        args.outputDir = argv[++i];
        break;
      case '--dir':
        args.dir = argv[++i];
        break;
      case '--dry-run':
        args.dryRun = true;
        break;
      case '--skip-existing':
        args.skipExisting = true;
        break;
      case '--help':
      case '-h':
        printUsage();
        process.exit(0);
        break;
      default:
        if (!arg.startsWith('--')) {
          positional.push(arg);
        }
        break;
    }
    i++;
  }

  if (positional.length > 0) {
    args.inputFile = positional[0];
  }

  return args;
}

async function translateFile(
  inputPath: string,
  from: string,
  to: string,
  outputDir: string | undefined,
  dryRun: boolean,
  skipExisting: boolean
): Promise<void> {
  const absInput = path.resolve(inputPath);
  const outPath = buildOutputPath(absInput, to, outputDir ? path.resolve(outputDir) : undefined);

  if (skipExisting && fs.existsSync(outPath)) {
    console.log(`  [${to}] Skipped (already exists): ${outPath}`);
    return;
  }

  // Read and parse
  const data = readJsonFile(absInput);
  const entries = extractStrings(data);

  if (entries.length === 0) {
    console.log(`  [${to}] No translatable strings found.`);
    return;
  }

  console.log(`  [${to}] Translating ${entries.length} strings...`);

  // Translate
  const batchEntries = entries.map(e => ({
    key: e.path.join('.'),
    value: e.value,
  }));

  const translations = await translateBatch(batchEntries, {
    from,
    to,
    onProgress: (done, total) => renderProgress(done, total, to),
  });

  // Rebuild
  const translated = rebuildObject(data, translations);

  if (dryRun) {
    console.log(`  [${to}] DRY RUN — would write to: ${outPath}`);
    console.log(JSON.stringify(translated, null, 2));
    return;
  }

  writeJsonFile(outPath, translated);
  console.log(`  [${to}] Written: ${outPath}`);
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));

  if (args.to.length === 0) {
    console.error('Error: --to is required. Use --help for usage.');
    process.exit(1);
  }

  // Validate languages
  const supported = getSupportedLanguages();
  for (const lang of [args.from, ...args.to]) {
    if (!supported.includes(lang)) {
      console.warn(`Warning: "${lang}" is not in the known language list. Attempting anyway.`);
    }
  }

  let inputFiles: string[] = [];

  if (args.dir) {
    // Directory mode
    const dirPath = path.resolve(args.dir);
    if (!fs.existsSync(dirPath)) {
      console.error(`Error: Directory not found: ${dirPath}`);
      process.exit(1);
    }
    const files = fs.readdirSync(dirPath).filter(f => f.endsWith('.json'));
    // Filter to only source language files
    const srcPattern = new RegExp(`^${args.from}(\\.json)$|\\b${args.from}\\b.*\\.json$`);
    inputFiles = files
      .filter(f => srcPattern.test(f))
      .map(f => path.join(dirPath, f));

    if (inputFiles.length === 0) {
      // If no lang-specific files found, translate all JSON files
      inputFiles = files.map(f => path.join(dirPath, f));
    }
  } else if (args.inputFile) {
    const absPath = path.resolve(args.inputFile);
    if (!fs.existsSync(absPath)) {
      console.error(`Error: File not found: ${absPath}`);
      process.exit(1);
    }
    inputFiles = [absPath];
  } else {
    console.error('Error: Provide an input file or use --dir. Use --help for usage.');
    process.exit(1);
  }

  console.log(`\ntranslate-json`);
  console.log(`Source: ${args.from} | Targets: ${args.to.join(', ')}`);
  console.log(`Files: ${inputFiles.length}${args.dryRun ? ' (DRY RUN)' : ''}\n`);

  for (const file of inputFiles) {
    console.log(`Processing: ${path.basename(file)}`);
    for (const lang of args.to) {
      await translateFile(file, args.from, lang, args.outputDir, args.dryRun, args.skipExisting);
    }
    console.log('');
  }

  console.log('Done.');
}

main().catch((err) => {
  console.error('Fatal error:', err.message || err);
  process.exit(1);
});
