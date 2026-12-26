import { Router } from "express";
import { chatController } from "./chat.controller.js";
import { sendMessage, getMessages } from "./message.controller.js";

const router = Router();

router.post("/create", chatController.createOrGetChat);
router.post("/:chatId/message/send", sendMessage);
router.get("/:chatId/messages", getMessages);

export default router;