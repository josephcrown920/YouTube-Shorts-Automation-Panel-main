import fs from 'fs';
import path from 'path';

const CSV_FILE = path.join(process.cwd(), 'AI_Processed', 'Metadata_CSV', 'shorts_data.csv');

export interface ShortMetadata {
  filename: string;
  youtube_id: string;
  title: string;
  views: number;
  likes: number;
  comments: number;
  upload_time: string;
}

function parseCSV(content: string): Record<string, string>[] {
  const lines = content.split('\n').filter(l => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  return lines.slice(1).map(line => {
    const values: string[] = [];
    let current = '';
    let inQuotes = false;
    for (const ch of line) {
      if (ch === '"') { inQuotes = !inQuotes; }
      else if (ch === ',' && !inQuotes) { values.push(current); current = ''; }
      else { current += ch; }
    }
    values.push(current);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = (values[i] ?? '').trim(); });
    return row;
  });
}

export function getShortsData(): ShortMetadata[] {
  try {
    if (!fs.existsSync(CSV_FILE)) return [];
    const content = fs.readFileSync(CSV_FILE, 'utf-8');
    const rows = parseCSV(content);
    return rows.map(r => ({
      filename:    r.filename    || '',
      youtube_id:  r.youtube_id  || '',
      title:       r.title       || '',
      views:       parseInt(r.views)    || 0,
      likes:       parseInt(r.likes)    || 0,
      comments:    parseInt(r.comments) || 0,
      upload_time: r.upload_time || '',
    }));
  } catch (err) {
    console.error('Error reading shorts CSV:', err);
    return [];
  }
}
