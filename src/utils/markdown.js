// Небольшой разбор Markdown для уроков и ответов ИИ-помощника. Результат —
// дерево, которое рисует компонент Markdown через React: HTML из текста никогда
// не вставляется напрямую, поэтому материалы и ответы модели не могут
// выполнить скрипт или подменить разметку страницы.
//
// Поддерживается то, что нужно в учебных текстах: заголовки, абзацы, списки
// (в том числе вложенные), цитаты, блоки кода, линия, **жирный**, *курсив*,
// `код`, [ссылки](https://…), ![картинки](https://…) и голые https-ссылки.

import { safeUrl } from './content.js';

const ITEM_RE = /^(\s*)([-*+]|(\d{1,9})[.)])(\s+)(.*)$/;
const HR_RE = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/;
const FENCE_RE = /^\s*(```|~~~)\s*([\w+#.-]*)\s*$/;
const HEADING_RE = /^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/;
const QUOTE_RE = /^\s{0,3}>/;

const indentOf = (l) => l.length - l.trimStart().length;

function matchItem(line) {
  if (HR_RE.test(line)) return null;
  const m = line.match(ITEM_RE);
  if (!m) return null;
  return { indent: m[1].length, ordered: !!m[3], num: m[3] ? Number(m[3]) : 1, text: m[5], width: m[1].length + m[2].length + m[4].length };
}

function startsBlock(line) {
  return FENCE_RE.test(line) || HEADING_RE.test(line) || HR_RE.test(line) || QUOTE_RE.test(line) || !!matchItem(line);
}

function dedent(lines) {
  const ind = Math.min(...lines.filter((l) => l.trim()).map(indentOf));
  return Number.isFinite(ind) && ind > 0 ? lines.map((l) => l.slice(ind)) : lines;
}

// Ссылка из текста материалов: внутренняя (#/…) или http(s). Всё прочее —
// просто текст: материалы пишет преподаватель, а открывают все студенты.
export function linkTarget(href) {
  if (/^#\/[\w-]*(\?[\w=&%.-]*)?$/.test(href)) return { href, internal: true };
  const url = safeUrl(href);
  return url ? { href: url, internal: false } : null;
}

export function parseMarkdown(src) {
  const lines = String(src ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, '    ')
    .split('\n');
  return parseBlocks(lines, 0);
}

function parseBlocks(lines, depth) {
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i += 1;
      continue;
    }
    const fence = line.match(FENCE_RE);
    if (fence) {
      const body = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith(fence[1])) {
        body.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push({ type: 'code', lang: fence[2], text: dedent(body).join('\n') });
      continue;
    }
    const h = line.match(HEADING_RE);
    if (h) {
      blocks.push({ type: 'heading', level: h[1].length, inline: parseInline(h[2]) });
      i += 1;
      continue;
    }
    if (HR_RE.test(line)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }
    if (QUOTE_RE.test(line)) {
      const body = [];
      while (i < lines.length && QUOTE_RE.test(lines[i])) {
        body.push(lines[i].replace(/^\s{0,3}>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'quote', blocks: depth < 8 ? parseBlocks(body, depth + 1) : [{ type: 'paragraph', inline: parseInline(body.join('\n')) }] });
      continue;
    }
    const item = matchItem(line);
    if (item && depth < 8) {
      const [list, next] = parseList(lines, i, item, depth);
      blocks.push(list);
      i = next;
      continue;
    }
    const para = [line.trim()];
    i += 1;
    while (i < lines.length && lines[i].trim() && !startsBlock(lines[i])) {
      para.push(lines[i].trim());
      i += 1;
    }
    blocks.push({ type: 'paragraph', inline: parseInline(para.join('\n')) });
  }
  return blocks;
}

function parseList(lines, start, first, depth) {
  const base = first.indent;
  const items = [];
  let i = start;
  while (i < lines.length) {
    const m = matchItem(lines[i]);
    if (!m || m.indent !== base || m.ordered !== first.ordered) break;
    const body = [m.text];
    i += 1;
    while (i < lines.length) {
      const l = lines[i];
      if (!l.trim()) {
        // Пустая строка внутри пункта — только если дальше идёт отступ
        let j = i + 1;
        while (j < lines.length && !lines[j].trim()) j += 1;
        if (j < lines.length && indentOf(lines[j]) > base) {
          body.push('');
          i += 1;
          continue;
        }
        break;
      }
      const ind = indentOf(l);
      if (ind > base) {
        body.push(l.slice(Math.min(ind, m.width)));
        i += 1;
        continue;
      }
      if (!startsBlock(l)) {
        body.push(l.trim());
        i += 1;
        continue;
      }
      break;
    }
    items.push({ blocks: parseBlocks(body, depth + 1) });
    let j = i;
    while (j < lines.length && !lines[j].trim()) j += 1;
    const nm = j < lines.length ? matchItem(lines[j]) : null;
    if (nm && nm.indent === base && nm.ordered === first.ordered) i = j;
    else break;
  }
  return [{ type: 'list', ordered: first.ordered, start: first.num, items }, i];
}

function matchLink(s, i) {
  if (s[i] !== '[') return null;
  let depth = 0;
  let j = i;
  for (; j < s.length; j += 1) {
    if (s[j] === '\\') {
      j += 1;
      continue;
    }
    if (s[j] === '[') depth += 1;
    else if (s[j] === ']') {
      depth -= 1;
      if (depth === 0) break;
    }
  }
  if (j >= s.length || s[j + 1] !== '(') return null;
  const close = s.indexOf(')', j + 2);
  if (close < 0) return null;
  const href = s.slice(j + 2, close).trim();
  if (!href || /\s/.test(href)) return null;
  return { text: s.slice(i + 1, j), href, end: close + 1 };
}

function findClose(s, from, mark) {
  for (let j = from; j < s.length; j += 1) {
    if (s[j] === '\\') {
      j += 1;
      continue;
    }
    if (s[j] === '`') {
      const end = s.indexOf('`', j + 1);
      if (end > j) {
        j = end;
        continue;
      }
    }
    if (s.startsWith(mark, j) && s[j - 1] !== ' ' && j > from) {
      // Одиночная звёздочка не закрывается половиной двойной
      if (mark.length === 1 && s[j + 1] === mark && s[j - 1] !== mark) continue;
      if (mark === '_' && /[\p{L}\p{N}]/u.test(s[j + 1] || '')) continue;
      return j;
    }
  }
  return -1;
}

