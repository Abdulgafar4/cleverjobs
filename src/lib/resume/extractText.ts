import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
}

const Y_THRESHOLD = 3;  // px — items within this range share a line
const X_THRESHOLD = 5;  // px — gap wider than this gets a space inserted

function buildPageText(textContent: Awaited<ReturnType<Awaited<ReturnType<typeof pdfjsLib.getDocument>['promise']['getPage']>['getTextContent']>>): string {
  const items = textContent.items
    .map((item: any) => {
      const t = item.transform || [1, 0, 0, 1, 0, 0];
      return { str: item.str || '', y: t[5] || 0, x: t[4] || 0, fontSize: item.height || t[0] || 0 };
    })
    .filter(i => i.str.trim().length > 0);

  // Group items by Y position
  const lineMap = new Map<number, typeof items>();
  for (const item of items) {
    const existing = [...lineMap.keys()].find(y => Math.abs(item.y - y) < Y_THRESHOLD);
    const key = existing ?? item.y;
    if (!lineMap.has(key)) lineMap.set(key, []);
    lineMap.get(key)!.push(item);
  }

  // Sort top-to-bottom (PDF Y origin is bottom-left, so descending)
  const sortedYs = [...lineMap.keys()].sort((a, b) => b - a);

  return sortedYs.map(y => {
    const lineItems = lineMap.get(y)!.sort((a, b) => a.x - b.x);
    let line = '';
    let lastX = -1;
    for (const item of lineItems) {
      const text = item.str.trim();
      if (!text) continue;
      if (lastX >= 0 && item.x - lastX > X_THRESHOLD) line += ' ';
      line += text;
      lastX = item.x + item.fontSize * text.length * 0.6;
    }
    return line.trim();
  }).filter(Boolean).join('\n');
}

export async function extractTextFromPDF(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pages: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    pages.push(buildPageText(textContent));
  }

  return pages.join('\n\n');
}

export async function extractTextFromDOCX(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value;
}

export function normalizeText(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]+/g, ' ')
    .trim();
}
