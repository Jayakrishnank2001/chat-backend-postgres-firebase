import app from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./config/database.js";

const startServer = async (): Promise<void> => {
  try {
    await prisma.$connect();

    console.log("Connected to Neon PostgreSQL");

    const server = app.listen(env.PORT, () => {
      console.log(
        `Server running in ${env.NODE_ENV} mode on port ${env.PORT}`
      );
    });

    server.on("error", (error: NodeJS.ErrnoException) => {
      console.error("Server error:", error);
      process.exit(1);
    });
  } catch (error) {
    console.error("Failed to connect to database:", error);
    await prisma.$disconnect();
    process.exit(1);
  }
};

void startServer();