import { prisma } from "../../config/database.js";

const createError = (message: string, statusCode: number) =>
  Object.assign(new Error(message), { statusCode });

export class UserService {
  async getUserChats(userId: string) {
    // Check whether the user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!user) {
      throw createError("User not found", 404);
    }

    // Find all chats this user belongs to
    const chats = await prisma.chat.findMany({
      where: {
        members: { some: { userId } },
      },
      include: {
        members: { select: { userId: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return chats.map((chat) => ({
      chatId: chat.id,
      type: chat.type,
      name: chat.name,
      memberIds: chat.members.map((member) => member.userId),
      createdAt: chat.createdAt.toISOString(),
      updatedAt: chat.updatedAt.toISOString(),
    }));
  }
}

export const userService = new UserService();