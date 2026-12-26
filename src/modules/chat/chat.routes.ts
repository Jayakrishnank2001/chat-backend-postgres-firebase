import { Router } from "express";
import { chatController } from "./chat.controller.js";
import { messageController } from "./message.controller.js";
import { groupController } from "./group.controller.js";

const router = Router();

router.post("/create", chatController.createOrGetChat);

router.post("/:chatId/message/send", messageController.sendMessage);
router.get("/:chatId/messages", messageController.getMessages);
router.post("/:chatId/message/:messageId/read", messageController.markMessageRead);
router.post("/:chatId/lastseen", messageController.updateLastSeen);
router.patch("/:chatId/message/:messageId", messageController.editMessage);
router.delete("/:chatId/message/:messageId", messageController.deleteMessage);

router.post("/group/create", groupController.createGroup);
router.post("/:chatId/members", groupController.addMembers);
router.delete("/:chatId/members/:userId", groupController.removeMember);

export default router;