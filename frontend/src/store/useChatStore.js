import { create } from "zustand";

export const useChatStore = create((set) => ({
  chats: [],
  messages: [],
  activeChatId: null,
  userStatuses: {}, // Store online/offline status for users

  setChats: (chats) => set({ chats }),
  
  setActiveChat: (chatId) => {
    set({ activeChatId: chatId, messages: [] }); // Clear previous messages
  },
  
  setMessages: (messages) => set({ messages }),

  addMessage: (message) =>
    set((state) => {
      // First, try to replace pending temp message with real message
      if (message._id && !message._id.startsWith('temp_')) {
        const hasPendingMessage = state.messages.some(m => 
          m._id?.startsWith('temp_') && 
          m.content === message.content && 
          m.senderId?._id === message.senderId?._id &&
          m.isPending
        );
        
        if (hasPendingMessage) {
          // Replace the pending temp message with the real one
          return {
            messages: state.messages.map(m => 
              (m._id?.startsWith('temp_') && 
               m.content === message.content && 
               m.senderId?._id === message.senderId?._id &&
               m.isPending) 
                ? { ...message, isPending: false }
                : m
            )
          };
        }
      }
      
      // Check for duplicates by ID
      const isDuplicate = state.messages.some(m => {
        if (m._id === message._id) return true;
        // Check if it's the same temp message (same content, sender, and similar timestamp)
        if (m._id?.startsWith('temp_') && message._id?.startsWith('temp_')) {
          return m.content === message.content && 
                 m.senderId?._id === message.senderId?._id &&
                 Math.abs(new Date(m.createdAt || 0) - new Date(message.createdAt || 0)) < 2000;
        }
        // Check if temp message matches incoming real message
        if (m._id?.startsWith('temp_') && message.content === m.content && 
            m.senderId?._id === message.senderId?._id &&
            !message._id?.startsWith('temp_')) {
          return true;
        }
        return false;
      });
      
      if (isDuplicate) {
        return { messages: state.messages };
      }
      
      return { messages: [...state.messages, message] };
    }),

  updateUserStatus: (userId, status) =>
    set((state) => ({
      userStatuses: { ...state.userStatuses, [userId]: status }
    })),
}));