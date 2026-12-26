import type { Request, Response } from "express";
import { groupService } from "./group.service.js";

export class GroupController {
  async createGroup(req: Request, res: Response): Promise<void> {
    const { name, creatorId, memberIds } = (req.body ?? {}) as {
      name?: unknown;
      creatorId?: unknown;
      memberIds?: unknown;
    };

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof creatorId !== "string" ||
      !Array.isArray(memberIds) ||
      !memberIds.every((id): id is string => typeof id === "string")
    ) {
      res.status(400).json({
        success: false,
        message: "Valid name, creatorId and memberIds are required",
      });
      return;
    }

    const group = await groupService.createGroup({
      name: name.trim(),
      creatorId,
      memberIds,
    });

    res.status(201).json({ success: true, data: group });
  }
}

export const groupController = new GroupController();