function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates an RFC-4180 compliant CSV string from extracted tasks.
 *
 * @param {Array<object>} tasks
 * @returns {string}
 */
export function tasksToCsv(tasks) {
  const headers = [
    'Task',
    'Owner',
    'Deadline',
    'Deadline Expression',
    'Status',
    'Original Sentence',
  ];

  const rows = tasks.map((item) => [
    item.task,
    item.owner || 'Unassigned',
    item.deadline || (item.needs_review ? 'Needs review' : 'Not specified'),
    item.deadline_text || 'Not specified',
    item.deadline_status || 'resolved',
    item.original_sentence || '',
  ]);

  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

/**
 * Triggers a browser file download.
 *
 * @param {string} content
 * @param {string} filename
 * @param {string} mimeType
 */
export function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
