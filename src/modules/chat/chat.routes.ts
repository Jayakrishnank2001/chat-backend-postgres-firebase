import { Router } from "express";
import { chatController } from "./chat.controller.js";
import { sendMessage, getMessages, markMessageRead, updateLastSeen } from "./message.controller.js";

const router = Router();

router.post("/create", chatController.createOrGetChat);
router.post("/:chatId/message/send", sendMessage);
router.get("/:chatId/messages", getMessages);
router.post("/:chatId/message/:messageId/read", markMessageRead);
router.post("/:chatId/lastseen", updateLastSeen);

export default router;