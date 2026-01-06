import React, { useEffect, useState } from 'react';

// A simple mock for user data. In a real app, this would come from an auth context.
const MOCK_USER_ID = "current_user_123";

export default function Message({ message }) {
  const isMine = message.senderId?._id === MOCK_USER_ID || message.senderId?.name === "You";
  const [isVisible, setIsVisible] = useState(false);
  const [isAnimating, setIsAnimating] = useState(true);
  const isPending = message.isPending || message._id?.startsWith('temp_');
  const isAutoReply = message.isAutoReply;

  useEffect(() => {
    // Animation: fade in and slide up
    setIsVisible(true);
    // Trigger animation
    const timer = setTimeout(() => {
      setIsAnimating(false);
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  // Color indicators based on message state
  const getMessageColors = () => {
    if (isPending) {
      return {
        background: isMine 
          ? "linear-gradient(135deg, #9ca3af 0%, #6b7280 100%)" 
          : "#f3f4f6",
        shadow: "0 2px 8px rgba(156, 163, 175, 0.2)",
        border: isMine ? "none" : "1px solid #d1d5db"
      };
    }
    if (isAutoReply) {
      return {
        background: isMine 
          ? "linear-gradient(135deg, #667eea 0%, #764ba2 100%)" 
          : "linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)",
        shadow: isMine 
          ? "0 4px 12px rgba(102, 126, 234, 0.4)" 
          : "0 4px 12px rgba(251, 191, 36, 0.3)",
        border: isMine ? "none" : "1px solid #fbbf24"
      };
    }
    return {
      background: isMine 
        ? "linear-gradient(135deg, #667eea 0%, #764ba2 100%)" 
        : "#ffffff",
      shadow: isMine 
        ? "0 2px 8px rgba(102, 126, 234, 0.3)" 
        : "0 2px 8px rgba(0, 0, 0, 0.1)",
      border: isMine ? "none" : "1px solid #e5e7eb"
    };
  };

  const colors = getMessageColors();
  
  const messageStyle = {
    padding: "10px 14px",
    background: colors.background,
    color: isMine ? "white" : "#1f2937",
    borderRadius: isMine ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
    display: "inline-block",
    maxWidth: '320px',
    wordWrap: 'break-word',
    boxShadow: colors.shadow,
    border: colors.border,
    opacity: isVisible ? (isPending ? 0.7 : 1) : 0,
    transform: isVisible 
      ? (isAnimating ? "translateY(0) scale(1)" : "translateY(0) scale(1)") 
      : "translateY(10px) scale(0.95)",
    transition: "all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)",
    animation: isAnimating ? "messageSlideIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)" : "none",
    position: "relative",
  };

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: isMine ? "flex-end" : "flex-start",
        margin: "8px 0",
        padding: "0 12px",
        animation: "fadeIn 0.4s ease-out",
        position: "relative",
      }}
    >
      <div style={{
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: isMine ? 'flex-end' : 'flex-start',
        maxWidth: '75%'
      }}>
        {!isMine && (
          <span style={{
            fontSize: '0.75rem', 
            color: '#6b7280', 
            margin: '0 12px 4px',
            fontWeight: '500'
          }}>
            {message.senderId?.name || "Unknown"}
          </span>
        )}
        <div style={messageStyle}>
          {isAutoReply && !isMine && (
            <div style={{
              position: 'absolute',
              top: '-8px',
              left: '12px',
              background: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
              color: 'white',
              fontSize: '10px',
              padding: '2px 6px',
              borderRadius: '10px',
              fontWeight: '600',
              boxShadow: '0 2px 4px rgba(251, 191, 36, 0.3)',
              animation: 'pulse 2s infinite'
            }}>
              ✨ Auto Reply
            </div>
          )}
          <span style={{ lineHeight: '1.4', position: 'relative', zIndex: 1 }}>{message.content}</span>
          {isPending && (
            <span style={{ 
              marginLeft: '6px', 
              fontSize: '0.7rem',
              opacity: 0.8,
              animation: 'pulse 1.5s infinite'
            }}>⏳</span>
          )}
        </div>
        {isMine && (
          <span style={{
            fontSize: '0.7rem', 
            color: '#9ca3af', 
            margin: '2px 12px 0',
            fontStyle: isPending ? 'italic' : 'normal'
          }}>
            {isPending ? "Sending..." : new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
      </div>
      <style>{`
        @keyframes messageSlideIn {
          0% {
            opacity: 0;
            transform: translateY(20px) scale(0.8) rotate(-2deg);
          }
          50% {
            transform: translateY(-5px) scale(1.05) rotate(1deg);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1) rotate(0deg);
          }
        }
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
            transform: scale(1);
          }
          50% {
            opacity: 0.7;
            transform: scale(0.95);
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
        @keyframes slideInRight {
          from {
            opacity: 0;
            transform: translateX(20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
      `}</style>
    </div>
  );
}