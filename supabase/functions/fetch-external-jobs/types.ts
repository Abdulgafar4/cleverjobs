export interface ExternalJob {
  external_id: string
  source: string
  title: string
  company: string
  location: string
  type: string
  salary: string | null
  description: string
  requirements: string[]
  application_url: string | null
  logo_url: string | null
  posted_at: string
}
