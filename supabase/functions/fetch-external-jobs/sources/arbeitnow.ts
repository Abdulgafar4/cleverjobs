import type { ExternalJob } from '../types.ts'
import { htmlToText } from '../text.ts'

// Arbeitnow's job_types are free-text and mostly German; map the common ones.
function mapType(jobTypes: string[]): string {
  const joined = jobTypes.join(' ').toLowerCase()
  if (/teilzeit|part/.test(joined)) return 'Part-time'
  if (/praktik|intern|werkstudent/.test(joined)) return 'Internship'
  if (/freelanc|contract|(^|[^n])befristet/.test(joined)) return 'Contract'
  return 'Full-time'
}

// deno-lint-ignore no-explicit-any
function toExternalJob(job: any): ExternalJob | null {
  if (!job.slug || !job.title || !job.company_name) return null

  const location = job.remote ? (job.location ? `Remote (${job.location})` : 'Remote') : job.location || 'Not specified'
  return {
    external_id: `arbeitnow:${job.slug}`,
    source: 'arbeitnow',
    title: job.title,
    company: job.company_name,
    location,
    type: mapType(job.job_types ?? []),
    salary: null,
    description: htmlToText(job.description ?? ''),
    requirements: [],
    application_url: job.url ?? null,
    logo_url: null,
    posted_at: job.created_at ? new Date(job.created_at * 1000).toISOString() : new Date().toISOString(),
  }
}

export async function fetchArbeitnow(pages: number): Promise<ExternalJob[]> {
  const jobs: ExternalJob[] = []

  for (let page = 1; page <= pages; page++) {
    const res = await fetch(`https://www.arbeitnow.com/api/job-board-api?page=${page}`)
    if (!res.ok) throw new Error(`Arbeitnow responded ${res.status}: ${await res.text()}`)

    const body = await res.json()
    for (const raw of body.data ?? []) {
      const job = toExternalJob(raw)
      if (job) jobs.push(job)
    }
  }
  return jobs
}
