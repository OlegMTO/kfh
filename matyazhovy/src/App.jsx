import { useState, useEffect } from 'react';
import ChatMessage from './components/ChatMessage';
import MessageInput from './components/MessageInput';
import './styles/App.css';

function App() {
  const [messages, setMessages] = useState([]);
  const [userName, setUserName] = useState('');
  const [isSetup, setIsSetup] = useState(false);

  // Загрузка сообщений из localStorage
  useEffect(() => {
    const savedMessages = localStorage.getItem('matyazhovy-messages');
    if (savedMessages) {
      setMessages(JSON.parse(savedMessages));
    }
    
    const savedUser = localStorage.getItem('matyazhovy-username');
    if (savedUser) {
      setUserName(savedUser);
      setIsSetup(true);
    }
  }, []);

  // Сохранение сообщений при изменении
  useEffect(() => {
    localStorage.setItem('matyazhovy-messages', JSON.stringify(messages));
  }, [messages]);

  const handleSendMessage = (text) => {
    if (!text.trim()) return;
    
    const newMessage = {
      id: Date.now(),
      text: text,
      user: userName,
      timestamp: new Date().toISOString(),
    };
    
    setMessages(prev => [...prev, newMessage]);
  };

  const handleSetupComplete = (name) => {
    setUserName(name);
    localStorage.setItem('matyazhovy-username', name);
    setIsSetup(true);
  };

  const clearMessages = () => {
    if (confirm('Вы уверены, что хотите очистить все сообщения?')) {
      setMessages([]);
      localStorage.removeItem('matyazhovy-messages');
    }
  };

  if (!isSetup) {
    return (
      <div className="app">
        <SetupScreen onComplete={handleSetupComplete} />
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>💬 Семья Матяжовы</h1>
        <p className="user-info">Вы вошли как: {userName}</p>
      </header>
      
      <main className="chat-container">
        <div className="messages-list">
          {messages.length === 0 ? (
            <div className="no-messages">
              <p>Пока нет сообщений</p>
              <p>Напишите первое сообщение! 👋</p>
            </div>
          ) : (
            messages.map(msg => (
              <ChatMessage key={msg.id} message={msg} currentUserName={userName} />
            ))
          )}
        </div>
      </main>
      
      <footer className="input-container">
        <MessageInput onSendMessage={handleSendMessage} />
        <button className="clear-btn" onClick={clearMessages}>
          🗑️ Очистить
        </button>
      </footer>
    </div>
  );
}

function SetupScreen({ onComplete }) {
  const [name, setName] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (name.trim()) {
      onComplete(name.trim());
    }
  };

  return (
    <div className="setup-screen">
      <div className="setup-card">
        <h2>🏠 Добро пожаловать!</h2>
        <p>Семейный чат Матяжовых</p>
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Введите ваше имя"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
          <button type="submit" disabled={!name.trim()}>
            Начать общение
          </button>
        </form>
        <p className="setup-hint">
          Это приложение работает офлайн и устанавливается на телефон
        </p>
      </div>
    </div>
  );
}

export default App;
