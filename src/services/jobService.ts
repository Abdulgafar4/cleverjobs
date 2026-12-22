import { supabase } from '@/integrations/supabase/client';
import type { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';

export type JobRow = Tables<'jobs'>;
export type ApplicationRow = Tables<'applications'>;
export type SavedJobRow = Tables<'saved_jobs'>;

export interface Job {
  id: string;
  title: string;
  company: string;
  companyId: string;
  location: string;
  salary: string;
  type: string;
  description: string;
  posted: string;
  featured: boolean;
  requirements: string[];
  logo: string;
  applicationUrl?: string;
  status: 'active' | 'paused' | 'closed';
  applicantsCount: number;
  employerId?: string;
}

export interface JobListing {
  id: string;
  title: string;
  company: string;
  location: string;
  type: string;
  status: 'active' | 'paused' | 'closed';
  posted_date: string;
  applicants: number;
}

export interface JobFilters {
  query?: string;
  location?: string;
  type?: string[];
  remote?: boolean;
  status?: 'active' | 'paused' | 'closed';
}

export interface PostJobData {
  title: string;
  company: string;
  location: string;
  type: string;
  salary?: string;
  description: string;
  requirements: string;
  applicationUrl: string;
}

function rowToJob(row: JobRow): Job {
  return {
    id: row.id,
    title: row.title,
    company: row.company,
    companyId: row.company.toLowerCase().replace(/\s+/g, '-'),
    location: row.location,
    salary: row.salary ?? 'Competitive',
    type: row.type,
    description: row.description ?? '',
    posted: new Date(row.posted_at).toLocaleDateString(),
    featured: row.featured,
    requirements: row.requirements ?? [],
    logo: row.logo_url ?? `https://www.google.com/s2/favicons?domain=${row.company.toLowerCase().replace(/\s+/g, '')}.com&sz=256`,
    applicationUrl: row.application_url ?? undefined,
    status: row.status,
    applicantsCount: row.applicants_count,
    employerId: row.employer_id ?? undefined,
  };
}

function rowToListing(row: JobRow): JobListing {
  return {
    id: row.id,
    title: row.title,
    company: row.company,
    location: row.location,
    type: row.type,
    status: row.status,
    posted_date: row.posted_at,
    applicants: row.applicants_count,
  };
}

export const jobService = {
  async getJobs(filters?: JobFilters): Promise<Job[]> {
    let query = supabase
      .from('jobs')
      .select('*')
      .eq('status', 'active')
      .order('posted_at', { ascending: false });

    if (filters?.query) {
      query = query.or(`title.ilike.%${filters.query}%,company.ilike.%${filters.query}%,description.ilike.%${filters.query}%`);
    }
    if (filters?.location) {
      query = query.ilike('location', `%${filters.location}%`);
    }
    if (filters?.type && filters.type.length > 0) {
      query = query.in('type', filters.type);
    }
    if (filters?.remote) {
      query = query.ilike('location', '%remote%');
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []).map(rowToJob);
  },

  async getJobById(id: string): Promise<Job | null> {
    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(error.message);
    }
    return rowToJob(data);
  },

  async getFeaturedJobs(): Promise<Job[]> {
    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('featured', true)
      .eq('status', 'active')
      .order('posted_at', { ascending: false })
      .limit(6);

    if (error) throw new Error(error.message);
    return (data ?? []).map(rowToJob);
  },

  async getRecentJobs(): Promise<Job[]> {
    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('status', 'active')
      .order('posted_at', { ascending: false })
      .limit(5);

    if (error) throw new Error(error.message);
    return (data ?? []).map(rowToJob);
  },

  // ── Employer methods ────────────────────────────────────────

  async getEmployerJobs(): Promise<JobListing[]> {
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('employer_id', session.session.user.id)
      .order('posted_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data ?? []).map(rowToListing);
  },

  async getEmployerJobById(id: string): Promise<Job | null> {
    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(error.message);
    }
    return rowToJob(data);
  },

  async postJob(jobData: PostJobData): Promise<Job> {
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) throw new Error('Not authenticated');

    const insert: TablesInsert<'jobs'> = {
      employer_id: session.session.user.id,
      title: jobData.title,
      company: jobData.company,
      location: jobData.location,
      type: jobData.type,
      salary: jobData.salary ?? null,
      description: jobData.description,
      requirements: jobData.requirements
        .split('\n')
        .map(r => r.trim())
        .filter(Boolean),
      application_url: jobData.applicationUrl,
      status: 'active',
    };

    const { data, error } = await supabase
      .from('jobs')
      .insert(insert)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return rowToJob(data);
  },

  async updateJob(id: string, jobData: Partial<PostJobData> & { status?: 'active' | 'paused' | 'closed' }): Promise<void> {
    const update: TablesUpdate<'jobs'> = {
      updated_at: new Date().toISOString(),
    };

    if (jobData.title !== undefined) update.title = jobData.title;
    if (jobData.company !== undefined) update.company = jobData.company;
    if (jobData.location !== undefined) update.location = jobData.location;
    if (jobData.type !== undefined) update.type = jobData.type;
    if (jobData.salary !== undefined) update.salary = jobData.salary;
    if (jobData.description !== undefined) update.description = jobData.description;
    if (jobData.requirements !== undefined) {
      update.requirements = jobData.requirements
        .split('\n')
        .map(r => r.trim())
        .filter(Boolean);
    }
    if (jobData.applicationUrl !== undefined) update.application_url = jobData.applicationUrl;
    if (jobData.status !== undefined) update.status = jobData.status;

    const { error } = await supabase.from('jobs').update(update).eq('id', id);
    if (error) throw new Error(error.message);
  },

  async deleteJob(id: string): Promise<void> {
    const { error } = await supabase.from('jobs').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  // ── Applications ────────────────────────────────────────────

  async submitApplication(data: {
    jobId: string;
    fullName: string;
    email: string;
    phone?: string;
    coverLetter?: string;
    resumeUrl?: string;
  }): Promise<ApplicationRow> {
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) throw new Error('Not authenticated');

    const insert: TablesInsert<'applications'> = {
      job_id: data.jobId,
      applicant_id: session.session.user.id,
      full_name: data.fullName,
      email: data.email,
      phone: data.phone ?? null,
      cover_letter: data.coverLetter ?? null,
      resume_url: data.resumeUrl ?? null,
    };

    const { data: row, error } = await supabase
      .from('applications')
      .insert(insert)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return row;
  },

  async getMyApplications(): Promise<(ApplicationRow & { job: JobRow })[]> {
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('applications')
      .select('*, job:jobs(*)')
      .eq('applicant_id', session.session.user.id)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data ?? []) as (ApplicationRow & { job: JobRow })[];
  },

  async getApplicationsForJob(jobId: string): Promise<ApplicationRow[]> {
    const { data, error } = await supabase
      .from('applications')
      .select('*')
      .eq('job_id', jobId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data ?? [];
  },

  async hasApplied(jobId: string): Promise<boolean> {
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) return false;

    const { data } = await supabase
      .from('applications')
      .select('id')
      .eq('job_id', jobId)
      .eq('applicant_id', session.session.user.id)
      .maybeSingle();

    return !!data;
  },

  async updateApplicationStatus(
    applicationId: string,
    status: ApplicationRow['status']
  ): Promise<void> {
    const { error } = await supabase
      .from('applications')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', applicationId);

    if (error) throw new Error(error.message);
  },

  // ── Saved jobs ──────────────────────────────────────────────

  async saveJob(jobId: string): Promise<void> {
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) throw new Error('Not authenticated');

    const { error } = await supabase
      .from('saved_jobs')
      .insert({ user_id: session.session.user.id, job_id: jobId });

    if (error && error.code !== '23505') throw new Error(error.message);
  },

  async unsaveJob(jobId: string): Promise<void> {
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) throw new Error('Not authenticated');

    const { error } = await supabase
      .from('saved_jobs')
      .delete()
      .eq('user_id', session.session.user.id)
      .eq('job_id', jobId);

    if (error) throw new Error(error.message);
  },

  async getSavedJobs(): Promise<Job[]> {
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('saved_jobs')
      .select('job:jobs(*)')
      .eq('user_id', session.session.user.id)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data ?? []).map(r => rowToJob(r.job as JobRow));
  },

  async isJobSaved(jobId: string): Promise<boolean> {
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) return false;

    const { data } = await supabase
      .from('saved_jobs')
      .select('id')
      .eq('user_id', session.session.user.id)
      .eq('job_id', jobId)
      .maybeSingle();

    return !!data;
  },

  // ── Employer stats ──────────────────────────────────────────

  async getEmployerStats(): Promise<{
    activeJobs: number;
    totalApplicants: number;
    totalViews: number;
  }> {
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) throw new Error('Not authenticated');

    const { data: jobRows, error } = await supabase
      .from('jobs')
      .select('status, applicants_count')
      .eq('employer_id', session.session.user.id);

    if (error) throw new Error(error.message);

    const activeJobs = (jobRows ?? []).filter(j => j.status === 'active').length;
    const totalApplicants = (jobRows ?? []).reduce((sum, j) => sum + j.applicants_count, 0);

    return { activeJobs, totalApplicants, totalViews: 0 };
  },
};
