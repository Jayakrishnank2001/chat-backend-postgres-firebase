import type { Request, Response } from "express";
import { userService } from "./user.service.js";

type UserParams = { userId: string };

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

export class UserController {
  async getUserChats(req: Request<UserParams>, res: Response): Promise<void> {
    const { userId } = req.params;

    if (!isNonEmptyString(userId)) {
      res.status(400).json({
        success: false,
        message: "userId is required",
      });
      return;
    }

    const chats = await userService.getUserChats(userId);

    res.status(200).json({
      success: true,
      message: "Chats retrieved successfully",
      data: { chats },
    });
  }
}

export const userController = new UserController();