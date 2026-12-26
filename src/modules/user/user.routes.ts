import { Router } from "express";
import { getUserChats } from "./user.controller.js";

const router = Router();

router.get("/:userId/chats", getUserChats);

export default router;