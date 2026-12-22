import { extractTextFromPDF, extractTextFromDOCX, normalizeText } from './extractText';
import { parseResumeText } from './parseRuleBased';
import type { ParsedResumeData } from './types';

export type { ParsedResumeData };

function hasUsefulData(data: ParsedResumeData): boolean {
  return !!(data.firstName || data.email || data.experience?.length || data.education?.length || data.skills?.length);
}

async function extractText(file: File): Promise<string> {
  if (file.type === 'application/pdf') {
    return extractTextFromPDF(file);
  }
  if (
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    file.type === 'application/msword'
  ) {
    return extractTextFromDOCX(file);
  }
  throw new Error('Unsupported file type. Please upload a PDF or DOCX file.');
}

async function tryAIParse(text: string): Promise<ParsedResumeData | null> {
  try {
    const { parseResumeWithAI, isAIParsingAvailable } = await import('../aiResumeParser');
    if (!isAIParsingAvailable()) return null;
    const result = await parseResumeWithAI(text);
    return hasUsefulData(result) ? result : null;
  } catch {
    return null;
  }
}

export async function parseResume(file: File): Promise<ParsedResumeData> {
  const raw = await extractText(file);
  const text = normalizeText(raw);

  const aiResult = await tryAIParse(text);
  if (aiResult) return aiResult;

  return parseResumeText(text);
}
