export class Logger {
  constructor() {
    this.logs = [];
  }

  log(message) {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] ${message}`;
    console.log(logEntry);
    this.logs.push({ timestamp, message, level: 'info' });
  }

  error(message, error = null) {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] ERROR: ${message}`;
    console.error(logEntry);
    if (error) {
      console.error(error);
    }
    this.logs.push({ timestamp, message, level: 'error', error });
  }

  warn(message) {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] WARN: ${message}`;
    console.warn(logEntry);
    this.logs.push({ timestamp, message, level: 'warn' });
  }

  getLogs() {
    return this.logs;
  }
}