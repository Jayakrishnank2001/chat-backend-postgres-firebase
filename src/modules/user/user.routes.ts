import { Router } from "express";
import { userController } from "./user.controller.js";

const router = Router();

router.get("/:userId/chats", userController.getUserChats);

export default router;