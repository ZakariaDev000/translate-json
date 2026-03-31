/**
 * Detect and preserve interpolation variables in translation strings.
 * Supports: {{name}}, {count}, %s, %d, $t(key), etc.
 */

interface Placeholder {
  original: string;
  token: string;
}

const PATTERNS: RegExp[] = [
  /\{\{[^}]+\}\}/g,      // {{name}}, {{count}}
  /\{[a-zA-Z_]\w*\}/g,   // {name}, {count}
  /%[sd]/g,               // %s, %d
  /\$t\([^)]+\)/g,        // $t(key), $t(namespace:key)
  /%\d?\$[sd]/g,          // %1$s, %2$d (positional)
];

export function extractPlaceholders(text: string): Placeholder[] {
  const placeholders: Placeholder[] = [];
  let index = 0;

  for (const pattern of PATTERNS) {
    const regex = new RegExp(pattern.source, pattern.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      // Avoid duplicates (e.g., {name} matched by both patterns)
      const token = `__PH${index}__`;
      placeholders.push({ original: match[0], token });
      index++;
    }
  }

  // Deduplicate by original value
  const seen = new Set<string>();
  const unique: Placeholder[] = [];
  for (const p of placeholders) {
    if (!seen.has(p.original)) {
      seen.add(p.original);
      unique.push(p);
    }
  }

  // Re-index tokens
  return unique.map((p, i) => ({ original: p.original, token: `__PH${i}__` }));
}

export function replacePlaceholders(text: string, placeholders: Placeholder[]): string {
  let result = text;
  for (const p of placeholders) {
    result = result.split(p.original).join(p.token);
  }
  return result;
}

export function restorePlaceholders(text: string, placeholders: Placeholder[]): string {
  let result = text;
  for (const p of placeholders) {
    result = result.split(p.token).join(p.original);
  }
  return result;
}
