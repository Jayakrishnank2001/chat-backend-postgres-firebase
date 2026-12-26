import express, { type Application, type Request, type Response } from "express";
import cors from "cors";

import notFoundHandler from "./middleware/not-found.middleware.js";
import errorHandler from "./middleware/error.middleware.js";
import chatRoutes from "./modules/chat/chat.routes.js";
import userRoutes from "./modules/user/user.routes.js";

const app: Application = express();

// Global middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get(["/", "/api", "/api/health"], (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Chat Backend API is running",
    timestamp: new Date().toISOString(),
  });
});

// routes
app.use("/api/chat", chatRoutes);
app.use("/api/user", userRoutes);

// 404 handler
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

export default app;