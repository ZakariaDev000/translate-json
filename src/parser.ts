/**
 * JSON traversal that preserves structure (nested objects, arrays).
 * Extracts all translatable string values with their paths.
 */

export interface TranslatableEntry {
  path: string[];
  value: string;
}

export function extractStrings(obj: unknown, path: string[] = []): TranslatableEntry[] {
  const entries: TranslatableEntry[] = [];

  if (typeof obj === 'string') {
    entries.push({ path: [...path], value: obj });
  } else if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i++) {
      entries.push(...extractStrings(obj[i], [...path, String(i)]));
    }
  } else if (obj !== null && typeof obj === 'object') {
    for (const key of Object.keys(obj as Record<string, unknown>)) {
      entries.push(...extractStrings((obj as Record<string, unknown>)[key], [...path, key]));
    }
  }

  return entries;
}

export function rebuildObject(
  original: unknown,
  translations: Map<string, string>,
  path: string[] = []
): unknown {
  if (typeof original === 'string') {
    const key = path.join('.');
    return translations.get(key) ?? original;
  }

  if (Array.isArray(original)) {
    return original.map((item, i) =>
      rebuildObject(item, translations, [...path, String(i)])
    );
  }

  if (original !== null && typeof original === 'object') {
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(original as Record<string, unknown>)) {
      result[key] = rebuildObject(
        (original as Record<string, unknown>)[key],
        translations,
        [...path, key]
      );
    }
    return result;
  }

  // numbers, booleans, null — keep as-is
  return original;
}
