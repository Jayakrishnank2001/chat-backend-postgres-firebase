import { type Request, type Response } from "express";
import { z } from "zod";
import { chatService } from "./chat.service.js";

const createChatSchema = z
  .object({
    userAId: z.uuid(),
    userBId: z.uuid(),
  })
  .refine((data) => data.userAId !== data.userBId, {
    message: "userAId and userBId must be different",
    path: ["userBId"],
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

    const { userAId, userBId } = parseResult.data;

    const { chat, isNew } = await chatService.createOrGetOneToOneChat({
      userIds: [userAId, userBId],
    });

    res.status(isNew ? 201 : 200).json({
      success: true,
      message: isNew ? "Chat created successfully" : "Chat already exists",
      data: chat,
    });
  }
}

export const chatController = new ChatController();