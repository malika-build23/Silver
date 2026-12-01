import { GoogleGenAI, Type } from '@google/genai';
import { AppError } from '../utils/errors.js';
import { resolveDeadline } from '../utils/dateResolver.js';

const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

const EXTRACTION_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    tasks: {
      type: Type.ARRAY,
      description: 'List of actionable tasks extracted from the meeting notes.',
      items: {
        type: Type.OBJECT,
        properties: {
          task: {
            type: Type.STRING,
            description: 'Concise description of a single actionable task.',
          },
          owner: {
            type: Type.STRING,
            description:
              'Person or team responsible for this specific task. Use "Unassigned" if no owner is mentioned.',
          },
          deadline_text: {
            type: Type.STRING,
            description:
              'Raw deadline expression for this task (e.g. "by Friday", "next Monday", "in three days"), or "Not specified" if none.',
          },
          sentence_id: {
            type: Type.INTEGER,
            description: 'Zero-based ID of the source sentence from the input list.',
          },
          original_sentence: {
            type: Type.STRING,
            description: 'Exact original sentence from which this task was extracted.',
          },
        },
        required: ['task', 'owner', 'deadline_text', 'sentence_id', 'original_sentence'],
      },
    },
  },
  required: ['tasks'],
};

const MISSING_OWNER_VALUES = new Set([
  '',
  'unassigned',
  'none',
  'null',
  'n/a',
  'na',
  'unknown',
  'tbd',
  'someone',
  'anyone',
  'everybody',
  'everyone',
  'the team',
  'team',
]);

/**
 * Normalizes an owner string, defaulting missing/placeholder values to "Unassigned".
 *
 * @param {unknown} owner
 * @returns {string}
 */
function normalizeOwner(owner) {
  if (typeof owner !== 'string') {
    return 'Unassigned';
  }
  const trimmed = owner.trim();
  if (MISSING_OWNER_VALUES.has(trimmed.toLowerCase())) {
    return 'Unassigned';
  }
  return trimmed;
}

/**
 * Builds the prompt sent to Gemini for structured action-item extraction.
 *
 * @param {Array<{ id: number, text: string }>} sentences
 * @param {string | null | undefined} meetingDate
 * @returns {string}
 */
function buildExtractionPrompt(sentences, meetingDate) {
  const formattedSentences = sentences.map((s) => `[${s.id}] ${s.text}`).join('\n');
  const dateContext = meetingDate ? meetingDate : 'Not provided';

  return [
    'You are an assistant that extracts actionable tasks from meeting notes.',
    `Meeting date context: ${dateContext}`,
    '',
    'Instructions:',
    '- Extract only concrete, actionable tasks/to-dos.',
    '- If one sentence contains multiple tasks, multiple owners, or multiple deadlines, emit a separate task entry for each task, all referencing the same sentence_id and original_sentence.',
    '- If multiple tasks share a single deadline in the same sentence, apply that shared deadline_text to each of those tasks.',
    '- Ignore dates that are unrelated to a task deadline (e.g., past meeting dates or historical references).',
    '- Keep "task" concise and clear.',
    '- Set "owner" to the responsible person or team. Never invent an owner; if no specific person is stated (e.g. "Someone", "The team", "Anyone"), set "owner" to "Unassigned".',
    '- Preserve the raw deadline expression in "deadline_text" (e.g. "by Friday", "next Monday", "in three days", "within two weeks", "tomorrow"). Do NOT convert it into a YYYY-MM-DD date.',
    '- Never invent a deadline; if no deadline is mentioned for a task, set "deadline_text" to "Not specified".',
    '- Set "sentence_id" to the integer ID in brackets and "original_sentence" to the exact sentence text.',
    '',
    'Numbered sentences:',
    formattedSentences,
  ].join('\n');
}

/**
 * Extracts structured action items from preprocessed sentences using Gemini
 * and deterministically resolves deadline expressions relative to meetingDate.
 *
 * @param {object} params
 * @param {Array<{ id: number, text: string }>} params.sentences
 * @param {string | null | undefined} [params.meetingDate]
 * @param {object} [params.client] Optional injected GoogleGenAI-compatible client (for testing)
 * @param {string} [params.model] Optional model override
 * @returns {Promise<Array<{
 *   task: string,
 *   owner: string,
 *   deadline_text: string,
 *   deadline: string | null,
 *   deadline_status: 'resolved' | 'not_specified' | 'ambiguous' | 'past',
 *   needs_review: boolean,
 *   review_reason: string | null,
 *   original_sentence: string
 * }>>}
 */
export async function extractActionItems({ sentences, meetingDate, client, model }) {
  if (!Array.isArray(sentences) || sentences.length === 0) {
    return [];
  }

  let aiClient = client;
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new AppError('GEMINI_API_KEY is not configured.', 500);
    }
    aiClient = new GoogleGenAI({ apiKey });
  }

  const sentenceMap = new Map(sentences.map((s) => [s.id, s.text]));
  const prompt = buildExtractionPrompt(sentences, meetingDate);

  let response;
  try {
    response = await aiClient.models.generateContent({
      model: model || process.env.GEMINI_MODEL || DEFAULT_MODEL,
      contents: prompt,
      config: {
        temperature: 0.1,
        responseMimeType: 'application/json',
        responseSchema: EXTRACTION_RESPONSE_SCHEMA,
      },
    });
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError('Failed to extract action items from LLM service.', 502, err?.message);
  }

  const rawText = response?.text;
  if (!rawText || typeof rawText !== 'string') {
    throw new AppError('LLM service returned an empty response.', 502);
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new AppError('LLM service returned invalid JSON.', 502);
  }

  const rawTasks = Array.isArray(parsed?.tasks) ? parsed.tasks : [];

  return rawTasks
    .filter((item) => item && typeof item.task === 'string' && item.task.trim().length > 0)
    .map((item) => {
      const mappedSentence =
        typeof item.sentence_id === 'number' && sentenceMap.has(item.sentence_id)
          ? sentenceMap.get(item.sentence_id)
          : typeof item.original_sentence === 'string'
            ? item.original_sentence.trim()
            : '';

      const resolvedDeadline = resolveDeadline(item.deadline_text, meetingDate);

      return {
        task: item.task.trim(),
        owner: normalizeOwner(item.owner),
        deadline_text: resolvedDeadline.deadline_text,
        deadline: resolvedDeadline.deadline,
        deadline_status: resolvedDeadline.deadline_status,
        needs_review: resolvedDeadline.needs_review,
        review_reason: resolvedDeadline.review_reason,
        original_sentence: mappedSentence,
      };
    });
}
