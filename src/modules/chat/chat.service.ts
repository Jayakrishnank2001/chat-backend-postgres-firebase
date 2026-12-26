import { prisma } from "../../config/database.js";
import { ChatType } from "../../generated/prisma/enums.js";

export interface CreateChatInput {
  userIds: string[];
}

export interface ChatMemberOutput {
  userId: string;
}

export interface ChatOutput {
  id: string;
  type: string;
  members: ChatMemberOutput[];
}

export class ChatService {
  async createOrGetOneToOneChat({
    userIds,
  }: CreateChatInput): Promise<{ chat: ChatOutput; isNew: boolean }> {
    if (!userIds || userIds.length !== 2) {
      throw new Error("Exactly two user IDs are required for a one-to-one chat");
    }

    const userAId = userIds[0];
    const userBId = userIds[1];

    if (!userAId || !userBId) {
      throw new Error("Both user IDs must be valid strings");
    }

    // Validate that both users exist
    const [userA, userB] = await Promise.all([
      prisma.user.findUnique({ where: { id: userAId } }),
      prisma.user.findUnique({ where: { id: userBId } }),
    ]);

    if (!userA) {
      throw new Error(`User with ID ${userAId} not found`);
    }
    if (!userB) {
      throw new Error(`User with ID ${userBId} not found`);
    }

    // Check whether a direct chat already exists between these two users
    const existingChat = await prisma.chat.findFirst({
      where: {
        type: ChatType.DIRECT,
        AND: [
          {
            members: {
              some: { userId: userAId },
            },
          },
          {
            members: {
              some: { userId: userBId },
            },
          },
        ],
      },
      include: {
        members: {
          select: { userId: true },
        },
      },
    });

    if (existingChat) {
      return {
        chat: {
          id: existingChat.id,
          type: existingChat.type,
          members: (existingChat.members ?? []).map((m) => ({
            userId: m.userId,
          })),
        },
        isNew: false,
      };
    }

    // Create a new chat and add both users as members in a transaction
    const newChat = await prisma.$transaction(async (tx) => {
      const chat = await tx.chat.create({
        data: {
          type: ChatType.DIRECT,
          members: {
            create: [{ userId: userAId }, { userId: userBId }],
          },
        },
        include: {
          members: {
            select: { userId: true },
          },
        },
      });

      return chat;
    });

    return {
      chat: {
        id: newChat.id,
        type: newChat.type,
        members: (newChat.members ?? []).map((m) => ({
          userId: m.userId,
        })),
      },
      isNew: true,
    };
  }
}

export const chatService = new ChatService();