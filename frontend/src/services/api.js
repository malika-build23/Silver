const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

/**
 * Calls the backend POST /api/extract endpoint with meeting notes and optional meeting date.
 *
 * @param {{ notes: string, meetingDate?: string | null }} payload
 * @returns {Promise<{ tasks: Array<object> }>}
 */
export async function extractActionItems({ notes, meetingDate }) {
  const response = await fetch(`${API_BASE}/api/extract`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      notes,
      meetingDate: meetingDate || null,
    }),
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      data?.error || `Extraction failed with status ${response.status}. Please try again.`;
    throw new Error(message);
  }

  return data;
}
