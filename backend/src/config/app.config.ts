import { getEnv } from "../utils/get-env";

const appConfig = () => ({
  NODE_ENV: getEnv("NODE_ENV", "development"),
  APP_ORIGIN: getEnv("APP_ORIGIN", "localhost"),
  PORT: getEnv("PORT", "5000"),
  BASE_PATH: getEnv("BASE_PATH", "/api/v1"),
  MONGO_URL: getEnv("MONGO_URL"),
  RESEND_API_KEY: getEnv("RESEND_API_KEY"),
  MAILER_SENDER:getEnv("MAILER_SENDER"),
  JWT: {
    SECRET: getEnv("JWT_SECRET", "dksdsdsd"),
    EXPIRES_IN: getEnv("JWT_EXPIRES_IN", "15m"),
    REFRESH_SECRET: getEnv("JWT_REFRESH_SECRET", "KSKDSDSD"),
    REFRESH_EXPIRES_IN: getEnv("JWT_REFRESH_EXPIRES_IN", "1h"),
  },
});

export const config = appConfig();
