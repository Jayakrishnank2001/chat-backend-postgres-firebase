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

    res.status(201).json({
      success: true,
      message: "Group created successfully",
      data: group,
    });
    }
    
    async addMembers(req: Request<{ chatId: string }>, res: Response): Promise<void> {
        const { chatId } = req.params;
        const { requesterId, memberIds } = (req.body ?? {}) as {
            requesterId?: unknown;
            memberIds?: unknown;
        };

        if (
            typeof requesterId !== "string" ||
            !Array.isArray(memberIds) ||
            memberIds.length === 0 ||
            !memberIds.every((id): id is string => typeof id === "string")
        ) {
            res.status(400).json({
                success: false,
                message: "Valid requesterId and memberIds are required",
            });
            return;
        }

        const result = await groupService.addMembers(chatId, requesterId, memberIds);

        res.status(200).json({
          success: true,
          message: "Members added successfully",
          data: result,
        });
    }

    async removeMember(req: Request<{ chatId: string; userId: string }>, res: Response): Promise<void> {
        const { chatId, userId } = req.params;
        const { requesterId } = (req.body ?? {}) as { requesterId?: unknown };

        if (typeof requesterId !== "string") {
            res.status(400).json({
                success: false,
                message: "Valid requesterId is required",
            });
            return;
        }

        const result = await groupService.removeMember(chatId, requesterId, userId);

        res.status(200).json({
          success: true,
          message: "Member removed successfully",
          data: result,
        });
    }
}

export const groupController = new GroupController();