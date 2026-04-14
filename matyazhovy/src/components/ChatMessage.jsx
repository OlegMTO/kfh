import { useState } from 'react';
import './ChatMessage.css';

function ChatMessage({ message, currentUserName }) {
  const isOwn = message.user === currentUserName;
  
  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('ru-RU', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className={`message ${isOwn ? 'own' : 'other'}`}>
      <div className="message-header">
        <span className="message-user">{message.user}</span>
        <span className="message-time">{formatTime(message.timestamp)}</span>
      </div>
      <div className="message-text">{message.text}</div>
    </div>
  );
}

export default ChatMessage;
