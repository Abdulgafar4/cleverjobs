import { supabase } from '@/integrations/supabase/client';

export interface ParsedResumeData {
  firstName?: string;
  lastName?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  location?: string;
  title?: string;
  bio?: string;
  skills?: string[];
  experience?: Array<{
    title?: string;
    company?: string;
    location?: string;
    period?: string;
    description?: string;
    achievements?: string[];
  }>;
  education?: Array<{
    degree?: string;
    school?: string;
    location?: string;
    period?: string;
    gpa?: string;
    honors?: string;
  }>;
  linkedin_url?: string;
  portfolio_url?: string;
}

/**
 * Parse a resume via the secure Supabase Edge Function.
 * The OpenAI API key never touches the browser.
 */
export async function parseResumeWithAI(text: string): Promise<ParsedResumeData> {
  const { data, error } = await supabase.functions.invoke('parse-resume', {
    body: { text },
  });

  if (error) throw new Error(`Resume parsing failed: ${error.message}`);
  if (!data?.data) throw new Error('No data returned from resume parser');

  const raw = data.data;

  const cleaned: ParsedResumeData = {};

  if (typeof raw.firstName === 'string' && raw.firstName) cleaned.firstName = raw.firstName.trim();
  if (typeof raw.lastName === 'string' && raw.lastName) cleaned.lastName = raw.lastName.trim();
  if (cleaned.firstName && cleaned.lastName) cleaned.fullName = `${cleaned.firstName} ${cleaned.lastName}`;
  if (typeof raw.email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.email)) cleaned.email = raw.email.trim();
  if (typeof raw.phone === 'string' && raw.phone) cleaned.phone = raw.phone.trim();
  if (typeof raw.location === 'string' && raw.location) cleaned.location = raw.location.trim();
  if (typeof raw.title === 'string' && raw.title) cleaned.title = raw.title.trim();
  if (typeof raw.bio === 'string' && raw.bio) cleaned.bio = raw.bio.trim();

  if (typeof raw.linkedinUrl === 'string' && raw.linkedinUrl) {
    const url = raw.linkedinUrl.startsWith('http') ? raw.linkedinUrl : `https://${raw.linkedinUrl}`;
    cleaned.linkedin_url = url.trim();
  }
  if (typeof raw.portfolioUrl === 'string' && raw.portfolioUrl) {
    const url = raw.portfolioUrl.startsWith('http') ? raw.portfolioUrl : `https://${raw.portfolioUrl}`;
    cleaned.portfolio_url = url.trim();
  }

  if (Array.isArray(raw.skills)) {
    cleaned.skills = [...new Set(
      raw.skills
        .filter((s: unknown) => typeof s === 'string' && s.trim())
        .map((s: string) => s.trim())
    )];
  }

  return cleaned;
}

export function isAIParsingAvailable(): boolean {
  // Always true — the Edge Function handles key availability
  return true;
}
