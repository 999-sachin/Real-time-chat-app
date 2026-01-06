// backend/socket/socket.js

import mongoose from "mongoose";
import Message from "../models/Message.js";
import User from "../models/User.js";

export const socketHandler = (io) => {
  io.on("connection", (socket) => {
    console.log(`User connected: ${socket.id}`);

    // User comes online
    socket.on("user:online", async (userId) => {
      try {
        socket.userId = userId; // Store userId for disconnect handler
        if (mongoose.connection.readyState === 1) {
          await User.findByIdAndUpdate(userId, { status: "online" });
        }
        socket.broadcast.emit("user:status", { userId, status: "online" });
      } catch (error) {
        console.error("Error updating user status:", error);
      }
    });

    // User joins a chat room
    socket.on("chat:join", (chatId) => {
      socket.join(chatId);
      console.log(`User ${socket.id} joined chat: ${chatId}`);
    });

    // Send a new message
    socket.on("message:send", async (data) => {
      try {
        console.log("Received message:send", data);
        let messageToSend;
        
        if (mongoose.connection.readyState === 1) {
          // Save to database if connected
          const message = await Message.create({
            chatId: data.chatId,
            senderId: data.senderId,
            content: data.content,
          });
          messageToSend = await Message.findById(message._id).populate("senderId", "name");
          messageToSend = messageToSend.toObject();
        } else {
          // Create temporary message object if DB not connected
          messageToSend = {
            _id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            chatId: data.chatId,
            senderId: { _id: data.senderId, name: data.senderName || "User" },
            content: data.content,
            createdAt: new Date()
          };
        }
        
        // Ensure proper structure
        messageToSend.chatId = data.chatId;
        messageToSend.createdAt = messageToSend.createdAt || new Date();
        
        console.log("Emitting message:new", messageToSend);
        // Emit to all clients in the chat room (including sender)
        io.to(data.chatId).emit("message:new", messageToSend);
      } catch (error) {
        console.error("Error creating message:", error);
        // Still emit message even if save fails
        const tempMessage = {
          _id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          chatId: data.chatId,
          senderId: { _id: data.senderId, name: data.senderName || "User" },
          content: data.content,
          createdAt: new Date()
        };
        console.log("Emitting fallback message:new", tempMessage);
        io.to(data.chatId).emit("message:new", tempMessage);
      }
    });

    // User is typing
    socket.on("typing:start", ({ chatId, userName }) => {
      socket.to(chatId).emit("typing:start", { chatId, userName });
    });

    // User stopped typing
    socket.on("typing:stop", (chatId) => {
      socket.to(chatId).emit("typing:stop", chatId);
    });

    // Handle disconnection
    socket.on("disconnect", async () => {
      console.log("User disconnected");
      // Set user status to offline if we have userId stored
      try {
        if (mongoose.connection.readyState === 1 && socket.userId) {
          await User.findByIdAndUpdate(socket.userId, { status: "offline" });
          socket.broadcast.emit("user:status", { userId: socket.userId, status: "offline" });
        }
      } catch (error) {
        console.error("Error updating user status on disconnect:", error);
      }
    });
  });
};