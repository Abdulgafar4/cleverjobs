const COMMON_SECTIONS = [
  'experience', 'education', 'skills', 'summary', 'objective',
  'employment', 'work', 'projects', 'certifications', 'awards',
  'publications', 'references', 'contact', 'profile', 'about',
];

function looksLikeHeader(line: string): boolean {
  return (
    line.length > 0 &&
    line.length < 80 &&
    (line === line.toUpperCase() || /^[A-Z]/.test(line))
  );
}

export function findSection(
  text: string,
  keywords: string[],
): { start: number; end: number; title: string } | null {
  const lines = text.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    const lower = trimmed.toLowerCase();

    if (!looksLikeHeader(trimmed)) continue;

    const matched = keywords.find(kw => lower.includes(kw.toLowerCase()));
    if (!matched) continue;

    const sectionStart = text.indexOf(lines[i]);
    if (sectionStart === -1) continue;

    // Find where this section ends (next section header)
    let end = text.length;
    for (let j = i + 1; j < lines.length; j++) {
      const next = lines[j].trim();
      if (!next || !looksLikeHeader(next)) continue;

      const nextLower = next.toLowerCase();
      const isDifferentSection =
        COMMON_SECTIONS.some(s => nextLower.includes(s)) &&
        !nextLower.includes(matched.toLowerCase());

      if (isDifferentSection || (next.length < 50 && /^[A-Z]/.test(next))) {
        const nextStart = text.indexOf(lines[j], sectionStart + lines[i].length);
        if (nextStart > sectionStart) {
          end = nextStart;
          break;
        }
      }
    }

    return { start: sectionStart, end, title: trimmed };
  }

  return null;
}

export function extractDateRange(text: string): string | null {
  const patterns = [
    /\d{4}\s*[-–—]\s*(\d{4}|Present|Current|Now)/gi,
    /(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}\s*[-–—]\s*((Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|Present|Current|Now)/gi,
    /\d{1,2}\/\d{4}\s*[-–—]\s*(\d{1,2}\/\d{4}|Present|Current|Now)/gi,
    /\d{1,2}-\d{4}\s*[-–—]\s*(\d{1,2}-\d{4}|Present|Current|Now)/gi,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[0]) return match[0].trim();
  }

  return null;
}

export function extractLocation(text: string): string | null {
  const cityState = /([A-Z][a-zA-Z\s]+),\s*([A-Z]{2})\b/g.exec(text);
  if (cityState) return `${cityState[1].trim()}, ${cityState[2]}`;

  const cityCountry = /([A-Z][a-zA-Z\s]+),\s*([A-Z][a-zA-Z\s]+)\b/g.exec(text);
  if (cityCountry) return `${cityCountry[1].trim()}, ${cityCountry[2].trim()}`;

  return null;
}
