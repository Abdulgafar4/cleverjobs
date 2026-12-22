import type { ParsedResumeData } from './types';
import { extractDateRange, extractLocation } from './sectionFinder';

type ExperienceEntry = NonNullable<ParsedResumeData['experience']>[number];

const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/;
const PHONE_RE = /(\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})/;
const COMPANY_WORDS = ['Inc.', 'LLC', 'Corp', 'Ltd', 'Company', 'Technologies'];
const ACTION_WORDS = /^(Developed|Created|Implemented|Managed|Led|Designed|Built|Improved)/i;
const BULLET_RE = /^[•\-\*•]\s+/;
const NUMBERED_RE = /^\d+\.\s+/;
const SECTION_HEADER_WORDS = ['experience', 'employment', 'work history', 'professional'];

function isTitleLike(line: string): boolean {
  return (
    line.length > 3 &&
    line.length < 100 &&
    /^[A-Z]/.test(line.trim()) &&
    !EMAIL_RE.test(line) &&
    !PHONE_RE.test(line) &&
    !line.includes('://')
  );
}

function extractBullets(lines: string[]): string[] {
  return lines
    .filter(l => BULLET_RE.test(l.trim()) || NUMBERED_RE.test(l.trim()))
    .map(l => l.replace(/^[•\-\*•]\s*|\d+\.\s*/, '').trim());
}

function finalizeEntry(entry: ExperienceEntry, descLines: string[]): ExperienceEntry {
  if (descLines.length === 0) return entry;
  const bullets = extractBullets(descLines);
  return {
    ...entry,
    description: descLines.join('\n'),
    ...(bullets.length > 0 ? { achievements: bullets } : {}),
  };
}

export function parseExperienceSection(sectionText: string): NonNullable<ParsedResumeData['experience']> {
  const lines = sectionText.split('\n').map(l => l.trim()).filter(Boolean);
  const experience: NonNullable<ParsedResumeData['experience']> = [];

  let current: ExperienceEntry | null = null;
  let descLines: string[] = [];

  // Skip section header line(s)
  let start = 0;
  while (start < lines.length && SECTION_HEADER_WORDS.some(w => lines[start].toLowerCase().includes(w))) {
    start++;
  }

  for (let i = start; i < lines.length; i++) {
    const line = lines[i];
    const dateRange = extractDateRange(line);
    const location = extractLocation(line);
    const hasCompanyWord = COMPANY_WORDS.some(w => line.includes(w));
    const titleLike = isTitleLike(line);

    // Date line → start or update current entry
    if (dateRange && !current) {
      current = { period: dateRange, ...(location ? { location } : {}) };
      // Check previous line for title
      if (i > start && lines[i - 1].length > 3 && !extractDateRange(lines[i - 1])) {
        current.title = lines[i - 1];
      }
      descLines = [];
      continue;
    }

    // No current entry yet — start one from a title-like line
    if (!current && titleLike && !dateRange) {
      current = { title: line };
      descLines = [];
      continue;
    }

    if (current) {
      // Company line
      if (!current.company && (hasCompanyWord || (line.length < 80 && !dateRange && !location && !titleLike))) {
        current.company = line;
        continue;
      }

      // Date range
      if (dateRange && !current.period) {
        current.period = dateRange;
        if (location && !current.location) current.location = location;
        continue;
      }

      // Location
      if (location && !current.location) {
        current.location = location;
        continue;
      }

      // New title-like line = new entry
      if (titleLike && current.title && current.title !== line) {
        experience.push(finalizeEntry(current, descLines));
        current = { title: line };
        descLines = [];
        continue;
      }

      // Description / bullet
      const isDesc =
        line.length > 15 ||
        BULLET_RE.test(line.trim()) ||
        NUMBERED_RE.test(line.trim()) ||
        ACTION_WORDS.test(line);

      if (isDesc && !dateRange && !location) {
        descLines.push(line);
      }
    }
  }

  if (current && (current.title || current.company)) {
    experience.push(finalizeEntry(current, descLines));
  }

  return experience;
}
