import { config } from "./config";
import { connectDatabase, disconnectDatabase } from "./config/database";
import { createApp } from "./app";
import { logger } from "./utils/logger";

async function main() {
  await connectDatabase();
  logger.info("Database connected");

  const app = createApp();

  const server = app.listen(config.PORT, () => {
    logger.info(`Zorvyn API running on port ${config.PORT} (${config.NODE_ENV})`);
    logger.info(`API docs: http://localhost:${config.PORT}/api/docs`);
  });

  const shutdown = async (signal: string) => {
    logger.info(`${signal} received, shutting down gracefully`);
    server.close(async () => {
      await disconnectDatabase();
      logger.info("Server closed");
      process.exit(0);
    });
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

main().catch((err) => {
  logger.error("Failed to start server", err);
  process.exit(1);
});
