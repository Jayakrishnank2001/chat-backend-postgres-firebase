import type { Request, Response } from "express";
import { messageService } from "./message.service.js";

type ChatParams = { chatId: string };
type MessageParams = { chatId: string; messageId: string };

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const badRequest = (res: Response, message: string): void => {
  res.status(400).json({ success: false, message });
};

export class MessageController {
  async sendMessage(req: Request<ChatParams>, res: Response): Promise<void> {
    const { chatId } = req.params;
    const { senderId, text } = req.body ?? {};

    if (!isNonEmptyString(senderId)) return badRequest(res, "senderId is required");
    if (!isNonEmptyString(text)) return badRequest(res, "Message text is required");

    const message = await messageService.sendMessage({ chatId, senderId, text });

    res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: message,
    });
  }

  async getMessages(req: Request<ChatParams>, res: Response): Promise<void> {
    const { chatId } = req.params;
    const limit = req.query.limit === undefined ? 50 : Number(req.query.limit);

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      return badRequest(res, "Limit must be an integer between 1 and 100");
    }

    const messages = await messageService.getMessages(chatId, limit);

    res.status(200).json({ success: true, data: { messages } });
  }

  async markMessageRead(req: Request<MessageParams>, res: Response): Promise<void> {
    const { chatId, messageId } = req.params;
    const { userId } = req.body ?? {};

    if (!isNonEmptyString(userId)) return badRequest(res, "userId is required");

    const result = await messageService.markMessageRead(chatId, messageId, userId);

    res.status(200).json({
      success: true,
      message: "Message marked as read successfully",
      data: result,
    });
  }

  async updateLastSeen(req: Request<ChatParams>, res: Response): Promise<void> {
    const { chatId } = req.params;
    const { userId, messageId } = req.body ?? {};

    if (!isNonEmptyString(userId)) return badRequest(res, "userId is required");
    if (!isNonEmptyString(messageId)) return badRequest(res, "messageId is required");

    const result = await messageService.updateLastSeen(chatId, userId, messageId);

    res.status(200).json({
      success: true,
      message: "Last seen message updated successfully",
      data: result,
    });
  }

  async editMessage(req: Request<MessageParams>, res: Response): Promise<void> {
    const { chatId, messageId } = req.params;
    const { senderId, text } = req.body ?? {};

    if (!isNonEmptyString(senderId) || !isNonEmptyString(text)) {
      return badRequest(res, "Valid senderId and text are required");
    }

    const result = await messageService.editMessage(chatId, messageId, senderId, text);

    res.status(200).json({
      success: true,
      message: "Message edited successfully",
      data: result,
    });
  }

  async deleteMessage(req: Request<MessageParams>, res: Response): Promise<void> {
    const { chatId, messageId } = req.params;
    const { senderId } = req.body ?? {};

    if (!isNonEmptyString(senderId)) return badRequest(res, "Valid senderId is required");

    const result = await messageService.deleteMessage(chatId, messageId, senderId);

    res.status(200).json({
      success: true,
      message: "Message deleted successfully",
      data: result,
    });
  }
}

export const messageController = new MessageController();