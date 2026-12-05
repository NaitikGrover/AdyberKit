import { marked } from 'marked';

// ---------------------------------------------------------------------------
// Case & Slug Conversions
// ---------------------------------------------------------------------------

export function tokenizeWords(input: string): string[] {
  const normalized = input
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/[_\-./\\]+/g, ' ')
    .trim();
  if (!normalized) return [];
  return normalized.split(/\s+/).filter(Boolean);
}

export function toCamelCase(input: string): string {
  return tokenizeWords(input)
    .map((w, i) => {
      const lower = w.toLowerCase();
      return i === 0 ? lower : lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join('');
}

export function toPascalCase(input: string): string {
  return tokenizeWords(input)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('');
}

export function toSnakeCase(input: string): string {
  return tokenizeWords(input)
    .map((w) => w.toLowerCase())
    .join('_');
}

export function toKebabCase(input: string): string {
  return tokenizeWords(input)
    .map((w) => w.toLowerCase())
    .join('-');
}

export function toConstantCase(input: string): string {
  return tokenizeWords(input)
    .map((w) => w.toUpperCase())
    .join('_');
}

export function toDotCase(input: string): string {
  return tokenizeWords(input)
    .map((w) => w.toLowerCase())
    .join('.');
}

export function toPathCase(input: string): string {
  return tokenizeWords(input)
    .map((w) => w.toLowerCase())
    .join('/');
}

export function toTitleCase(input: string): string {
  const minor = new Set([
    'a', 'an', 'the', 'and', 'but', 'or', 'for', 'nor', 'on', 'at', 'to', 'from', 'by', 'in', 'of',
  ]);
  const words = input.trim().split(/\s+/).filter(Boolean);
  return words
    .map((w, idx) => {
      const lower = w.toLowerCase();
      if (idx !== 0 && idx !== words.length - 1 && minor.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

export function toSentenceCase(input: string): string {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return '';
  return trimmed.replace(/(^\s*[a-z])|([.!?]\s+[a-z])/g, (m) => m.toUpperCase());
}

export function toUrlSlug(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// ---------------------------------------------------------------------------
// Text Metrics & Analysis
// ---------------------------------------------------------------------------

export interface TextMetrics {
  chars: number;
  charsNoSpaces: number;
  bytes: number;
  words: number;
  wordsList: string[];
  lines: number;
  nonEmptyLines: number;
  emptyLines: number;
  maxLineLength: number;
  paragraphs: number;
  sentences: number;
  sentencesList: string[];
  avgWordLen: string;
  avgWordsPerSentence: string;
  avgWordsPerParagraph: string;
}

export function analyzeTextMetrics(text: string): TextMetrics {
  const chars = text.length;
  const charsNoSpaces = text.replace(/\s/g, '').length;
  const bytes = new Blob([text]).size;
  const wordsList = text.trim() ? text.trim().match(/[\p{L}\p{N}''-]+/gu) ?? [] : [];
  const words = wordsList.length;

  const rawLines = text === '' ? [] : text.split(/\r?\n/);
  const lines = rawLines.length;
  const nonEmptyLines = rawLines.filter((l) => l.trim().length > 0).length;
  const emptyLines = lines - nonEmptyLines;
  const maxLineLength = rawLines.reduce((max, l) => Math.max(max, l.length), 0);

  const paragraphs = text.trim()
    ? text
        .trim()
        .split(/\r?\n\s*\r?\n/)
        .filter((p) => p.trim().length > 0).length
    : 0;

  const sentencesList = text.trim()
    ? text
        .trim()
        .split(/(?<=[.!?])\s+|\n+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0)
    : [];
  const sentences = sentencesList.length;

  const avgWordLen =
    words > 0 ? (wordsList.reduce((acc, w) => acc + w.length, 0) / words).toFixed(1) : '0.0';
  const avgWordsPerSentence = sentences > 0 ? (words / sentences).toFixed(1) : '0.0';
  const avgWordsPerParagraph = paragraphs > 0 ? (words / paragraphs).toFixed(1) : '0.0';

  return {
    chars,
    charsNoSpaces,
    bytes,
    words,
    wordsList,
    lines,
    nonEmptyLines,
    emptyLines,
    maxLineLength,
    paragraphs,
    sentences,
    sentencesList,
    avgWordLen,
    avgWordsPerSentence,
    avgWordsPerParagraph,
  };
}

export function findDuplicateWords(
  text: string,
  caseSensitive = false,
): { word: string; count: number; consecutive: number }[] {
  const tokens = text.match(/[\p{L}\p{N}''-]+/gu) ?? [];
  const counts = new Map<string, number>();
  const consecutiveCounts = new Map<string, number>();
  let prev = '';

  for (const raw of tokens) {
    const key = caseSensitive ? raw : raw.toLowerCase();
    counts.set(key, (counts.get(key) ?? 0) + 1);
    if (key === prev) {
      consecutiveCounts.set(key, (consecutiveCounts.get(key) ?? 0) + 1);
    }
    prev = key;
  }

  return Array.from(counts.entries())
    .filter(([, count]) => count > 1)
    .map(([word, count]) => ({
      word,
      count,
      consecutive: consecutiveCounts.get(word) ?? 0,
    }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word));
}

export function findRepeatedPhrases(
  text: string,
  minWords = 2,
  maxWords = 4,
  minCount = 2,
): { phrase: string; words: number; count: number }[] {
  const tokens = (text.match(/[\p{L}\p{N}''-]+/gu) ?? []).map((t) => t.toLowerCase());
  const results: { phrase: string; words: number; count: number }[] = [];

  for (let n = minWords; n <= maxWords; n++) {
    const map = new Map<string, number>();
    for (let i = 0; i <= tokens.length - n; i++) {
      const phrase = tokens.slice(i, i + n).join(' ');
      map.set(phrase, (map.get(phrase) ?? 0) + 1);
    }
    for (const [phrase, count] of map.entries()) {
      if (count >= minCount) {
        results.push({ phrase, words: n, count });
      }
    }
  }

  return results.sort((a, b) => b.count - a.count || b.words - a.words || a.phrase.localeCompare(b.phrase));
}

// ---------------------------------------------------------------------------
// Line & Text Cleaning Transforms
// ---------------------------------------------------------------------------

export function stripHtmlTags(input: string, preserveBreaks = true): string {
  const withBreaks = preserveBreaks
    ? input.replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr)\b[^>]*>/gi, '\n')
    : input;
  const doc = new DOMParser().parseFromString(withBreaks, 'text/html');
  return (doc.body.textContent ?? withBreaks.replace(/<[^>]*>/g, '')).replace(/\n{3,}/g, '\n\n').trim();
}

export function convertSmartQuotes(input: string, mode: 'to-smart' | 'to-straight' = 'to-smart'): string {
  if (mode === 'to-straight') {
    return input
      .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
      .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
      .replace(/\u2014/g, '--')
      .replace(/\u2013/g, '-')
      .replace(/\u2026/g, '...');
  }
  return input
    .replace(/(\s|^|[([{])"/g, '$1\u201C')
    .replace(/"/g, '\u201D')
    .replace(/(\s|^|[([{])'/g, '$1\u2018')
    .replace(/'/g, '\u2019')
    .replace(/---/g, '\u2014')
    .replace(/--/g, '\u2014')
    .replace(/\.\.\./g, '\u2026');
}

// ---------------------------------------------------------------------------
// Extractors
// ---------------------------------------------------------------------------

export type ExtractKind =
  | 'urls'
  | 'emails'
  | 'hashtags'
  | 'mentions'
  | 'numbers'
  | 'phones'
  | 'ipv4';

export function extractByKind(text: string, kind: ExtractKind): string[] {
  if (!text) return [];
  switch (kind) {
    case 'urls':
      return text.match(/https?:\/\/[^\s<>"{}|\\^`[\]]+/gi) ?? [];
    case 'emails':
      return text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) ?? [];
    case 'hashtags':
      return text.match(/(?:^|\s)(#[a-zA-Z0-9_]+)/g)?.map((m) => m.trim()) ?? [];
    case 'mentions':
      return text.match(/(?:^|\s)(@[a-zA-Z0-9_.-]+)/g)?.map((m) => m.trim()) ?? [];
    case 'numbers':
      return text.match(/-?\d+(?:\.\d+)?/g) ?? [];
    case 'phones': {
      const matches =
        text.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)|\d{2,4})[\s.-]?\d{3,4}[\s.-]?\d{3,4}/g) ?? [];
      return matches
        .map((m) => m.trim())
        .filter((m) => {
          const digits = m.replace(/\D/g, '');
          return digits.length >= 7 && digits.length <= 15;
        });
    }
    case 'ipv4': {
      const candidates = text.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g) ?? [];
      return candidates.filter((ip) =>
        ip.split('.').every((octet) => {
          const n = Number(octet);
          return n >= 0 && n <= 255 && String(n) === octet;
        }),
      );
    }
  }
}

// ---------------------------------------------------------------------------
// Markdown Utilities
// ---------------------------------------------------------------------------

export function markdownToHtml(md: string): string {
  try {
    return String(marked.parse(md, { async: false, gfm: true, breaks: true }));
  } catch {
    return '<p>Unable to parse markdown.</p>';
  }
}

export function htmlToMarkdown(html: string): string {
  if (!html.trim()) return '';
  const doc = new DOMParser().parseFromString(html, 'text/html');

  function walk(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent ?? '';
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return '';

    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();
    const children = Array.from(el.childNodes).map(walk).join('');

    switch (tag) {
      case 'h1':
        return `\n# ${children.trim()}\n\n`;
      case 'h2':
        return `\n## ${children.trim()}\n\n`;
      case 'h3':
        return `\n### ${children.trim()}\n\n`;
      case 'h4':
        return `\n#### ${children.trim()}\n\n`;
      case 'h5':
        return `\n##### ${children.trim()}\n\n`;
      case 'h6':
        return `\n###### ${children.trim()}\n\n`;
      case 'p':
        return `${children.trim()}\n\n`;
      case 'br':
        return '  \n';
      case 'hr':
        return '\n---\n\n';
      case 'strong':
      case 'b':
        return `**${children.trim()}**`;
      case 'em':
      case 'i':
        return `*${children.trim()}*`;
      case 'del':
      case 's':
        return `~~${children.trim()}~~`;
      case 'code': {
        if (el.parentElement?.tagName.toLowerCase() === 'pre') return children;
        return `\`${children}\``;
      }
      case 'pre': {
        const codeEl = el.querySelector('code');
        const cls = codeEl?.className ?? '';
        const lang = cls.match(/language-([\w-]+)/)?.[1] ?? '';
        const body = (codeEl?.textContent ?? el.textContent ?? '').replace(/\n$/, '');
        return `\n\`\`\`${lang}\n${body}\n\`\`\`\n\n`;
      }
      case 'blockquote':
        return (
          children
            .trim()
            .split('\n')
            .map((line) => `> ${line}`)
            .join('\n') + '\n\n'
        );
      case 'a': {
        const href = el.getAttribute('href') ?? '';
        return `[${children.trim() || href}](${href})`;
      }
      case 'img': {
        const src = el.getAttribute('src') ?? '';
        const alt = el.getAttribute('alt') ?? '';
        return `![${alt}](${src})`;
      }
      case 'ul':
        return (
          Array.from(el.children)
            .map((li) => `- ${walk(li).trim()}`)
            .join('\n') + '\n\n'
        );
      case 'ol':
        return (
          Array.from(el.children)
            .map((li, idx) => `${idx + 1}. ${walk(li).trim()}`)
            .join('\n') + '\n\n'
        );
      case 'li':
        return children;
      case 'script':
      case 'style':
        return '';
      default:
        return children;
    }
  }

  return walk(doc.body)
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export interface MarkdownHeading {
  level: number;
  text: string;
  slug: string;
}

export function extractMarkdownHeadings(md: string): MarkdownHeading[] {
  const lines = md.split(/\r?\n/);
  const headings: MarkdownHeading[] = [];
  let inFence = false;
  const slugCounts = new Map<string, number>();

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = line.match(/^(#{1,6})\s+(.+?)\s*#*$/);
    if (!match) continue;
    const level = match[1].length;
    const text = match[2].trim();
    const baseSlug = toUrlSlug(text) || 'section';
    const count = slugCounts.get(baseSlug) ?? 0;
    slugCounts.set(baseSlug, count + 1);
    const slug = count === 0 ? baseSlug : `${baseSlug}-${count}`;
    headings.push({ level, text, slug });
  }

  return headings;
}

export interface MarkdownLink {
  label: string;
  url: string;
  kind: 'inline' | 'image' | 'autolink';
}

export function extractMarkdownLinks(md: string): MarkdownLink[] {
  const links: MarkdownLink[] = [];
  const imgRegex = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  const linkRegex = /(?<!!)\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  const autoRegex = /<(https?:\/\/[^>]+)>/g;

  for (const m of md.matchAll(imgRegex)) {
    links.push({ label: m[1] || '(image)', url: m[2], kind: 'image' });
  }
  for (const m of md.matchAll(linkRegex)) {
    links.push({ label: m[1], url: m[2], kind: 'inline' });
  }
  for (const m of md.matchAll(autoRegex)) {
    links.push({ label: m[1], url: m[1], kind: 'autolink' });
  }
  return links;
}

export function formatMarkdownText(md: string): string {
  const lines = md.split(/\r?\n/);
  const out: string[] = [];
  let inFence = false;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i].replace(/[ \t]+$/, '');
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      out.push(line.trim());
      continue;
    }
    if (inFence) {
      out.push(line);
      continue;
    }
    // Ensure space after # in headings
    line = line.replace(/^(#{1,6})([^#\s])/, '$1 $2');
    // Normalize unordered list markers (* or + -> -)
    line = line.replace(/^(\s*)[*+]\s+/, '$1- ');
    // Collapse multiple blank lines
    if (line === '' && out[out.length - 1] === '') {
      continue;
    }
    out.push(line);
  }
  return out.join('\n').trim() + '\n';
}

// ---------------------------------------------------------------------------
// Line Diff (LCS)
// ---------------------------------------------------------------------------

export interface DiffLine {
  type: 'equal' | 'add' | 'remove';
  text: string;
  leftNum?: number;
  rightNum?: number;
}

export function computeLineDiff(
  leftText: string,
  rightText: string,
  options: { ignoreWhitespace?: boolean; ignoreCase?: boolean } = {},
): DiffLine[] {
  const leftLines = leftText === '' ? [] : leftText.split(/\r?\n/);
  const rightLines = rightText === '' ? [] : rightText.split(/\r?\n/);

  const norm = (s: string) => {
    let r = options.ignoreWhitespace ? s.trim().replace(/\s+/g, ' ') : s;
    if (options.ignoreCase) r = r.toLowerCase();
    return r;
  };

  const m = leftLines.length;
  const n = rightLines.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (norm(leftLines[i]) === norm(rightLines[j])) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const result: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (norm(leftLines[i]) === norm(rightLines[j])) {
      result.push({ type: 'equal', text: rightLines[j], leftNum: i + 1, rightNum: j + 1 });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      result.push({ type: 'remove', text: leftLines[i], leftNum: i + 1 });
      i++;
    } else {
      result.push({ type: 'add', text: rightLines[j], rightNum: j + 1 });
      j++;
    }
  }
  while (i < m) {
    result.push({ type: 'remove', text: leftLines[i], leftNum: i + 1 });
    i++;
  }
  while (j < n) {
    result.push({ type: 'add', text: rightLines[j], rightNum: j + 1 });
    j++;
  }

  return result;
}

// ---------------------------------------------------------------------------
// Unicode Fancy Text & Fancy-to-Plain
// ---------------------------------------------------------------------------

function mapAlphaRange(
  text: string,
  upperStart: number,
  lowerStart: number,
  digitStart?: number,
  exceptions: Record<string, string> = {},
): string {
  return Array.from(text)
    .map((ch) => {
      if (exceptions[ch]) return exceptions[ch];
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) return String.fromCodePoint(upperStart + (code - 65));
      if (code >= 97 && code <= 122) return String.fromCodePoint(lowerStart + (code - 97));
      if (digitStart !== undefined && code >= 48 && code <= 57) {
        return String.fromCodePoint(digitStart + (code - 48));
      }
      return ch;
    })
    .join('');
}

const SMALL_CAPS_MAP: Record<string, string> = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ',
  k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ',
  u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
};

const FLIP_MAP: Record<string, string> = {
  a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ',
  k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ',
  u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z',
  A: '∀', B: '𐐒', C: 'Ɔ', D: 'ᗡ', E: 'Ǝ', F: 'Ⅎ', G: 'פ', H: 'H', I: 'I', J: 'ſ',
  K: 'ʞ', L: '˥', M: 'W', N: 'N', O: 'O', P: 'Ԁ', Q: 'Q', R: 'ᴚ', S: 'S', T: '┴',
  U: '∩', V: 'Λ', W: 'M', X: 'X', Y: '⅄', Z: 'Z',
  '1': 'Ɩ', '2': 'ᄅ', '3': 'Ɛ', '4': 'ㄣ', '5': 'ϛ', '6': '9', '7': 'ㄥ', '8': '8', '9': '6', '0': '0',
  '.': '˙', ',': "'", '?': '¿', '!': '¡', '(': ')', ')': '(', '[': ']', ']': '[',
};

export function toBoldText(text: string, sans = false): string {
  return sans
    ? mapAlphaRange(text, 0x1d5d4, 0x1d5ee, 0x1d7ec)
    : mapAlphaRange(text, 0x1d400, 0x1d41a, 0x1d7ce);
}

export function toItalicText(text: string, sans = false): string {
  return sans
    ? mapAlphaRange(text, 0x1d608, 0x1d622)
    : mapAlphaRange(text, 0x1d434, 0x1d44e, undefined, { h: 'ℎ' });
}

export function toCursiveText(text: string, bold = false): string {
  if (bold) {
    return mapAlphaRange(text, 0x1d4d0, 0x1d4ea);
  }
  return mapAlphaRange(text, 0x1d49c, 0x1d4b6, undefined, {
    B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ', e: 'ℯ', g: 'ℊ', o: 'ℴ',
  });
}

export function toStrikethroughText(text: string): string {
  return Array.from(text)
    .map((ch) => (ch === '\n' || ch === '\r' ? ch : `${ch}\u0336`))
    .join('');
}

export function toUpsideDownText(text: string): string {
  return Array.from(text)
    .reverse()
    .map((c) => FLIP_MAP[c] ?? c)
    .join('');
}

export function toSmallCapsText(text: string): string {
  return Array.from(text)
    .map((c) => SMALL_CAPS_MAP[c.toLowerCase()] ?? c)
    .join('');
}

export function toBubbleText(text: string, filled = false): string {
  if (filled) {
    return mapAlphaRange(text, 0x1f150, 0x1f150, undefined, { '0': '⓿' });
  }
  return mapAlphaRange(text, 0x24b6, 0x24d0, 0x2460, { '0': '⓪' });
}

const FANCY_REVERSE_MAP: Record<string, string> = (() => {
  const map: Record<string, string> = {
    'ℎ': 'h', 'ℬ': 'B', 'ℰ': 'E', 'ℱ': 'F', 'ℋ': 'H', 'ℐ': 'I', 'ℒ': 'L', 'ℳ': 'M', 'ℛ': 'R',
    'ℯ': 'e', 'ℊ': 'g', 'ℴ': 'o', 'ℭ': 'C', 'ℌ': 'H', 'ℑ': 'I', 'ℜ': 'R', 'ℨ': 'Z',
    'ℂ': 'C', 'ℍ': 'H', 'ℕ': 'N', 'ℙ': 'P', 'ℚ': 'Q', 'ℝ': 'R', 'ℤ': 'Z',
    '⓪': '0', '⓿': '0',
  };

  for (const [k, v] of Object.entries(SMALL_CAPS_MAP)) {
    if (k !== v) map[v] = k;
  }

  const alphaRanges: [number, number][] = [
    [0x1d400, 0x1d41a], // serif bold
    [0x1d434, 0x1d44e], // serif italic
    [0x1d468, 0x1d482], // serif bold italic
    [0x1d49c, 0x1d4b6], // script
    [0x1d4d0, 0x1d4ea], // bold script
    [0x1d504, 0x1d51e], // fraktur
    [0x1d538, 0x1d552], // double-struck
    [0x1d56c, 0x1d586], // bold fraktur
    [0x1d5a0, 0x1d5ba], // sans
    [0x1d5d4, 0x1d5ee], // sans bold
    [0x1d608, 0x1d622], // sans italic
    [0x1d63c, 0x1d656], // sans bold italic
    [0x1d670, 0x1d68a], // monospace
    [0x24b6, 0x24d0],   // circled
    [0x1f150, 0x1f150], // negative circled
  ];

  for (const [upperStart, lowerStart] of alphaRanges) {
    for (let i = 0; i < 26; i++) {
      map[String.fromCodePoint(upperStart + i)] = String.fromCharCode(65 + i);
      if (lowerStart !== upperStart) {
        map[String.fromCodePoint(lowerStart + i)] = String.fromCharCode(97 + i);
      }
    }
  }

  const digitStarts = [0x1d7ce, 0x1d7d8, 0x1d7e2, 0x1d7ec, 0x1d7f6];
  for (const ds of digitStarts) {
    for (let i = 0; i < 10; i++) {
      map[String.fromCodePoint(ds + i)] = String.fromCharCode(48 + i);
    }
  }
  for (let i = 0; i < 9; i++) {
    map[String.fromCodePoint(0x2460 + i)] = String.fromCharCode(49 + i);
  }

  return map;
})();

export function fancyToPlainText(text: string): string {
  // Strip combining marks (strikethrough \u0336, underline \u0332, etc.) and map styled codepoints
  const stripped = text.normalize('NFKD').replace(/[\u0300-\u036f\u20d0-\u20ff]/g, '');
  return Array.from(stripped)
    .map((ch) => FANCY_REVERSE_MAP[ch] ?? ch)
    .join('');
}
