import type { Request, Response, NextFunction } from "express";
import { sendMessageService } from "./message.service.js";

interface SendMessageBody {
  senderId: string;
  text: string;
}

export const sendMessage = async (
  req: Request<{ chatId: string }, unknown, SendMessageBody>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { chatId } = req.params;
    const { senderId, text } = req.body;

    if (!senderId || typeof senderId !== "string") {
      res.status(400).json({
        success: false,
        message: "senderId is required",
      });
      return;
    }

    if (typeof text !== "string" || !text.trim()) {
      res.status(400).json({
        success: false,
        message: "Message text is required",
      });
      return;
    }

    const message = await sendMessageService({
      chatId,
      senderId,
      text,
    });

    res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: message,
    });
  } catch (error) {
    next(error);
  }
};