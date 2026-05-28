export type AppConfig = {
  nodeEnv: string;
  port: number;
  name: string;
  allowedOrigins: string[];
  maskedFields: string[];
  idempotencyEnabled: boolean;
  logLevel: string;
  version: string;
};
