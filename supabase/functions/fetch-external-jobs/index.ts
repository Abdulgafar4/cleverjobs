import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0"
import { fetchArbeitnow } from './sources/arbeitnow.ts'
import { fetchJSearch } from './sources/jsearch.ts'
import type { ExternalJob } from './types.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
}

const DEFAULT_QUERIES = [
  'software developer', 'product designer', 'marketing manager',
  'data analyst', 'customer support', 'sales representative',
]
const MAX_PAGES = 3
const BATCH_SIZE = 200

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function dedupeByExternalId(jobs: ExternalJob[]): ExternalJob[] {
  return [...new Map(jobs.map((job) => [job.external_id, job])).values()]
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  // This function spends API quota and writes with the service role, so require a shared secret
  // on top of the platform JWT check (the public anon key alone must not be enough).
  const cronSecret = Deno.env.get('CRON_SECRET')
  if (!cronSecret) return json({ error: 'CRON_SECRET is not configured' }, 500)
  if (req.headers.get('x-cron-secret') !== cronSecret) return json({ error: 'Unauthorized' }, 401)

  try {
    const params = new URL(req.url).searchParams
    const rapidApiKey = Deno.env.get('RAPID_API_KEY')

    let jobs: ExternalJob[]
    if (rapidApiKey) {
      const queries = params.get('queries')?.split(',').map((q) => q.trim()).filter(Boolean) ?? DEFAULT_QUERIES
      jobs = await fetchJSearch(rapidApiKey, queries)
    } else {
      const pages = Math.min(Math.max(Number(params.get('pages')) || 1, 1), MAX_PAGES)
      jobs = await fetchArbeitnow(pages)
    }

    jobs = dedupeByExternalId(jobs)
    if (jobs.length === 0) return json({ message: 'No jobs found', count: 0 })

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    )

    for (let i = 0; i < jobs.length; i += BATCH_SIZE) {
      const { error } = await supabase
        .from('jobs')
        .upsert(jobs.slice(i, i + BATCH_SIZE), { onConflict: 'external_id' })
      if (error) throw error
    }

    return json({ message: `Stored ${jobs.length} jobs`, count: jobs.length, source: rapidApiKey ? 'jsearch' : 'arbeitnow' })
  } catch (error) {
    console.error('fetch-external-jobs failed:', error)
    const message = error instanceof Error ? error.message : (error as { message?: string })?.message ?? 'Unknown error'
    return json({ error: message }, 500)
  }
})
