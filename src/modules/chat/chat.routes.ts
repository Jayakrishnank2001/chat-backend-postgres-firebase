import { Router } from "express";
import { chatController } from "./chat.controller.js";

const router = Router();

/**
 * POST /chat/create
 * Create or get a one-to-one chat between two users
 */
router.post("/create", chatController.createOrGetChat);

export default router;