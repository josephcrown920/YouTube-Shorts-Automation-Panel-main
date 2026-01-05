import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';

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

export function getShortsData(): ShortMetadata[] {
  try {
    if (!fs.existsSync(CSV_FILE)) return [];
    const content = fs.readFileSync(CSV_FILE, 'utf-8');
    return parse(content, {
      columns: true,
      skip_empty_lines: true,
      cast: (value, context) => {
        if (['views', 'likes', 'comments'].includes(context.column as string)) {
          return parseInt(value) || 0;
        }
        return value;
      }
    });
  } catch (err) {
    console.error('Error reading shorts CSV:', err);
    return [];
  }
}
