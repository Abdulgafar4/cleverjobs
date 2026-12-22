import type { ParsedResumeData } from './types';
import { extractDateRange, extractLocation } from './sectionFinder';

type EducationEntry = NonNullable<ParsedResumeData['education']>[number];

const DEGREE_RE = /\b(Bachelor|Master|PhD|Doctorate|Associate|Diploma|Certificate|B\.?S\.?|B\.?A\.?|B\.?E\.?|B\.?Eng\.?|M\.?S\.?|M\.?A\.?|M\.?B\.?A\.?|M\.?Eng\.?|Ph\.?D\.?|Doctor of|BS|BA|BE|MS|MA|MBA|PhD|MD|JD)\b/i;
const GPA_RE = /\bGPA[:\s]*(\d+\.?\d*)\b/i;
const HONORS_RE = /\b(Magna Cum Laude|Summa Cum Laude|Cum Laude|Honors|Dean's List|Phi Beta Kappa|With Distinction|With Honors)\b/i;
const SCHOOL_WORDS = ['University', 'College', 'Institute', 'School', 'Academy'];
const SECTION_HEADERS = ['education', 'academic', 'qualifications'];

function hasSchoolWord(line: string): boolean {
  return SCHOOL_WORDS.some(w => line.includes(w));
}

export function parseEducationSection(sectionText: string): NonNullable<ParsedResumeData['education']> {
  const lines = sectionText.split('\n').map(l => l.trim()).filter(Boolean);
  const education: NonNullable<ParsedResumeData['education']> = [];

  let current: EducationEntry | null = null;

  // Skip section header line(s)
  let start = 0;
  while (start < lines.length && SECTION_HEADERS.some(w => lines[start].toLowerCase().includes(w))) {
    start++;
  }

  for (let i = start; i < lines.length; i++) {
    const line = lines[i];
    const degreeMatch = line.match(DEGREE_RE);
    const dateRange = extractDateRange(line);
    const gpaMatch = line.match(GPA_RE);
    const honorsMatch = line.match(HONORS_RE);
    const location = extractLocation(line);

    if (degreeMatch) {
      if (current) education.push(current);
      current = {
        degree: line,
        ...(dateRange ? { period: dateRange } : {}),
        ...(location ? { location } : {}),
        ...(gpaMatch ? { gpa: gpaMatch[1] } : {}),
        ...(honorsMatch ? { honors: honorsMatch[0] } : {}),
      };
      continue;
    }

    if (!current) {
      // School line before a degree line — peek ahead
      if (hasSchoolWord(line) && line.length < 150 && i > start) {
        const prevDegree = lines[i - 1]?.match(DEGREE_RE);
        if (prevDegree) {
          current = { degree: lines[i - 1], school: line };
        }
      }
      continue;
    }

    // Enrich current entry
    if (!current.school && (hasSchoolWord(line) || (line.length < 150 && !dateRange && !gpaMatch && !honorsMatch))) {
      current.school = line;
    } else if (dateRange && !current.period) {
      current.period = dateRange;
    } else if (location && !current.location) {
      current.location = location;
    } else if (gpaMatch && !current.gpa) {
      current.gpa = gpaMatch[1];
    } else if (honorsMatch && !current.honors) {
      current.honors = honorsMatch[0];
    }
  }

  if (current && (current.degree || current.school)) {
    education.push(current);
  }

  return education;
}
