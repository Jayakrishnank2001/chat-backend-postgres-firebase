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
    
    async addMembers(chatId: string, requesterId: string, memberIds: string[]) {
        // Check whether the chat exists and is a group
        const chat = await prisma.chat.findUnique({
            where: { id: chatId },
            select: {
                id: true,
                type: true,
            },
        });

        if (!chat) {
            throw createError("Chat not found", 404);
        }

        if (chat.type !== ChatType.GROUP) {
            throw createError("Members can only be added to group chats", 400);
        }

        // Check whether the requester is an admin
        const requester = await prisma.chatMember.findUnique({
            where: {
                chatId_userId: {
                    chatId,
                    userId: requesterId,
                },
            },
        });

        if (!requester || requester.role !== ChatMemberRole.ADMIN) {
            throw createError("Only group admins can add members", 403);
        }

        // Remove duplicate IDs
        const uniqueMemberIds = [...new Set(memberIds)];

        // Check which users already belong to the group
        const existingMembers = await prisma.chatMember.findMany({
            where: {
                chatId,
                userId: { in: uniqueMemberIds },
            },
            select: {
                userId: true,
            },
        });

        const existingMemberIds = new Set(
            existingMembers.map((member) => member.userId),
        );

        const newMemberIds = uniqueMemberIds.filter(
            (id) => !existingMemberIds.has(id),
        );

        // Validate that all new users exist
        const users = await prisma.user.findMany({
            where: {
                id: { in: newMemberIds },
            },
            select: {
                id: true,
            },
        });

        if (users.length !== newMemberIds.length) {
            throw createError("One or more users were not found", 404);
        }

        // Add new members with MEMBER role
        if (newMemberIds.length > 0) {
            await prisma.chatMember.createMany({
                data: newMemberIds.map((userId) => ({
                    chatId,
                    userId,
                    role: ChatMemberRole.MEMBER,
                })),
            });
        }

        // Fetch updated group members
        const members = await prisma.chatMember.findMany({
            where: { chatId },
            select: {
                userId: true,
                role: true,
            },
        });

        return {
            chatId,
            members,
        };
    }

    async removeMember(chatId: string, requesterId: string, userId: string) {
        // Check whether the chat exists
        const chat = await prisma.chat.findUnique({
            where: { id: chatId },
            select: {
                id: true,
                type: true,
            },
        });

        if (!chat) {
            throw createError("Chat not found", 404);
        }

        if (chat.type !== ChatType.GROUP) {
            throw createError("Members can only be removed from group chats", 400);
        }

        // Verify requester is an admin
        const requester = await prisma.chatMember.findUnique({
            where: {
                chatId_userId: {
                    chatId,
                    userId: requesterId,
                },
            },
        });

        if (!requester || requester.role !== ChatMemberRole.ADMIN) {
            throw createError("Only group admins can remove members", 403);
        }

        // Prevent admins from removing themselves
        if (requesterId === userId) {
            throw createError("Admins cannot remove themselves", 400);
        }

        // Check whether the target user belongs to the group
        const targetMember = await prisma.chatMember.findUnique({
            where: {
                chatId_userId: {
                    chatId,
                    userId,
                },
            },
        });

        if (!targetMember) {
            throw createError("User is not a member of this group", 404);
        }

        // Remove the member
        await prisma.chatMember.delete({
            where: {
                chatId_userId: {
                    chatId,
                    userId,
                },
            },
        });

        // Fetch remaining members
        const members = await prisma.chatMember.findMany({
            where: { chatId },
            select: {
                userId: true,
                role: true,
            },
        });

        return {
            chatId,
            removedUserId: userId,
            members,
        };
    }
}

export const groupService = new GroupService();