import winston from "winston";
import { config } from "../config";

export const logger = winston.createLogger({
  level: config.NODE_ENV === "production" ? "info" : "debug",
  format: winston.format.combine(
    winston.format.timestamp(),
    config.NODE_ENV === "production"
      ? winston.format.json()
      : winston.format.combine(
          winston.format.colorize(),
          winston.format.printf(
            ({ timestamp, level, message, ...meta }) =>
              `${timestamp} [${level}]: ${message}${
                Object.keys(meta).length ? " " + JSON.stringify(meta) : ""
              }`
          )
        )
  ),
  transports: [new winston.transports.Console()],
  silent: config.NODE_ENV === "test",
});
