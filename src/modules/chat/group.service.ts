import { ChatMemberRole, ChatType } from "../../generated/prisma/client.js";
import { prisma } from "../../config/database.js";

interface CreateGroupInput {
  name: string;
  creatorId: string;
  memberIds: string[];
}

const createError = (message: string, statusCode: number) =>
  Object.assign(new Error(message), { statusCode });

export class GroupService {
  async createGroup({ name, creatorId, memberIds }: CreateGroupInput) {
    const trimmedName = name.trim();
    if (!trimmedName) {
      throw createError("Group name cannot be empty", 400);
    }

    const uniqueMemberIds = [...new Set([creatorId, ...memberIds])];
    if (uniqueMemberIds.length < 3) {
      throw createError("A group must have at least 3 members", 400);
    }

    const users = await prisma.user.findMany({
      where: { id: { in: uniqueMemberIds } },
      select: { id: true },
    });

    if (users.length !== uniqueMemberIds.length) {
      throw createError("One or more users were not found", 404);
    }

    const chat = await prisma.chat.create({
      data: {
        name: trimmedName,
        type: ChatType.GROUP,
        members: {
          create: uniqueMemberIds.map((userId) => ({
            userId,
            role:
              userId === creatorId
                ? ChatMemberRole.ADMIN
                : ChatMemberRole.MEMBER,
          })),
        },
      },
      include: {
        members: { select: { userId: true, role: true } },
      },
    });

    return {
      chatId: chat.id,
      name: chat.name,
      type: chat.type,
      members: chat.members,
    };
  }
}

export const groupService = new GroupService();