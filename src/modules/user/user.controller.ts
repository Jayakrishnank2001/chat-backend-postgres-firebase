import type { Request, Response } from "express";
import { userService } from "./user.service.js";

type UserParams = { userId: string };

export class UserController {
  async getUserChats(req: Request<UserParams>, res: Response): Promise<void> {
    const { userId } = req.params;

    const chats = await userService.getUserChats(userId);

    res.status(200).json({
      success: true,
      data: { chats },
    });
  }
}

export const userController = new UserController();