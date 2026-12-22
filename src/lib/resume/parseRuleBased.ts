import type { ParsedResumeData } from './types';
import { findSection, extractLocation } from './sectionFinder';
import { parseExperienceSection } from './parseExperience';
import { parseEducationSection } from './parseEducation';
import { parseSkillsSection, parseSummarySection, extractKnownSkillsFromText } from './parseSkills';

const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
const PHONE_RE = /(\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})/g;
const LINKEDIN_RE = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9-]+\/?/gi;
const PORTFOLIO_RE = /(?:https?:\/\/)?(?:www\.)?[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9]\.[a-zA-Z]{2,}(?:\/[^\s]*)?/gi;
const SKIP_DOMAINS = ['linkedin.com', 'github.com', 'gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com'];

const TITLE_KEYWORDS = [
  'Engineer', 'Developer', 'Designer', 'Manager', 'Analyst',
  'Specialist', 'Consultant', 'Director', 'Lead', 'Senior',
  'Architect', 'Programmer', 'Coordinator', 'Executive',
];

function extractEmail(text: string): string | undefined {
  return text.match(EMAIL_RE)?.[0];
}

function extractPhone(text: string): string | undefined {
  return text.match(PHONE_RE)?.[0]?.replace(/\s+/g, ' ').trim();
}

function extractLinkedIn(text: string): string | undefined {
  const url = text.match(LINKEDIN_RE)?.[0];
  if (!url) return undefined;
  return url.startsWith('http') ? url : `https://${url}`;
}

function extractPortfolio(text: string): string | undefined {
  const matches = text.match(PORTFOLIO_RE) ?? [];
  const url = matches.find(u => {
    const lower = u.toLowerCase();
    return !SKIP_DOMAINS.some(d => lower.includes(d)) && !/\b[A-Za-z0-9._%+-]+@/.test(u);
  });
  if (!url) return undefined;
  return url.startsWith('http') ? url : `https://${url}`;
}

function extractName(lines: string[], emailRe: RegExp, phoneRe: RegExp, linkedinRe: RegExp): Pick<ParsedResumeData, 'firstName' | 'lastName' | 'fullName'> {
  for (const line of lines.slice(0, 3)) {
    if (emailRe.test(line) || phoneRe.test(line) || linkedinRe.test(line) || line.includes('://')) continue;
    if (line.length < 3 || line.length > 100) continue;
    const parts = line.split(/\s+/);
    if (parts.length >= 2) return { firstName: parts[0], lastName: parts.slice(1).join(' '), fullName: line };
    if (parts.length === 1 && parts[0].length > 1) return { fullName: line, firstName: line };
  }
  return {};
}

function extractTitle(lines: string[]): string | undefined {
  for (let i = 3; i < Math.min(15, lines.length); i++) {
    const line = lines[i];
    if (line.length < 5 || line.length > 100) continue;
    if (TITLE_KEYWORDS.some(kw => new RegExp(`\\b${kw}\\b`, 'i').test(line))) return line;
  }
  return undefined;
}

function parseSection<T>(
  text: string,
  keywords: string[],
  parser: (sectionText: string) => T[],
): T[] {
  const section = findSection(text, keywords);
  if (!section) return [];
  return parser(text.substring(section.start, section.end));
}

export function parseResumeText(text: string): ParsedResumeData {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

  const data: ParsedResumeData = {
    ...extractName(lines, EMAIL_RE, PHONE_RE, LINKEDIN_RE),
    email: extractEmail(text),
    phone: extractPhone(text),
    linkedin_url: extractLinkedIn(text),
    portfolio_url: extractPortfolio(text),
  };

  const headerText = lines.slice(0, 5).join(' ');
  const location = extractLocation(headerText);
  if (location) data.location = location;

  data.title = extractTitle(lines);

  // Experience
  const experience = parseSection(text, [
    'experience', 'work experience', 'employment', 'work history',
    'professional experience', 'employment history', 'career history',
  ], parseExperienceSection);
  if (experience.length > 0) {
    data.experience = experience;
    if (!data.title) data.title = experience[0]?.title;
  }

  // Education
  const education = parseSection(text, [
    'education', 'academic', 'academic background', 'qualifications',
    'degree', 'university', 'college',
  ], parseEducationSection);
  if (education.length > 0) data.education = education;

  // Skills
  const skillsSection = findSection(text, [
    'skills', 'technical skills', 'core competencies', 'competencies',
    'key skills', 'technologies', 'tools', 'expertise',
  ]);
  if (skillsSection) {
    const skills = parseSkillsSection(text.substring(skillsSection.start, skillsSection.end));
    if (skills.length > 0) data.skills = skills;
  } else {
    const known = extractKnownSkillsFromText(text);
    if (known.length > 0) data.skills = known;
  }

  // Summary / bio
  const summarySection = findSection(text, [
    'summary', 'objective', 'about', 'profile', 'professional summary',
    'executive summary', 'career objective',
  ]);
  if (summarySection) {
    const bio = parseSummarySection(text.substring(summarySection.start, summarySection.end));
    if (bio) data.bio = bio;
  }

  return data;
}
