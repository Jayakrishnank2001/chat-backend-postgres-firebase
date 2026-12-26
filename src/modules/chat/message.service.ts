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

export const sendMessageService = async ({
  chatId,
  senderId,
  text,
}: SendMessageInput) => {
  // 1. Check whether the chat exists
  const chat = await prisma.chat.findUnique({
    where: { id: chatId },
  });

  if (!chat) {
    throw createError("Chat not found", 404);
  }

  // 2. Check whether the sender belongs to this chat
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

  // 3. Validate message text
  const trimmedText = text.trim();

  if (!trimmedText) {
    throw createError("Message text cannot be empty", 400);
  }

  // 4. Store the message in Firestore
  const messageRef = await firestore
    .collection("chats")
    .doc(chatId)
    .collection("messages")
    .add({
      senderId,
      text: trimmedText,
      createdAt: FieldValue.serverTimestamp(),
      readBy: [],
    });

  // 5. Retrieve the saved document
  const messageSnapshot = await messageRef.get();
  const messageData = messageSnapshot.data();

  return {
    messageId: messageRef.id,
    chatId,
    senderId,
    text: trimmedText,
    createdAt: messageData?.createdAt?.toDate().toISOString(),
  };
};