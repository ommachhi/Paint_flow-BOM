import fs from 'fs';
import path from 'path';

const logDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

const logFile = path.join(logDir, 'scanner.log');

export const scannerLog = (level: 'INFO' | 'ERROR' | 'WARN', message: string, meta: any = {}) => {
  const timestamp = new Date().toISOString();
  let metaStr = '';
  try {
    metaStr = Object.keys(meta).length ? JSON.stringify(meta) : '';
  } catch (e) {
    metaStr = '[Unserializable Meta]';
  }
  const logLine = `[${timestamp}] [${level}] ${message} ${metaStr}\n`;
  
  // Also log to console
  if (level === 'ERROR') {
    console.error(`[ScannerLog ERROR] ${message}`, meta);
  } else {
    console.log(`[ScannerLog ${level}] ${message}`);
  }

  try {
    fs.appendFileSync(logFile, logLine);
  } catch (err) {
    console.error('Failed to write to scanner.log', err);
  }
};
