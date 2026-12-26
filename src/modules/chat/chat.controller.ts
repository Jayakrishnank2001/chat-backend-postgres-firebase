import { type Request, type Response } from "express";
import { z } from "zod";
import { chatService } from "./chat.service.js";

const createChatSchema = z.object({
  userIds: z.array(z.string().uuid()).length(2, "Exactly two user IDs are required"),
});

export class ChatController {
  async createOrGetChat(req: Request, res: Response): Promise<void> {
    const parseResult = createChatSchema.safeParse(req.body);

    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        message: "Validation error",
        errors: parseResult.error.issues,
      });
      return;
    }

    const { userIds } = parseResult.data;

    try {
      const { chat, isNew } = await chatService.createOrGetOneToOneChat({
        userIds,
      });

      if (isNew) {
        res.status(201).json({
          success: true,
          message: "Chat created successfully",
          data: chat,
        });
      } else {
        res.status(200).json({
          success: true,
          message: "Chat already exists",
          data: chat,
        });
      }
    } catch (error) {
      if (error instanceof Error) {
        res.status(400).json({
          success: false,
          message: error.message,
        });
        return;
      }

      res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  }
}

export const chatController = new ChatController();