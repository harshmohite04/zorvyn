import morgan from "morgan";
import { config } from "../config";

export const requestLogger = morgan(
  config.NODE_ENV === "production" ? "combined" : "dev",
  {
    skip: () => config.NODE_ENV === "test",
  }
);
