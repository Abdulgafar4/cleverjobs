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
