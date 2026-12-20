
import { useState, useEffect, useRef } from "react";
import "./App.css";

function App() {
  const [chatData, setChatData] = useState(() => {
    try {
      const saved = localStorage.getItem("panduChats");

      if (saved) return JSON.parse(saved);

      const oldMessages = JSON.parse(
        localStorage.getItem("panduMessages") || "[]"
      );

      if (oldMessages.length > 0) {
        const oldChat = {
          id: Date.now(),
          title: oldMessages[0].text.slice(0, 30),
          messages: oldMessages,
          updatedAt: Date.now()
        };

        return {
          chats: [oldChat],
          activeChatId: oldChat.id
        };
      }

      return { chats: [], activeChatId: null };
    } catch {
      return { chats: [], activeChatId: null };
    }
  });

  const [message, setMessage] = useState("");
  const [loadingChatId, setLoadingChatId] = useState(null);
  const messagesEndRef = useRef(null);

  const currentChat = chatData.chats.find(
    (chat) => chat.id === chatData.activeChatId
  );

  const messages = currentChat?.messages || [];

  useEffect(() => {
    localStorage.setItem("panduChats", JSON.stringify(chatData));
  }, [chatData]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth"
    });
  }, [messages, loadingChatId]);

  function newChat() {
    const newConversation = {
      id: Date.now(),
      title: "New Chat",
      messages: [],
      updatedAt: Date.now()
    };

    setChatData((prev) => ({
      chats: [newConversation, ...prev.chats],
      activeChatId: newConversation.id
    }));

    setMessage("");
  }

  function openChat(chatId) {
    setChatData((prev) => ({
      ...prev,
      activeChatId: chatId
    }));

    setMessage("");
  }

  async function sendMessage() {
    if (!message.trim() || loadingChatId !== null) return;

    let chatId = chatData.activeChatId;

    if (!chatId) {
      chatId = Date.now();

      const newConversation = {
        id: chatId,
        title: "New Chat",
        messages: [],
        updatedAt: Date.now()
      };

      setChatData((prev) => ({
        chats: [newConversation, ...prev.chats],
        activeChatId: chatId
      }));
    }

    const userMessage = message.trim();

    const existingChat = chatData.chats.find(
      (chat) => chat.id === chatId
    );

    const updatedMessages = [
      ...(existingChat?.messages || []),
      { role: "user", text: userMessage }
    ];

    const title =
      existingChat?.messages.length > 0
        ? existingChat.title
        : userMessage.slice(0, 30) +
          (userMessage.length > 30 ? "..." : "");

    setChatData((prev) => {
      const exists = prev.chats.some(
        (chat) => chat.id === chatId
      );

      if (exists) {
        return {
          ...prev,
          chats: prev.chats.map((chat) =>
            chat.id === chatId
              ? {
                  ...chat,
                  title,
                  messages: updatedMessages,
                  updatedAt: Date.now()
                }
              : chat
          )
        };
      }

      return {
        chats: [
          {
            id: chatId,
            title,
            messages: updatedMessages,
            updatedAt: Date.now()
          },
          ...prev.chats
        ],
        activeChatId: chatId
      };
    });

    setMessage("");
    setLoadingChatId(chatId);

    try {
      const response = await fetch(
        "https://pandu-ai-backend.onrender.com/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            message: userMessage
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Something went wrong"
        );
      }

      setChatData((prev) => ({
        ...prev,
        chats: prev.chats.map((chat) =>
          chat.id === chatId
            ? {
                ...chat,
                messages: [
                  ...chat.messages,
                  { role: "ai", text: data.reply }
                ],
                updatedAt: Date.now()
              }
            : chat
        )
      }));
    } catch (error) {
      setChatData((prev) => ({
        ...prev,
        chats: prev.chats.map((chat) =>
          chat.id === chatId
            ? {
                ...chat,
                messages: [
                  ...chat.messages,
                  {
                    role: "ai",
                    text: "Error: " + error.message
                  }
                ]
              }
            : chat
        )
      }));
    } finally {
      setLoadingChatId(null);
    }
  }

  return (
    <div className="app">

      {/* SIDEBAR */}

      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">✦</div>
          <h2>PANDU<span>AI</span></h2>
        </div>

        <button className="new-chat" onClick={newChat}>
          <span>＋</span> New Chat
        </button>

        <div className="history-section">
          <h3>YOUR CONVERSATIONS</h3>

          <div className="history-list">
            {chatData.chats
              .filter((chat) => chat.messages.length > 0)
              .sort((a, b) => b.updatedAt - a.updatedAt)
              .map((chat) => (
                <button
                  key={chat.id}
                  className={`history-item ${
                    chatData.activeChatId === chat.id
                      ? "active"
                      : ""
                  }`}
                  onClick={() => openChat(chat.id)}
                  title={chat.title}
                >
                  <span className="history-icon">◷</span>
                  <span className="history-title">
                    {chat.title}
                  </span>
                </button>
              ))}

            {chatData.chats.every(
              (chat) => chat.messages.length === 0
            ) && (
              <p className="empty-history">
                Your conversations will appear here.
              </p>
            )}
          </div>
        </div>

        <div className="sidebar-footer">
          <div className="footer-symbol">✦</div>
          <div>
            <strong>PANDU AI</strong>
            <p>Your Intelligent Companion</p>
          </div>
        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="main">

        {/* TOPBAR */}

        <header className="topbar">

          <div className="topbar-left">
            <div className="mobile-brand">✦ PANDU AI</div>
            <span className="page-label">AI Assistant</span>
          </div>

          <div className="topbar-right">
            <div className="online-status">
              <span className="online-dot"></span>
              Online
            </div>
          </div>

        </header>

        {/* CHAT AREA */}

        <section className="chat-area">

          {messages.length === 0 ? (

            <div className="welcome">

              <div className="welcome-icon">
                <span>✦</span>
              </div>

              <div className="welcome-tag">
                YOUR PERSONAL AI ASSISTANT
              </div>

              <h1>
                Hello, I'm <span>Pandu!</span>
              </h1>

              <p>
                Your intelligent companion for ideas,
                learning and everything in between.
              </p>

              <div className="welcome-decoration">
                ✨ Ask me anything. Let's explore together.
              </div>

            </div>

          ) : (

            <div className="messages">

              {messages.map((item, index) => (
                <div
                  key={index}
                  className={`message ${item.role}`}
                >

                  <div className="message-heading">

                    <div className="message-avatar">
                      {item.role === "user" ? "Y" : "✦"}
                    </div>

                    <strong>
                      {item.role === "user"
                        ? "You"
                        : "Pandu AI"}
                    </strong>

                  </div>

                  <p>{item.text}</p>

                </div>
              ))}

              {loadingChatId === chatData.activeChatId && (
                <div className="message ai">

                  <div className="message-heading">
                    <div className="message-avatar">✦</div>
                    <strong>Pandu AI</strong>
                  </div>

                  <div className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>

                </div>
              )}

              <div ref={messagesEndRef} />

            </div>

          )}

          {/* INPUT AREA */}

          <div className="input-section">

            <div className="input-box">

              <input
                type="text"
                placeholder="Message Pandu..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") sendMessage();
                }}
              />

              <button
                className="send-button"
                onClick={sendMessage}
                disabled={
                  loadingChatId !== null || !message.trim()
                }
                aria-label="Send message"
              >
                ↑
              </button>

            </div>

            <p className="disclaimer">
              ✦ PANDU AI can make mistakes. Verify important information.
            </p>

          </div>

        </section>

      </main>

    </div>
  );
}

export default App;
