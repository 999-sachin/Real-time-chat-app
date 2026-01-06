import { io } from "socket.io-client";

// Ensure this points to your backend server
export const socket = io("http://localhost:5000", {
  autoConnect: true,
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionAttempts: 5
});