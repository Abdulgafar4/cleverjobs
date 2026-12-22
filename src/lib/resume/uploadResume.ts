import { supabase } from '@/integrations/supabase/client';

export const RESUME_BUCKET = 'resumes';

export async function uploadResumeToProfile(userId: string, file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'pdf';
  const path = `${userId}/resume.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(RESUME_BUCKET)
    .upload(path, file, { upsert: true, contentType: file.type || undefined });
  if (uploadError) throw new Error(uploadError.message);

  const { error: updateError } = await supabase
    .from('profiles')
    .update({ resume_url: path })
    .eq('id', userId);
  if (updateError) throw new Error(updateError.message);

  return path;
}
