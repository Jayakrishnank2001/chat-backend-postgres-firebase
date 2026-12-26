import type { Request, Response, NextFunction } from "express";
import { getUserChatsService } from "./user.service.js";

export const getUserChats = async (
  req: Request<{ userId: string }>,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { userId } = req.params;

    const chats = await getUserChatsService(userId);

    res.status(200).json({
      success: true,
      data: {
        chats,
      },
    });
  } catch (error) {
    next(error);
  }
};