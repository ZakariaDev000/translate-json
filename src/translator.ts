/**
 * Translation API calls with rate limiting.
 * Uses MyMemory API (free, no key needed, 5000 chars/day).
 * Fallback: LibreTranslate if available.
 */

import * as https from 'https';
import * as http from 'http';
import { extractPlaceholders, replacePlaceholders, restorePlaceholders } from './interpolation';

const MYMEMORY_URL = 'https://api.mymemory.translated.net/get';

// Language code mapping for MyMemory
const LANG_MAP: Record<string, string> = {
  en: 'en', fr: 'fr', es: 'es', de: 'de', ar: 'ar',
  pt: 'pt', it: 'it', nl: 'nl', ru: 'ru', zh: 'zh-CN',
  ja: 'ja', ko: 'ko', tr: 'tr', pl: 'pl', sv: 'sv',
  da: 'da', fi: 'fi', no: 'nb', cs: 'cs', ro: 'ro',
  hu: 'hu', uk: 'uk', hi: 'hi', th: 'th', vi: 'vi',
  id: 'id', ms: 'ms', he: 'he', fa: 'fa', bn: 'bn',
};

export function getSupportedLanguages(): string[] {
  return Object.keys(LANG_MAP);
}

function httpGet(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const mod = url.startsWith('https') ? https : http;
    mod.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => resolve(data));
      res.on('error', reject);
    }).on('error', reject);
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function translateWithMyMemory(
  text: string,
  from: string,
  to: string
): Promise<string | null> {
  const langFrom = LANG_MAP[from] || from;
  const langTo = LANG_MAP[to] || to;
  const langpair = `${langFrom}|${langTo}`;
  const encoded = encodeURIComponent(text);
  const url = `${MYMEMORY_URL}?q=${encoded}&langpair=${langpair}`;

  try {
    const raw = await httpGet(url);
    const json = JSON.parse(raw);
    if (json.responseStatus === 200 && json.responseData?.translatedText) {
      let translated = json.responseData.translatedText as string;
      // MyMemory sometimes returns UNTRANSLATED text in uppercase
      if (translated === text.toUpperCase() && translated !== text) {
        return null;
      }
      return translated;
    }
    return null;
  } catch {
    return null;
  }
}

export interface TranslateOptions {
  from: string;
  to: string;
  rateLimitMs?: number;
  onProgress?: (done: number, total: number) => void;
}

export async function translateBatch(
  entries: { key: string; value: string }[],
  options: TranslateOptions
): Promise<Map<string, string>> {
  const results = new Map<string, string>();
  const { from, to, rateLimitMs = 300, onProgress } = options;
  const total = entries.length;

  for (let i = 0; i < entries.length; i++) {
    const { key, value } = entries[i];

    // Skip empty strings
    if (!value.trim()) {
      results.set(key, value);
      onProgress?.(i + 1, total);
      continue;
    }

    // Extract and protect placeholders
    const placeholders = extractPlaceholders(value);
    const cleaned = replacePlaceholders(value, placeholders);

    // Translate
    const translated = await translateWithMyMemory(cleaned, from, to);

    if (translated) {
      const restored = restorePlaceholders(translated, placeholders);
      results.set(key, restored);
    } else {
      // Fallback: keep original with prefix
      results.set(key, `[UNTRANSLATED] ${value}`);
    }

    onProgress?.(i + 1, total);

    // Rate limiting between requests
    if (i < entries.length - 1) {
      await sleep(rateLimitMs);
    }
  }

  return results;
}
