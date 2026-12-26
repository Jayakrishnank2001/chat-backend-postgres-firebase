import { FieldValue } from "firebase-admin/firestore";
import { prisma } from "../../config/database.js";
import { firestore } from "../../config/firebase.js";

interface SendMessageInput {
  chatId: string;
  senderId: string;
  text: string;
}

const createError = (message: string, statusCode: number) =>
  Object.assign(new Error(message), { statusCode });

const assertChatExists = async (chatId: string): Promise<void> => {
  const chat = await prisma.chat.findUnique({ where: { id: chatId } });
  if (!chat) throw createError("Chat not found", 404);
};

const assertChatMember = async (chatId: string, userId: string): Promise<void> => {
  await assertChatExists(chatId);

  const membership = await prisma.chatMember.findUnique({
    where: { chatId_userId: { chatId, userId } },
  });
  if (!membership) throw createError("User is not a member of this chat", 403);
};

const chatRef = (chatId: string) => firestore.collection("chats").doc(chatId);

const messagesRef = (chatId: string) => chatRef(chatId).collection("messages");

export class MessageService {
  async sendMessage({ chatId, senderId, text }: SendMessageInput) {
    await assertChatMember(chatId, senderId);

    const trimmedText = text.trim();
    if (!trimmedText) throw createError("Message text cannot be empty", 400);

    const messageRef = await messagesRef(chatId).add({
      senderId,
      text: trimmedText,
      createdAt: FieldValue.serverTimestamp(),
      readBy: [],
    });

    const snapshot = await messageRef.get();

    return {
      messageId: messageRef.id,
      chatId,
      senderId,
      text: trimmedText,
      createdAt: snapshot.data()?.createdAt?.toDate().toISOString(),
    };
  }

  async getMessages(chatId: string, limit = 50) {
    await assertChatExists(chatId);

    // Latest messages first, then reversed to oldest-first
    const snapshot = await messagesRef(chatId)
      .orderBy("createdAt", "desc")
      .limit(limit)
      .get();

    return snapshot.docs.reverse().map((doc) => {
      const data = doc.data();

      return {
        messageId: doc.id,
        senderId: data.senderId,
        text: data.isDeleted ? "This message was deleted" : data.text,
        createdAt: data.createdAt?.toDate().toISOString() ?? null,
        readBy: data.readBy ?? [],
        isEdited: data.isEdited ?? false,
        editedAt: data.editedAt?.toDate().toISOString() ?? null,
        isDeleted: data.isDeleted ?? false,
        deletedAt: data.deletedAt?.toDate().toISOString() ?? null,
      };
    });
  }

  async markMessageRead(chatId: string, messageId: string, userId: string) {
    await assertChatMember(chatId, userId);

    const messageRef = messagesRef(chatId).doc(messageId);
    if (!(await messageRef.get()).exists) {
      throw createError("Message not found", 404);
    }

    await messageRef.update({ readBy: FieldValue.arrayUnion(userId) });

    const updated = await messageRef.get();

    return { messageId, chatId, readBy: updated.data()?.readBy ?? [] };
  }

  async updateLastSeen(chatId: string, userId: string, messageId: string) {
    await assertChatMember(chatId, userId);

    if (!(await messagesRef(chatId).doc(messageId).get()).exists) {
      throw createError("Message not found", 404);
    }

    const ref = chatRef(chatId);
    await ref.set({ lastSeen: { [userId]: messageId } }, { merge: true });

    const updated = await ref.get();

    return {
      chatId,
      userId,
      lastSeenMessageId: messageId,
      lastSeen: updated.data()?.lastSeen ?? {},
    };
  }

  async editMessage(chatId: string, messageId: string, senderId: string, text: string) {
    // Check whether the chat exists
    const chat = await prisma.chat.findUnique({
      where: { id: chatId },
      select: { id: true },
    });

    if (!chat) {
      throw createError("Chat not found", 404);
    }

    // Verify sender is a chat member
    const membership = await prisma.chatMember.findUnique({
      where: {
        chatId_userId: {
          chatId,
          userId: senderId,
        },
      },
    });

    if (!membership) {
      throw createError("Sender is not a member of this chat", 403);
    }

    // Validate message text
    const trimmedText = text.trim();

    if (!trimmedText) {
      throw createError("Message text cannot be empty", 400);
    }

    // Find the message in Firestore
    const messageRef = firestore
      .collection("chats")
      .doc(chatId)
      .collection("messages")
      .doc(messageId);

    const messageSnapshot = await messageRef.get();

    if (!messageSnapshot.exists) {
      throw createError("Message not found", 404);
    }

    const messageData = messageSnapshot.data();

    // Verify original sender
    if (messageData?.senderId !== senderId) {
      throw createError("You can only edit your own messages", 403);
    }

    // Update the message
    await messageRef.update({
      text: trimmedText,
      isEdited: true,
      updatedAt: FieldValue.serverTimestamp(),
    });

    const updatedMessage = await messageRef.get();
    const updatedData = updatedMessage.data();

    return {
      messageId,
      chatId,
      senderId,
      text: updatedData?.text,
      isEdited: updatedData?.isEdited,
      updatedAt: updatedData?.updatedAt?.toDate().toISOString(),
    };
  }

  async deleteMessage(chatId: string, messageId: string, senderId: string) {
    // Verify chat exists
    await assertChatExists(chatId);

    // Verify sender is a chat member
    const membership = await prisma.chatMember.findUnique({
      where: {
        chatId_userId: {
          chatId,
          userId: senderId,
        },
      },
    });

    if (!membership) {
      throw createError("Sender is not a member of this chat", 403);
    }

    // Find message in Firestore
    const messageRef = messagesRef(chatId).doc(messageId);
    const messageSnapshot = await messageRef.get();

    if (!messageSnapshot.exists) {
      throw createError("Message not found", 404);
    }

    const messageData = messageSnapshot.data();

    // Verify original sender
    if (messageData?.senderId !== senderId) {
      throw createError("You can only delete your own messages", 403);
    }

    // Prevent deleting an already deleted message
    if (messageData.isDeleted === true) {
      throw createError("Message has already been deleted", 400);
    }

    // Soft delete the message
    await messageRef.update({
      text: FieldValue.delete(),
      isDeleted: true,
      deletedAt: FieldValue.serverTimestamp(),
    });

    return {
      messageId,
      chatId,
      senderId,
      isDeleted: true,
    };
  }
}

export const messageService = new MessageService();