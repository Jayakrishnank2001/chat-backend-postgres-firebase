import type { Request, Response, NextFunction } from "express";
import { sendMessageService, getMessagesService, markMessageReadService, updateLastSeenService } from "./message.service.js";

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

export const getMessages = async (
  req: Request<{ chatId: string }>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { chatId } = req.params;

    const limitParam = req.query.limit;
    const limit = limitParam === undefined ? 50 : Number(limitParam);

    if (
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      res.status(400).json({
        success: false,
        message: "Limit must be an integer between 1 and 100",
      });
      return;
    }

    const messages = await getMessagesService(chatId, limit);

    res.status(200).json({
      success: true,
      data: {
        messages,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const markMessageRead = async (
  req: Request<
    { chatId: string; messageId: string },
    unknown,
    { userId: string }
  >,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { chatId, messageId } = req.params;
    const { userId } = req.body;

    if (typeof userId !== "string" || !userId.trim()) {
      res.status(400).json({
        success: false,
        message: "userId is required",
      });
      return;
    }

    const result = await markMessageReadService(
      chatId,
      messageId,
      userId
    );

    res.status(200).json({
      success: true,
      message: "Message marked as read successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const updateLastSeen = async (
  req: Request<
    { chatId: string },
    unknown,
    { userId: string; messageId: string }
  >,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { chatId } = req.params;
    const { userId, messageId } = req.body;

    if (typeof userId !== "string" || !userId.trim()) {
      res.status(400).json({
        success: false,
        message: "userId is required",
      });
      return;
    }

    if (typeof messageId !== "string" || !messageId.trim()) {
      res.status(400).json({
        success: false,
        message: "messageId is required",
      });
      return;
    }

    const result = await updateLastSeenService(
      chatId,
      userId,
      messageId
    );

    res.status(200).json({
      success: true,
      message: "Last seen message updated successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};