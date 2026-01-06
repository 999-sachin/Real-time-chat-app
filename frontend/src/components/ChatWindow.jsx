import { useEffect, useState, useRef } from "react";
import { socket } from "../socket";
import { useChatStore } from "../store/useChatStore";
import Message from "./Message";
import axios from 'axios';

// IMPORTANT: Replace with a real logged-in user ID after registering/logging in
const USER_ID = "current_user_123";
const USER_NAME = "You";
// IMPORTANT: Replace with a valid auth token after registering/logging in
const AUTH_TOKEN = "PASTE_YOUR_AUTH_TOKEN_HERE";

export default function ChatWindow() {
  const { activeChatId, messages, addMessage, setMessages, chats } = useChatStore();
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [typingUser, setTypingUser] = useState("");
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const pendingMessagesRef = useRef(new Map());

  // Auto-reply messages based on chat
  const getAutoReply = (chatId, userMessage) => {
    const replies = {
      "1": [
        "That's great to hear!",
        "Awesome! How's your day going?",
        "Nice! What are you up to?",
        "Cool! Tell me more.",
        "Interesting! I'd love to hear more about that."
      ],
      "2": [
        "Thanks for reaching out!",
        "I'm doing well, thanks for asking!",
        "That sounds good!",
        "I appreciate that!",
        "Sure thing!"
      ],
      "3": [
        "Not much, just hanging out!",
        "Same here!",
        "That's interesting!",
        "I see what you mean!",
        "Got it!"
      ],
      "4": [
        "Yes, we're still on!",
        "Looking forward to it!",
        "Absolutely!",
        "Sounds good to me!",
        "Can't wait!"
      ],
      "5": [
        "You're very welcome!",
        "Happy to help!",
        "Anytime!",
        "Glad I could help!",
        "No problem at all!"
      ]
    };
    
    const chatReplies = replies[chatId] || ["Thanks!", "Got it!", "Nice!", "Cool!", "I see!"];
    return chatReplies[Math.floor(Math.random() * chatReplies.length)];
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, typing]);

  useEffect(() => {
    if (!activeChatId) return;

    // Fetch existing messages for the chat (only if we have a valid token)
    const fetchMessages = async () => {
        // Skip API call if no valid token - start with empty messages
        if (!AUTH_TOKEN || AUTH_TOKEN === "PASTE_YOUR_AUTH_TOKEN_HERE") {
          setMessages([]);
          return;
        }
        
        try {
            const config = { headers: { Authorization: `Bearer ${AUTH_TOKEN}` } };
            const { data } = await axios.get(`http://localhost:5000/api/chat/${activeChatId}/messages`, config);
            if (data && data.length > 0) {
              // Filter out messages from other person initially - only show user's messages
              const userMessages = data.filter(msg => 
                msg.senderId?._id === USER_ID || msg.senderId?.name === USER_NAME
              );
              setMessages(userMessages);
            } else {
              // Start with empty messages - no messages from other person
              setMessages([]);
            }
        } catch (error) {
            // Silently fail - start with empty messages for demo
            setMessages([]);
        }
    };
    fetchMessages();

    // Join the chat room via socket
    socket.emit("chat:join", activeChatId);

    const handleNewMessage = (msg) => {
      if (msg.chatId === activeChatId) {
        console.log("Received message:", msg);
        // Check if this matches a pending message
        const pendingEntry = Array.from(pendingMessagesRef.current.entries()).find(
          ([_, pendingMsg]) => 
            pendingMsg.content === msg.content && 
            pendingMsg.senderId._id === (msg.senderId?._id || msg.senderId)
        );
        
        if (pendingEntry) {
          // Remove from pending tracking
          pendingMessagesRef.current.delete(pendingEntry[0]);
        }
        
        // Ensure message has proper structure
        const formattedMessage = {
          ...msg,
          isPending: false,
          createdAt: msg.createdAt || new Date(),
          senderId: msg.senderId || { _id: msg.senderId?._id || USER_ID, name: msg.senderId?.name || USER_NAME }
        };
        addMessage(formattedMessage);
      }
    };

    const handleTypingStart = (data) => {
      if (data.chatId === activeChatId) {
        setTyping(true);
        setTypingUser(data.userName || "Someone");
        // Clear existing timeout
        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current);
        }
        // Set timeout to stop typing indicator
        typingTimeoutRef.current = setTimeout(() => {
          setTyping(false);
          setTypingUser("");
        }, 3000);
      }
    };

    const handleTypingStop = (chatId) => {
      if (chatId === activeChatId) {
        setTyping(false);
        setTypingUser("");
        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current);
        }
      }
    };

    socket.on("message:new", handleNewMessage);
    socket.on("typing:start", handleTypingStart);
    socket.on("typing:stop", handleTypingStop);
    
    // Add connection status handlers
    socket.on("connect", () => {
      console.log("Socket connected in ChatWindow");
    });
    
    socket.on("disconnect", () => {
      console.log("Socket disconnected in ChatWindow");
    });

    return () => {
      socket.off("message:new", handleNewMessage);
      socket.off("typing:start", handleTypingStart);
      socket.off("typing:stop", handleTypingStop);
      socket.off("connect");
      socket.off("disconnect");
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [activeChatId, addMessage, setMessages]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!text.trim() || !activeChatId) return;

    const messageContent = text.trim();
    
    // Stop typing indicator
    socket.emit("typing:stop", activeChatId);

    // Add message immediately to UI for better UX (optimistic update)
    const tempMessage = {
      _id: `temp_${Date.now()}_${Math.random()}`,
      chatId: activeChatId,
      senderId: { _id: USER_ID, name: USER_NAME },
      content: messageContent,
      createdAt: new Date(),
      isPending: true
    };
    addMessage(tempMessage);
    
    // Track pending message
    pendingMessagesRef.current.set(tempMessage._id, tempMessage);
    
    // Set timeout to remove pending state if message doesn't arrive in 5 seconds
    const timeoutId = setTimeout(() => {
      const pendingMsg = pendingMessagesRef.current.get(tempMessage._id);
      if (pendingMsg) {
        // Remove pending state - the store will handle it via addMessage replacement
        pendingMessagesRef.current.delete(tempMessage._id);
      }
    }, 5000);
    
    // Send to server
    socket.emit("message:send", {
      chatId: activeChatId,
      senderId: USER_ID,
      senderName: USER_NAME,
      content: messageContent,
    });
    
    // Clear timeout when message is received (handled in handleNewMessage)
    setTimeout(() => {
      clearTimeout(timeoutId);
    }, 100);
    
    setText("");
    scrollToBottom();
    
    // Simulate other person typing and replying
    const getOtherPersonInfo = () => {
      const chat = chats.find(c => c._id === activeChatId);
      if (chat && chat.members) {
        const otherPerson = chat.members.find(m => m.name !== "You");
        return {
          id: otherPerson?._id || `user_${activeChatId}`,
          name: otherPerson?.name || "User"
        };
      }
      return { id: `user_${activeChatId}`, name: "User" };
    };
    
    const otherPerson = getOtherPersonInfo();
    
    // Show typing indicator after 1 second
    setTimeout(() => {
      setTyping(true);
      setTypingUser(otherPerson.name);
    }, 1000);
    
    // Send auto-reply after 2-4 seconds (simulating typing time)
    const replyDelay = 2000 + Math.random() * 2000; // 2-4 seconds
    setTimeout(() => {
      setTyping(false);
      setTypingUser("");
      
      const autoReply = getAutoReply(activeChatId, messageContent);
      const replyMessage = {
        _id: `reply_${Date.now()}_${Math.random()}`,
        chatId: activeChatId,
        senderId: { _id: otherPerson.id, name: otherPerson.name },
        content: autoReply,
        createdAt: new Date(),
        isAutoReply: true
      };
      
      addMessage(replyMessage);
      scrollToBottom();
    }, replyDelay);
  };
  
  const getChatName = () => {
    const chat = chats.find(c => c._id === activeChatId);
    if (chat && chat.members) {
      const otherMembers = chat.members.filter(m => m.name !== "You");
      if (otherMembers.length > 0) {
        return otherMembers.map(m => m.name).join(', ');
      }
      return chat.members.map(m => m.name).join(', ');
    }
    return "Chat";
  };

  if (!activeChatId) {
    return <div style={{ width: "70%", padding: "20px", textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280' }}>Select a chat to start messaging</div>;
  }

  return (
    <div style={{ width: "70%", display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <div style={{ padding: '15px', borderBottom: '1px solid #ddd', background: '#f9fafb' }}>
        <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600' }}>{getChatName()}</h3>
      </div>
      <div style={{ 
        flex: 1, 
        padding: "10px", 
        overflowY: "auto", 
        display: 'flex', 
        flexDirection: 'column',
        background: 'linear-gradient(to bottom, #f9fafb 0%, #ffffff 100%)'
      }}>
        {messages.length === 0 ? (
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            height: '100%',
            color: '#9ca3af',
            fontSize: '14px'
          }}>
            No messages yet. Start the conversation!
          </div>
        ) : (
          <>
            {messages.map((msg) => (
              <Message key={msg._id || `msg_${Date.now()}_${Math.random()}`} message={msg} />
            ))}
            {typing && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                padding: '8px 12px',
                margin: '6px 0',
                animation: 'slideInLeft 0.3s ease-out'
              }}>
                <div style={{
                  background: 'linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)',
                  padding: '12px 18px',
                  borderRadius: '18px',
                  color: '#1e40af',
                  fontSize: '14px',
                  fontStyle: 'italic',
                  boxShadow: '0 4px 12px rgba(59, 130, 246, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  border: '1px solid #93c5fd',
                  position: 'relative',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    position: 'absolute',
                    top: 0,
                    left: '-100%',
                    width: '100%',
                    height: '100%',
                    background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)',
                    animation: 'shimmer 2s infinite'
                  }}></div>
                  <span style={{
                    display: 'inline-block',
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                    animation: 'typingDot 1.4s infinite',
                    boxShadow: '0 0 8px rgba(59, 130, 246, 0.5)'
                  }}></span>
                  <span style={{
                    display: 'inline-block',
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                    animation: 'typingDot 1.4s infinite 0.2s',
                    boxShadow: '0 0 8px rgba(59, 130, 246, 0.5)'
                  }}></span>
                  <span style={{
                    display: 'inline-block',
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                    animation: 'typingDot 1.4s infinite 0.4s',
                    boxShadow: '0 0 8px rgba(59, 130, 246, 0.5)'
                  }}></span>
                  <span style={{ marginLeft: '6px', fontWeight: '500', position: 'relative', zIndex: 1 }}>
                    {typingUser} is typing...
                  </span>
                </div>
                <style>{`
                  @keyframes typingDot {
                    0%, 60%, 100% {
                      transform: translateY(0) scale(1);
                      opacity: 0.7;
                    }
                    30% {
                      transform: translateY(-10px) scale(1.2);
                      opacity: 1;
                    }
                  }
                  @keyframes shimmer {
                    0% {
                      left: -100%;
                    }
                    100% {
                      left: 100%;
                    }
                  }
                  @keyframes slideInLeft {
                    from {
                      opacity: 0;
                      transform: translateX(-20px);
                    }
                    to {
                      opacity: 1;
                      transform: translateX(0);
                    }
                  }
                `}</style>
              </div>
            )}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      <form onSubmit={sendMessage} style={{ 
        display: "flex", 
        padding: "15px", 
        borderTop: '1px solid #e5e7eb',
        background: '#ffffff',
        alignItems: 'center',
        gap: '10px'
      }}>
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (e.target.value.trim()) {
              socket.emit("typing:start", { chatId: activeChatId, userName: USER_NAME });
              // Clear existing timeout
              if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
              }
              // Stop typing indicator after 2 seconds of no typing
              typingTimeoutRef.current = setTimeout(() => {
                socket.emit("typing:stop", activeChatId);
              }, 2000);
            } else {
              socket.emit("typing:stop", activeChatId);
            }
          }}
          placeholder="Type a message..."
          style={{ 
            flex: 1, 
            padding: "12px 18px", 
            borderRadius: '24px', 
            border: '2px solid #e5e7eb',
            fontSize: '15px',
            outline: 'none',
            transition: 'all 0.2s',
          }}
          onFocus={(e) => {
            e.target.style.borderColor = '#667eea';
            e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
          }}
          onBlur={(e) => {
            e.target.style.borderColor = '#e5e7eb';
            e.target.style.boxShadow = 'none';
          }}
        />
        <button 
          type="submit" 
          disabled={!text.trim()}
          style={{ 
            padding: '12px 24px', 
            borderRadius: '24px', 
            border: 'none', 
            background: text.trim() 
              ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' 
              : '#d1d5db',
            color: 'white', 
            cursor: text.trim() ? 'pointer' : 'not-allowed',
            fontWeight: '600',
            fontSize: '15px',
            boxShadow: text.trim() 
              ? '0 4px 12px rgba(102, 126, 234, 0.4)' 
              : 'none',
            transition: 'all 0.2s',
            transform: text.trim() ? 'scale(1)' : 'scale(0.98)',
          }}
          onMouseEnter={(e) => {
            if (text.trim()) {
              e.target.style.transform = 'scale(1.05)';
              e.target.style.boxShadow = '0 6px 16px rgba(102, 126, 234, 0.5)';
            }
          }}
          onMouseLeave={(e) => {
            if (text.trim()) {
              e.target.style.transform = 'scale(1)';
              e.target.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.4)';
            }
          }}
        >
          Send
        </button>
      </form>
    </div>
  );
}