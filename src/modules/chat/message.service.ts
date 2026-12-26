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

export const getMessagesService = async (
  chatId: string,
  limit: number = 50
) => {
  // 1. Check whether the chat exists in PostgreSQL
  const chat = await prisma.chat.findUnique({
    where: { id: chatId },
  });

  if (!chat) {
    throw createError("Chat not found", 404);
  }

  // 2. Fetch messages from Firestore
  const messagesSnapshot = await firestore
    .collection("chats")
    .doc(chatId)
    .collection("messages")
    .orderBy("createdAt", "asc")
    .limit(limit)
    .get();

  // 3. Format the messages
  const messages = messagesSnapshot.docs.map((doc) => {
    const data = doc.data();

    return {
      messageId: doc.id,
      senderId: data.senderId,
      text: data.text,
      createdAt: data.createdAt?.toDate().toISOString() ?? null,
      readBy: data.readBy ?? [],
    };
  });

  return messages;
};

export const markMessageReadService = async (
  chatId: string,
  messageId: string,
  userId: string
) => {
  // 1. Check whether the chat exists
  const chat = await prisma.chat.findUnique({
    where: { id: chatId },
  });

  if (!chat) {
    throw createError("Chat not found", 404);
  }

  // 2. Check whether the user belongs to this chat
  const membership = await prisma.chatMember.findUnique({
    where: {
      chatId_userId: {
        chatId,
        userId,
      },
    },
  });

  if (!membership) {
    throw createError("User is not a member of this chat", 403);
  }

  // 3. Get the message reference from Firestore
  const messageRef = firestore
    .collection("chats")
    .doc(chatId)
    .collection("messages")
    .doc(messageId);

  const messageSnapshot = await messageRef.get();

  if (!messageSnapshot.exists) {
    throw createError("Message not found", 404);
  }

  // 4. Add userId to readBy without creating duplicates
  await messageRef.update({
    readBy: FieldValue.arrayUnion(userId),
  });

  // 5. Return updated read receipt
  const updatedMessage = await messageRef.get();
  const messageData = updatedMessage.data();

  return {
    messageId,
    chatId,
    readBy: messageData?.readBy ?? [],
  };
};

export const updateLastSeenService = async (
  chatId: string,
  userId: string,
  messageId: string
) => {
  // 1. Verify that the chat exists in PostgreSQL
  const chat = await prisma.chat.findUnique({
    where: { id: chatId },
  });

  if (!chat) {
    throw createError("Chat not found", 404);
  }

  // 2. Verify that the user belongs to this chat
  const membership = await prisma.chatMember.findUnique({
    where: {
      chatId_userId: {
        chatId,
        userId,
      },
    },
  });

  if (!membership) {
    throw createError("User is not a member of this chat", 403);
  }

  // 3. Verify that the message exists in this chat
  const messageRef = firestore
    .collection("chats")
    .doc(chatId)
    .collection("messages")
    .doc(messageId);

  const messageSnapshot = await messageRef.get();

  if (!messageSnapshot.exists) {
    throw createError("Message not found", 404);
  }

  // 4. Update the user's last-seen message in Firestore
  const chatRef = firestore.collection("chats").doc(chatId);

  await chatRef.set(
    {
      lastSeen: {
        [userId]: messageId,
      },
    },
    { merge: true }
  );

  // 5. Return updated last-seen information
  const updatedChat = await chatRef.get();
  const chatData = updatedChat.data();

  return {
    chatId,
    userId,
    lastSeenMessageId: messageId,
    lastSeen: chatData?.lastSeen ?? {},
  };
};