export function parseInline(s) {
  const out = [];
  let buf = '';
  const flush = () => {
    if (buf) out.push({ t: 'text', v: buf });
    buf = '';
  };
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === '\\' && i + 1 < s.length && /[\\`*_[\]()#!>~|-]/.test(s[i + 1])) {
      buf += s[i + 1];
      i += 2;
      continue;
    }
    if (ch === '\n') {
      flush();
      out.push({ t: 'br' });
      i += 1;
      continue;
    }
    if (ch === '`') {
      const end = s.indexOf('`', i + 1);
      if (end > i + 1) {
        flush();
        out.push({ t: 'code', v: s.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }
    if (ch === '!' && s[i + 1] === '[') {
      const m = matchLink(s, i + 1);
      if (m) {
        flush();
        out.push({ t: 'img', alt: m.text, src: m.href });
        i = m.end;
        continue;
      }
    }
    if (ch === '[') {
      const m = matchLink(s, i);
      if (m) {
        flush();
        out.push({ t: 'link', href: m.href, c: parseInline(m.text) });
        i = m.end;
        continue;
      }
    }
    if (ch === '*' || ch === '_') {
      const mark = s[i + 1] === ch ? ch + ch : ch;
      const from = i + mark.length;
      const prev = s[i - 1] || '';
      const opens = s[from] && s[from] !== ' ' && !(ch === '_' && /[\p{L}\p{N}]/u.test(prev));
      if (opens) {
        const end = findClose(s, from, mark);
        if (end > from) {
          flush();
          out.push({ t: mark.length === 2 ? 'strong' : 'em', c: parseInline(s.slice(from, end)) });
          i = end + mark.length;
          continue;
        }
      }
    }
    if (ch === 'h' && !/[\p{L}\p{N}]/u.test(s[i - 1] || '')) {
      const m = s.slice(i).match(/^https?:\/\/[^\s<>()]*[^\s<>().,:;!?"'»]/);
      if (m) {
        flush();
        out.push({ t: 'link', href: m[0], c: [{ t: 'text', v: m[0] }] });
        i += m[0].length;
        continue;
      }
    }
    buf += ch;
    i += 1;
  }
  flush();
  return out;
}

// Простой текст из Markdown — для краткого описания и контекста ИИ
export function plainText(src, max = Infinity) {
  const s = String(src ?? '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s;
}
