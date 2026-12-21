import { coerceImportedResume } from '../resume/importResume';
import { extractTextFromFile } from '../resume/fileText';
import type { Resume } from '../resume/types';
import type { TemplateId } from '../resume/types';
import { chatCompletion, extractJson, isAiConfigured, type AiSettings } from './aiClient';
import { buildImportMessages } from './prompts';

/**
 * Converts an uploaded resume file into a Resume.
 * JSON backups are restored directly; other formats are parsed by the user's configured AI model.
 */
export async function importResumeFromFile(file: File, template: TemplateId, settings: AiSettings): Promise<{ resume: Resume; method: 'backup' | 'ai'; sourceName: string }> {
  const name = file.name.toLowerCase();
  const isJson = name.endsWith('.json') || (file.type || '').toLowerCase().includes('json');

  if (isJson) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      throw new Error('That JSON file could not be read. Make sure it is a resume backup downloaded from this app.');
    }
    const resume = coerceImportedResume(parsed, template);
    if (!resume) throw new Error('That JSON file does not contain recognizable resume data.');
    return { resume, method: 'backup', sourceName: file.name };
  }

  const rawText = await extractTextFromFile(file);
  if (rawText.trim().length < 25) {
    throw new Error('Could not find readable text in that file. If it is a scanned PDF, copy the text or upload a .docx/.txt version.');
  }
  if (!isAiConfigured(settings)) {
    throw new Error('PDF, Word, and text import uses AI to read your file. Open AI settings to add your own API key, or upload a .json backup downloaded from this app.');
  }

  const reply = await chatCompletion({
    settings,
    messages: buildImportMessages(rawText),
    temperature: 0.1,
    maxTokens: 3200,
  });
  const parsed = extractJson(reply);
  const resume = coerceImportedResume(parsed, template);
  if (!resume) throw new Error('The AI could not find resume details in that file. Try a clearer copy or fill in your details manually.');
  return { resume, method: 'ai', sourceName: file.name };
}
