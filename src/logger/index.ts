import { appendFileSync, mkdirSync, existsSync, readFileSync } from 'fs';
import { join } from 'path';

export type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'SUCCESS' | 'DEBUG';

const LOG_DIR = 'data/logs';
const LOG_FILE = join(LOG_DIR, 'production.log');

function ensureLogDir(): void {
  if (!existsSync(LOG_DIR)) {
    mkdirSync(LOG_DIR, { recursive: true });
  }
}

function formatEntry(level: LogLevel, module: string, message: string): string {
  const ts = new Date().toISOString();
  return `[${ts}] [${level.padEnd(7)}] [${module.padEnd(12)}] ${message}\n`;
}

const COLOR: Record<LogLevel, string> = {
  INFO:    '\x1b[36m',
  WARN:    '\x1b[33m',
  ERROR:   '\x1b[31m',
  SUCCESS: '\x1b[32m',
  DEBUG:   '\x1b[90m',
};
const RESET = '\x1b[0m';

export class Logger {
  constructor(private readonly module: string) {}

  private write(level: LogLevel, message: string): void {
    const entry = formatEntry(level, this.module, message);
    process.stdout.write(`${COLOR[level]}${entry.trimEnd()}${RESET}\n`);
    try {
      ensureLogDir();
      appendFileSync(LOG_FILE, entry, 'utf-8');
    } catch {
      // Ne jamais planter à cause du logger
    }
  }

  info(msg: string): void    { this.write('INFO',    msg); }
  warn(msg: string): void    { this.write('WARN',    msg); }
  error(msg: string): void   { this.write('ERROR',   msg); }
  success(msg: string): void { this.write('SUCCESS', msg); }
  debug(msg: string): void   { this.write('DEBUG',   msg); }
}

export function createLogger(module: string): Logger {
  return new Logger(module);
}

export function readLastLogs(n = 50): string[] {
  try {
    const content = readFileSync(LOG_FILE, 'utf-8');
    return content.split('\n').filter(Boolean).slice(-n);
  } catch {
    return [];
  }
}

export function getLogFilePath(): string {
  return LOG_FILE;
}
