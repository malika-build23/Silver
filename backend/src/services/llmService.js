import { GoogleGenAI, Type } from '@google/genai';
import { AppError } from '../utils/errors.js';
import { mapExtractedTasks } from '../utils/taskMapper.js';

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
              'Person or team responsible for this task. Use "Unassigned" if no specific owner is mentioned.',
          },
          deadline_text: {
            type: Type.STRING,
            description:
              'Raw deadline expression for this task exactly as mentioned (e.g. "by Friday", "in three days", "next Monday", "soon"), or "" if none.',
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

/**
 * Strips optional markdown code fences before parsing JSON.
 *
 * @param {string} rawText
 * @returns {string}
 */
function stripMarkdownJsonFence(rawText) {
  const trimmed = rawText.trim();
  const fenceMatch = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

/**
 * Builds the prompt sent to Gemini for structured action-item extraction.
 *
 * @param {Array<{ id: number, text: string }>} sentences
 * @param {string | null | undefined} meetingDate
 * @returns {string}
 */
export function buildExtractionPrompt(sentences, meetingDate) {
  const formattedSentences = sentences.map((s) => `[${s.id}] ${s.text}`).join('\n');
  const dateContext =
    typeof meetingDate === 'string' && meetingDate.trim().length > 0
      ? meetingDate.trim()
      : 'Not provided';

  return [
    'You are an assistant that extracts actionable tasks from messy meeting notes.',
    `Meeting date context: ${dateContext}`,
    '',
    'Instructions:',
    '- Extract only concrete, actionable future tasks/to-dos. Ignore pure status updates about already-completed work, greetings, and general discussion.',
    '- If a single sentence contains multiple independent tasks (even with different owners or different deadlines), extract EACH task as a separate entry in "tasks", associating each task with its own owner and its own deadline_text, and referencing the same "sentence_id" and exact "original_sentence".',
    '  Example: "Rahul will complete the frontend by Friday and submit documentation by Monday." ->',
    '  1) task: "Complete frontend", owner: "Rahul", deadline_text: "by Friday"',
    '  2) task: "Submit documentation", owner: "Rahul", deadline_text: "by Monday"',
    '- If multiple tasks share one deadline (e.g. "Rahul will build the UI and Priya will write tests by Friday."), assign that shared deadline_text to each applicable task.',
    '- If a sentence has multiple owners across different tasks, map each task to its respective owner. If multiple people jointly own one task, list them together (e.g. "Rahul and Priya").',
    '- Ignore dates that are NOT task deadlines (such as historical event dates, past release dates, or unrelated schedule mentions).',
    '- Do NOT invent owners or deadlines. If no specific owner is mentioned (e.g. "Someone", "The team", "Anyone"), set "owner" to "Unassigned". Set "deadline_text" to "" if no deadline is mentioned for that task.',
    '- Preserve the exact raw deadline expression in "deadline_text" (e.g. "tomorrow", "by Friday", "next Monday", "in three days", "within two weeks", "soon", "maybe Friday"). Do NOT convert relative or vague deadlines into YYYY-MM-DD dates.',
    '- Set "sentence_id" to the integer ID in brackets and "original_sentence" to the exact sentence text.',
    '',
    'Numbered sentences:',
    formattedSentences,
  ].join('\n');
}

/**
 * Extracts structured action items from preprocessed sentences using Gemini,
 * maps them to source sentences, and deterministically resolves deadlines.
 *
 * @param {object} params
 * @param {Array<{ id: number, text: string }>} params.sentences
 * @param {string | null | undefined} [params.meetingDate]
 * @param {object} [params.client] Optional injected GoogleGenAI-compatible client (for testing)
 * @param {string} [params.model] Optional model override
 */
export async function extractActionItems({ sentences, meetingDate, client, model }) {
  if (!Array.isArray(sentences) || sentences.length === 0) {
    return [];
  }

  let aiClient = client;
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      throw new AppError('GEMINI_API_KEY is not configured.', 500);
    }
    aiClient = new GoogleGenAI({
      apiKey,
      apiVersion: process.env.GEMINI_API_VERSION || 'v1beta',
    });
  }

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
    parsed = JSON.parse(stripMarkdownJsonFence(rawText));
  } catch {
    throw new AppError('LLM service returned invalid JSON.', 502);
  }

  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.tasks)) {
    throw new AppError('LLM service returned an unexpected response structure.', 502);
  }

  return mapExtractedTasks(parsed.tasks, sentences, meetingDate);
}
