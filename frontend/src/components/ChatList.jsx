import React from 'react';
import { useChatStore } from "../store/useChatStore";

export default function ChatList() {
  const { chats, setActiveChat, activeChatId, userStatuses } = useChatStore();

  const getChatName = (chat) => {
    // Filter out current user and show other member names
    if (chat.members && chat.members.length > 0) {
      const otherMembers = chat.members.filter(m => m.name !== "You");
      if (otherMembers.length > 0) {
        return otherMembers.map(m => m.name).join(', ');
      }
      return chat.members.map(m => m.name).join(', ');
    }
    return "Unknown User";
  }

  const getChatStatus = (chat) => {
    if (chat.members && chat.members.length > 0) {
      const otherMember = chat.members.find(m => m.name !== "You");
      if (otherMember && otherMember._id) {
        return userStatuses[otherMember._id] || "offline";
      }
    }
    return "offline";
  }

  return (
    <div style={{ 
      width: "30%", 
      borderRight: "1px solid #e5e7eb", 
      height: '100vh', 
      overflowY: 'auto',
      background: '#ffffff'
    }}>
      <h3 style={{ 
        padding: '20px', 
        margin: 0, 
        borderBottom: '1px solid #e5e7eb', 
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        fontSize: '20px',
        fontWeight: '700',
        letterSpacing: '0.5px'
      }}>💬 Chats</h3>
      {chats.length === 0 ? (
        <div style={{ padding: '20px', textAlign: 'center', color: '#6b7280' }}>
          No chats available
        </div>
      ) : (
        chats.map((chat, index) => {
          const status = getChatStatus(chat);
          const isOnline = status === "online";
          return (
            <div
              key={chat._id}
              onClick={() => setActiveChat(chat._id)}
              style={{
                padding: "16px 20px",
                cursor: "pointer",
                borderBottom: '1px solid #f3f4f6',
                background: activeChatId === chat._id 
                  ? "linear-gradient(135deg, rgba(102, 126, 234, 0.15) 0%, rgba(118, 75, 162, 0.15) 100%)" 
                  : "transparent",
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                borderLeft: activeChatId === chat._id ? '4px solid #667eea' : '4px solid transparent',
                animation: `slideInLeft 0.3s ease-out ${index * 0.05}s both`,
                transform: activeChatId === chat._id ? 'translateX(4px)' : 'translateX(0)',
              }}
              onMouseEnter={(e) => {
                if (activeChatId !== chat._id) {
                  e.currentTarget.style.background = "linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)";
                  e.currentTarget.style.transform = "translateX(4px) scale(1.01)";
                  e.currentTarget.style.boxShadow = "0 2px 8px rgba(102, 126, 234, 0.1)";
                }
              }}
              onMouseLeave={(e) => {
                if (activeChatId !== chat._id) {
                  e.currentTarget.style.background = "transparent";
                  e.currentTarget.style.transform = "translateX(0) scale(1)";
                  e.currentTarget.style.boxShadow = "none";
                }
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ 
                  fontWeight: activeChatId === chat._id ? '600' : '500', 
                  fontSize: '15px',
                  color: activeChatId === chat._id ? '#667eea' : '#1f2937',
                  transition: 'all 0.3s ease',
                  position: 'relative'
                }}>
                  {getChatName(chat)}
                  {activeChatId === chat._id && (
                    <span style={{
                      position: 'absolute',
                      left: '-12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: '4px',
                      height: '4px',
                      borderRadius: '50%',
                      background: '#667eea',
                      animation: 'pulse 2s infinite',
                      boxShadow: '0 0 8px rgba(102, 126, 234, 0.6)'
                    }}></span>
                  )}
                </div>
                <div style={{
                  width: '14px',
                  height: '14px',
                  borderRadius: '50%',
                  background: isOnline 
                    ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' 
                    : '#d1d5db',
                  marginLeft: '8px',
                  boxShadow: isOnline 
                    ? '0 0 12px rgba(16, 185, 129, 0.5), 0 0 20px rgba(16, 185, 129, 0.3)' 
                    : 'none',
                  border: '2px solid white',
                  transition: 'all 0.3s ease',
                  animation: isOnline ? 'pulse 2s infinite' : 'none',
                  position: 'relative'
                }} title={isOnline ? 'Online' : 'Offline'}>
                  {isOnline && (
                    <span style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      transform: 'translate(-50%, -50%)',
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      background: 'white',
                      animation: 'ping 1.5s infinite'
                    }}></span>
                  )}
                </div>
              </div>
              <style>{`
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
                @keyframes pulse {
                  0%, 100% {
                    opacity: 1;
                    transform: scale(1);
                  }
                  50% {
                    opacity: 0.8;
                    transform: scale(1.1);
                  }
                }
                @keyframes ping {
                  0% {
                    transform: translate(-50%, -50%) scale(1);
                    opacity: 1;
                  }
                  75%, 100% {
                    transform: translate(-50%, -50%) scale(2);
                    opacity: 0;
                  }
                }
              `}</style>
            </div>
          );
        })
      )}
    </div>
  );
}