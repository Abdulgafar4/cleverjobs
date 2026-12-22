// Skills that are scanned from raw text when no dedicated skills section exists
const KNOWN_SKILLS = [
  'JavaScript', 'TypeScript', 'React', 'Vue', 'Angular', 'Node.js',
  'Python', 'Java', 'C++', 'C#', 'PHP', 'Ruby', 'Go', 'Rust',
  'HTML', 'CSS', 'SCSS', 'SASS', 'Tailwind', 'Bootstrap',
  'SQL', 'MongoDB', 'PostgreSQL', 'MySQL', 'Redis',
  'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'Git',
  'Agile', 'Scrum', 'Project Management', 'UI/UX', 'Design',
  'Machine Learning', 'AI', 'Data Science', 'Analytics',
];

export function parseSkillsSection(sectionText: string): string[] {
  const lines = sectionText.split('\n').map(l => l.trim()).filter(Boolean);

  // Drop the header line if it just says "skills"
  const contentLines = lines.filter((l, i) => i > 0 || !l.toLowerCase().includes('skill'));

  // Parse individual skill tokens from comma/semicolon/pipe/bullet-delimited text
  const fromDelimiters = contentLines
    .join(' ')
    .split(/[,;|•\-\*]|\n/)
    .map(s => s.trim())
    .filter(s => s.length > 0 && s.length < 100);

  // Also capture short single-word-per-line skills
  const fromLines = contentLines.filter(l => l.length > 2 && l.length < 50 && !l.includes(':'));

  const all = [...fromLines, ...fromDelimiters];
  return [...new Set(all)]
    .map(s => s.replace(/^[•\-\*]\s*|\s*[•\-\*]$/, '').trim())
    .filter(s => s.length > 0 && s.length < 100);
}

export function parseSummarySection(sectionText: string): string {
  const lines = sectionText.split('\n').map(l => l.trim()).filter(Boolean);

  const contentLines = lines.filter(
    (l, i) => i > 0 || !l.match(/\b(summary|objective|about|profile|professional summary)\b/i),
  );

  return contentLines
    .filter(l => l.length > 20)
    .slice(0, 5)
    .join(' ')
    .trim();
}

export function extractKnownSkillsFromText(text: string): string[] {
  const lower = text.toLowerCase();
  return KNOWN_SKILLS.filter(skill => lower.includes(skill.toLowerCase()));
}
