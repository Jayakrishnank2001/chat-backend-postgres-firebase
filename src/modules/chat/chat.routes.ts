import { Router } from "express";
import { chatController } from "./chat.controller.js";
import { sendMessage } from "./message.controller.js";

const router = Router();

router.post("/create", chatController.createOrGetChat);
router.post("/:chatId/message/send", sendMessage);

export default router;