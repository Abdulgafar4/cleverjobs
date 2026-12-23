export interface ListItem {
  lead?: string;
  text: string;
}

export type Block =
  | { type: 'paragraph'; text: string }
  | { type: 'subheading'; text: string }
  | { type: 'list'; items: ListItem[] }
  | { type: 'pay'; label: string; range: string };

export type SectionKind = 'about' | 'tasks' | 'requirements' | 'benefits' | 'other';

export interface Section {
  title: string;
  kind: SectionKind;
  blocks: Block[];
}

const HTML_RE = /<\/?(p|div|h[1-6]|ul|ol|li|br|strong|em|span)\b[^>]*>/i;
const BULLET_RE = /^\s*[-•*]\s+/;
const SOURCE_FOOTER_RE = /^find (more )?.*on arbeitnow\.?$/i;

// Order matters: "About you" must match requirements before the generic "about".
const KIND_PATTERNS: Array<[SectionKind, RegExp]> = [
  ['requirements', /about you|require|qualif|who you are|you bring|your profile|dein profil|skills|mitbringst/i],
  ['tasks', /you.?ll|responsib|your (role|tasks|mission)|what you.* do|aufgaben|position|the role|the job/i],
  ['benefits', /perk|benefit|we offer|what you.* get|why (join|us)|wir bieten|working at/i],
  ['about', /about|who we are|über uns|company/i],
];

const clean = (value: string | null | undefined): string =>
  (value ?? '').replace(/[ \t\u00a0]+/g, ' ').replace(/ *\n */g, '\n').trim();

function kindOf(title: string): SectionKind {
  return KIND_PATTERNS.find(([, re]) => re.test(title))?.[0] ?? 'other';
}

function createBuilder() {
  const sections: Section[] = [];
  let current: Section | null = null;

  const start = (title: string) => {
    current = { title, kind: kindOf(title), blocks: [] };
    sections.push(current);
  };
  const add = (block: Block) => {
    if (!current) start('Overview');
    current!.blocks.push(block);
  };
  const addText = (text: string) => {
    if (text && !SOURCE_FOOTER_RE.test(text)) add({ type: 'paragraph', text });
  };

  return { start, add, addText, result: () => sections.filter(s => s.blocks.length > 0) };
}

type Builder = ReturnType<typeof createBuilder>;

function toListItem(li: Element): ListItem {
  const text = clean(li.textContent);
  const bold = li.querySelector('strong, b');
  const lead = clean(bold?.textContent);
  if (lead && lead.length < 90 && text.startsWith(lead)) {
    const rest = text.slice(lead.length).replace(/^\s*[:–—-]\s*/, '');
    if (rest) return { lead: lead.replace(/\s*:$/, ''), text: rest };
  }
  return { text };
}

function isBoldOnly(el: Element, text: string): boolean {
  const bold = el.querySelector('strong, b');
  return !!bold && text.length < 80 && clean(bold.textContent) === text;
}

function walk(node: Node, out: Builder): void {
  if (node.nodeType === Node.TEXT_NODE) {
    out.addText(clean(node.textContent));
    return;
  }
  if (!(node instanceof Element)) return;

  const tag = node.tagName.toLowerCase();
  const text = clean(node.textContent);

  if (/^h[1-6]$/.test(tag)) {
    if (text) out.start(text);
  } else if (tag === 'ul' || tag === 'ol') {
    const items = Array.from(node.querySelectorAll(':scope > li')).map(toListItem).filter(i => i.text);
    if (items.length) out.add({ type: 'list', items });
  } else if (node.classList.contains('pay-input')) {
    const range = clean(node.querySelector('.pay-range')?.textContent).replace(/\s*[—–-]\s*/, ' – ');
    const label = clean(node.querySelector('.title')?.textContent).replace(/\s*:$/, '');
    if (range) out.add({ type: 'pay', label: label || 'Salary range', range });
  } else if (tag === 'p') {
    if (isBoldOnly(node, text)) out.add({ type: 'subheading', text });
    else out.addText(text);
  } else if (tag === 'div' || tag === 'section' || tag === 'article') {
    node.childNodes.forEach(child => walk(child, out));
  } else if (tag !== 'script' && tag !== 'style') {
    out.addText(text);
  }
}

function parseHtml(html: string): Section[] {
  // DOMParser documents are inert: nothing runs or loads, and we only read text from them.
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
  const out = createBuilder();
  doc.body.childNodes.forEach(node => walk(node, out));
  return out.result();
}

function parsePlainText(text: string): Section[] {
  const out = createBuilder();

  for (const chunk of text.split(/\n\s*\n/)) {
    let items: ListItem[] = [];
    let lines: string[] = [];
    const flush = () => {
      if (items.length) out.add({ type: 'list', items });
      if (lines.length) out.addText(lines.join('\n'));
      items = [];
      lines = [];
    };

    for (const line of chunk.split('\n').map(clean).filter(Boolean)) {
      if (BULLET_RE.test(line)) {
        if (lines.length) flush();
        items.push({ text: line.replace(BULLET_RE, '') });
      } else if (line.length < 60 && line.endsWith(':')) {
        flush();
        out.start(line.slice(0, -1));
      } else {
        if (items.length) flush();
        lines.push(line);
      }
    }
    flush();
  }

  return out.result();
}

export function parseJobDescription(description: string): Section[] {
  return HTML_RE.test(description) ? parseHtml(description) : parsePlainText(description);
}
