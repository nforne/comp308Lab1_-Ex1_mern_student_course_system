// Lightweight logger used by the app and by morgan
// Exports: logger (info, warn, error, debug) and stream for morgan
import { inspect } from 'util';

const isDev = process.env.NODE_ENV !== 'production';

function timestamp() {
  return new Date().toISOString();
}

function formatMessage(level, args) {
  const msg = args.map((a) => {
    if (typeof a === 'string') return a;
    return inspect(a, { depth: isDev ? 4 : 1, colors: false });
  }).join(' ');
  return `${timestamp()} [${level.toUpperCase()}] ${msg}`;
}

const logger = {
  info: (...args) => {
    console.log(formatMessage('info', args));
  },
  warn: (...args) => {
    console.warn(formatMessage('warn', args));
  },
  error: (...args) => {
    console.error(formatMessage('error', args));
  },
  debug: (...args) => {
    if (isDev) {
      console.debug(formatMessage('debug', args));
    }
  },
  // morgan-compatible stream
  stream: {
    write: (message) => {
      // morgan passes a trailing newline; trim it
      logger.info(message.trim());
    }
  }
};

export default logger;
