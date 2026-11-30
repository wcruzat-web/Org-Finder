import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import { adminMiddleware } from "../middleware/adminMiddleware.js";
import { getImageKitAuth } from "../controllers/imagekitController.js";

const router = express.Router();

router.use(authMiddleware, adminMiddleware);

router.post("/auth", getImageKitAuth);

export default router;