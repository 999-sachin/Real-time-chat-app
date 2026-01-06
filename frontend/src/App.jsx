import { useEffect } from 'react';
import ChatList from './components/ChatList';
import ChatWindow from './components/ChatWindow';
import { useChatStore } from './store/useChatStore';
import { socket } from './socket';
import axios from 'axios';

// IMPORTANT: Replace with a valid auth token after logging in
const AUTH_TOKEN = "PASTE_YOUR_AUTH_TOKEN_HERE";
const USER_ID = "current_user_123";

function App() {
  const { setChats, updateUserStatus } = useChatStore();

  useEffect(() => {
    // Connect to socket
    socket.connect();

    // Handle socket connection
    socket.on("connect", () => {
      console.log("Socket connected:", socket.id);
      // Emit user online status
      socket.emit("user:online", USER_ID);
    });

    // Handle user status updates
    socket.on("user:status", (data) => {
      updateUserStatus(data.userId, data.status);
    });

    // Handle socket disconnection
    socket.on("disconnect", () => {
      console.log("Socket disconnected");
    });

    // Dummy chats to show when API fails or no token
    const dummyChats = [
      {
        _id: "1",
        members: [{ name: "John Doe", _id: "user1" }, { name: "You", _id: "current_user_123" }],
        isGroup: false,
        updatedAt: new Date()
      },
      {
        _id: "2",
        members: [{ name: "Jane Smith", _id: "user2" }, { name: "You", _id: "current_user_123" }],
        isGroup: false,
        updatedAt: new Date()
      },
      {
        _id: "3",
        members: [{ name: "Alice Johnson", _id: "user3" }, { name: "You", _id: "current_user_123" }],
        isGroup: false,
        updatedAt: new Date()
      },
      {
        _id: "4",
        members: [{ name: "Bob Williams", _id: "user4" }, { name: "You", _id: "current_user_123" }],
        isGroup: false,
        updatedAt: new Date()
      },
      {
        _id: "5",
        members: [{ name: "Emily Davis", _id: "user5" }, { name: "You", _id: "current_user_123" }],
        isGroup: false,
        updatedAt: new Date()
      }
    ];

    // Fetch user's chats from the backend
    const fetchChats = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${AUTH_TOKEN}` } };
        const { data } = await axios.get("http://localhost:5000/api/chat", config);
        if (data && data.length > 0) {
          setChats(data);
        } else {
          // If no chats, show dummy chats
          setChats(dummyChats);
        }
      } catch (error) {
        console.error("Could not fetch chats", error);
        // Show dummy chats on error
        setChats(dummyChats);
      }
    };
    
    if(AUTH_TOKEN && AUTH_TOKEN !== "PASTE_YOUR_AUTH_TOKEN_HERE") {
      fetchChats();
    } else {
      // Show dummy chats if no token
      setChats(dummyChats);
    }

    return () => {
      socket.off("connect");
      socket.off("user:status");
      socket.off("disconnect");
      socket.disconnect();
    };
  }, [setChats, updateUserStatus]);

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'sans-serif' }}>
      <ChatList />
      <ChatWindow />
    </div>
  );
}

export default App;