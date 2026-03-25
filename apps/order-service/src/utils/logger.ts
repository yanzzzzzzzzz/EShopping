export interface LogContext {
  eventId?: string;
  correlationId?: string;
  eventType?: string;
  status?: string;
}

function createLog(level: string, service: string, message: string, context?: LogContext) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service,
    message,
    ...context,
  };
  // Remove undefined keys
  return JSON.stringify(Object.fromEntries(Object.entries(entry).filter(([, v]) => v !== undefined)));
}

const SERVICE_NAME = 'order-service';

function makeLogger(baseContext?: LogContext) {
  return {
    info: (message: string, ctx?: LogContext) => {
      console.log(createLog('INFO', SERVICE_NAME, message, { ...baseContext, ...ctx }));
    },
    error: (message: string, ctx?: LogContext) => {
      console.error(createLog('ERROR', SERVICE_NAME, message, { ...baseContext, ...ctx }));
    },
    warn: (message: string, ctx?: LogContext) => {
      console.warn(createLog('WARN', SERVICE_NAME, message, { ...baseContext, ...ctx }));
    },
    withContext: (ctx: LogContext) => makeLogger({ ...baseContext, ...ctx }),
  };
}

export type Logger = ReturnType<typeof makeLogger>;

export const logger = makeLogger();
