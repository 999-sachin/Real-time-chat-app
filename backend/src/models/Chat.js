import mongoose from "mongoose";

const chatSchema = new mongoose.Schema({
  isGroup: { type: Boolean, default: false },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  name: { type: String }, // For group chats
}, { timestamps: true });

export default mongoose.model("Chat", chatSchema);