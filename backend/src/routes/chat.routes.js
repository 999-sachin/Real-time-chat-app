import express from "express";
import mongoose from "mongoose";
import Chat from "../models/Chat.js";
import Message from "../models/Message.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

// Create or Get a 1-on-1 chat
router.post("/", protect, async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).send("UserId param not sent with request");
    }

    // Check if database is connected
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ message: "Database not connected" });
    }

    // Find if chat with these two users already exists
    let existingChat = await Chat.findOne({
      isGroup: false,
      $and: [
        { members: { $elemMatch: { $eq: req.user.id } } },
        { members: { $elemMatch: { $eq: userId } } },
      ],
    }).populate("members", "-password");

    if (existingChat) {
      return res.json(existingChat);
    }

    // Otherwise, create a new chat
    const newChat = await Chat.create({
      isGroup: false,
      members: [req.user.id, userId],
    });
    const fullChat = await Chat.findById(newChat._id).populate("members", "-password");
    res.status(201).json(fullChat);
  } catch (error) {
    console.error("Chat creation error:", error);
    res.status(500).json({ message: error.message || "Server error" });
  }
});

// Get all chats for the logged-in user
router.get("/", protect, async (req, res) => {
    try {
        // Check if database is connected
        if (mongoose.connection.readyState !== 1) {
          return res.status(503).json({ message: "Database not connected" });
        }
        
        const chats = await Chat.find({ members: { $in: [req.user.id] } })
            .populate("members", "-password")
            .sort({ updatedAt: -1 });
        res.json(chats);
    } catch (error) {
        console.error("Get chats error:", error);
        res.status(500).json({ message: error.message || "Server error" });
    }
});


// Get all messages for a chat (optional auth for demo)
router.get("/:chatId/messages", async (req, res) => {
  try {
    // Check if database is connected
    if (mongoose.connection.readyState !== 1) {
      // Return empty array if DB not connected (for demo)
      return res.json([]);
    }
    
    // Try to get messages, but don't require auth for demo
    const messages = await Message.find({ chatId: req.params.chatId })
        .populate("senderId", "name");
    res.json(messages || []);
  } catch(error) {
    console.error("Get messages error:", error);
    // Return empty array on error instead of 500 (for demo)
    res.json([]);
  }
});

export default router;