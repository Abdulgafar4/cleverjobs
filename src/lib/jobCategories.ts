// Matched against job titles only: descriptions mention too many unrelated words.
// Includes common German title words because many imported listings are German.
// Stems (e.g. "develop") also match German compounds such as "Softwareentwickler".
const CATEGORY_PATTERNS = {
  technology: /develop|software|entwickl|programm|devops|frontend|front-end|backend|back-end|full[- ]?stack|\bdata\b|cloud|\bIT\b|informatik|\bios\b|android|security/i,
  design: /design|\bux\b|\bui\b|creative|grafik|illustrat/i,
  marketing: /marketing|\bseo\b|social media|content|brand|growth|campaign|kommunikation/i,
  finance: /financ|finanz|account(ant|ing)|buchhalt|controll(er|ing)|\btax\b|steuer|audit|banking|treasur/i,
  education: /teach|educat|lehrer|dozent|tutor|instructor|professor|pädagog|erzieher|trainer/i,
  healthcare: /health|medical|medizin|nurse|pflege|arzt|ärzt|doctor|physician|therap|clinical|klinik/i,
  business: /business|manage|consult|berat|strateg|operations|sales|vertrieb|executive/i,
  engineering: /engineer|ingenieur|mechani|electri|elektro|civil|structural|konstrukt|techniker/i,
} satisfies Record<string, RegExp>;

export type JobCategory = keyof typeof CATEGORY_PATTERNS;

export function toJobCategory(value: string | null): JobCategory | null {
  return value && Object.prototype.hasOwnProperty.call(CATEGORY_PATTERNS, value) ? (value as JobCategory) : null;
}

export function filterByCategory<T extends { title: string }>(jobs: T[], category: JobCategory | null): T[] {
  return category ? jobs.filter(job => CATEGORY_PATTERNS[category].test(job.title)) : jobs;
}
