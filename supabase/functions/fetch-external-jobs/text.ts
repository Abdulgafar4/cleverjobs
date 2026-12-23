const ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  mdash: '—', ndash: '–', bull: '•', hellip: '…',
}

// The source often double-escapes (&amp;quot;), so unwrap &amp; before decoding the rest.
function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&#(\d+);/g, (m, code) => Number(code) <= 0x10ffff ? String.fromCodePoint(Number(code)) : m)
    .replace(/&([a-z]+);/gi, (m, name) => ENTITIES[name] ?? m)
}

export function htmlToText(html: string): string {
  const stripped = html
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|ul|ol)>/gi, '\n\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, '')
  return decodeEntities(stripped)
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function formatSalary(min?: number | null, max?: number | null): string | null {
  if (min && max) return `$${min}-${max}`
  if (min) return `From $${min}`
  if (max) return `Up to $${max}`
  return null
}
