import type { ExternalJob } from '../types.ts'
import { formatSalary } from '../text.ts'

const EMPLOYMENT_TYPES: Record<string, string> = {
  FULLTIME: 'Full-time',
  PARTTIME: 'Part-time',
  CONTRACTOR: 'Contract',
  INTERN: 'Internship',
}

// deno-lint-ignore no-explicit-any
function toExternalJob(job: any): ExternalJob | null {
  if (!job.job_id || !job.job_title || !job.employer_name) return null

  const place = [job.job_city, job.job_country].filter(Boolean).join(', ')
  return {
    external_id: `jsearch:${job.job_id}`,
    source: 'rapidapi_jsearch',
    title: job.job_title,
    company: job.employer_name,
    location: job.job_is_remote ? 'Remote' : place || 'Not specified',
    type: EMPLOYMENT_TYPES[job.job_employment_type] ?? 'Full-time',
    salary: formatSalary(job.job_min_salary, job.job_max_salary),
    description: job.job_description ?? '',
    requirements: job.job_highlights?.Qualifications ?? [],
    application_url: job.job_apply_link ?? null,
    logo_url: job.employer_logo ?? null,
    posted_at: job.job_posted_at_datetime_utc ?? new Date().toISOString(),
  }
}

export async function fetchJSearch(apiKey: string, queries: string[]): Promise<ExternalJob[]> {
  const jobs: ExternalJob[] = []

  for (const query of queries) {
    const url = `https://jsearch.p.rapidapi.com/search?query=${encodeURIComponent(query)}&page=1&num_pages=1`
    const res = await fetch(url, {
      headers: { 'X-RapidAPI-Key': apiKey, 'X-RapidAPI-Host': 'jsearch.p.rapidapi.com' },
    })
    if (!res.ok) throw new Error(`JSearch responded ${res.status} for "${query}": ${await res.text()}`)

    const body = await res.json()
    for (const raw of body.data ?? []) {
      const job = toExternalJob(raw)
      if (job) jobs.push(job)
    }
  }
  return jobs
}
