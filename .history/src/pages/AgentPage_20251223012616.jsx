// src/pages/AgentPage.jsx
import { useState, useRef, useEffect, useCallback } from 'react';
import apiClient from '../api/axios';
import './AgentPage.css';
import { v4 as uuidv4 } from 'uuid';

// 头像组件
const Avatar = ({ type, size = 'medium' }) => {
  const sizes = {
    small: '32px',
    medium: '40px',
    large: '48px'
  };
  
  const userAvatar = (
    <div className="avatar user-avatar" style={{ width: sizes[size], height: sizes[size] }}>
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z"/>
      </svg>
    </div>
  );
  
  const botAvatar = (
    <div className="avatar bot-avatar" style={{ width: sizes[size], height: sizes[size] }}>
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M20 9V7c0-1.1-.9-2-2-2h-3c0-1.66-1.34-3-3-3S9 3.34 9 5H6c-1.1 0-2 .9-2 2v2c-1.66 0-3 1.34-3 3s1.34 3 3 3v4c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2v-4c1.66 0 3-1.34 3-3s-1.34-3-3-3zm-2 10H6V7h12v12zm-9-6c-.83 0-1.5-.67-1.5-1.5S8.17 10 9 10s1.5.67 1.5 1.5S9.83 13 9 13zm7.5-1.5c0 .83-.67 1.5-1.5 1.5s-1.5-.67-1.5-1.5.67-1.5 1.5-1.5 1.5.67 1.5 1.5zM8 15h8v2H8v-2z"/>
      </svg>
    </div>
  );
  
  return type === 'user' ? userAvatar : botAvatar;
};

function AgentPage() {
  // 对话历史状态
  const [conversations, setConversations] = useState(() => {
    // 从localStorage加载历史对话
    const saved = localStorage.getItem('ai-conversations');
    return saved ? JSON.parse(saved) : [];
  });
  
  // 当前对话ID
  const [currentConversationId, setCurrentConversationId] = useState(() => {
    // 如果有历史对话，使用第一个的ID，否则创建新ID
    const saved = localStorage.getItem('ai-current-conversation-id');
    return saved || (conversations.length > 0 ? conversations[0].id : null);
  });
  
  // 当前对话消息
  const [currentMessages, setCurrentMessages] = useState(() => {
    if (currentConversationId && conversations.length > 0) {
      const conv = conversations.find(c => c.id === currentConversationId);
      return conv ? conv.messages : [];
    }
    return [];
  });
  
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const [newConversationTitle, setNewConversationTitle] = useState('');

  // 保存对话到localStorage
  const saveConversations = useCallback((convs) => {
    localStorage.setItem('ai-conversations', JSON.stringify(convs));
  }, []);

  // 滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentMessages]);

  // 保存当前对话ID到localStorage
  useEffect(() => {
    if (currentConversationId) {
      localStorage.setItem('ai-current-conversation-id', currentConversationId);
    }
  }, [currentConversationId]);

  // 新建对话
  const handleNewConversation = () => {
    const newId = uuidv4();
    const newConversation = {
      id: newId,
      title: '新对话',
      messages: [
        { sender: 'bot', text: '你好！我是你的专属知识库AI助手。有什么可以帮你的吗？' }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    setConversations(prev => {
      const updated = [newConversation, ...prev];
      saveConversations(updated);
      return updated;
    });
    
    setCurrentConversationId(newId);
    setCurrentMessages(newConversation.messages);
  };

  // 切换对话
  const handleSelectConversation = (conversationId) => {
    const conversation = conversations.find(c => c.id === conversationId);
    if (conversation) {
      setCurrentConversationId(conversationId);
      setCurrentMessages(conversation.messages);
    }
  };

  // 删除对话
  const handleDeleteConversation = (e, conversationId) => {
    e.stopPropagation();
    const updated = conversations.filter(c => c.id !== conversationId);
    setConversations(updated);
    saveConversations(updated);
    
    if (currentConversationId === conversationId) {
      if (updated.length > 0) {
        setCurrentConversationId(updated[0].id);
        setCurrentMessages(updated[0].messages);
      } else {
        handleNewConversation();
      }
    }
  };

  // 编辑对话标题
  const handleEditTitle = (e, conversationId, currentTitle) => {
    e.stopPropagation();
    const newTitle = prompt('请输入新的对话标题:', currentTitle);
    if (newTitle && newTitle.trim()) {
      setConversations(prev => {
        const updated = prev.map(c => 
          c.id === conversationId 
            ? { ...c, title: newTitle.trim(), updatedAt: new Date().toISOString() }
            : c
        );
        saveConversations(updated);
        return updated;
      });
    }
  };

  // 发送消息
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const userMessage = { sender: 'user', text: inputValue, timestamp: new Date().toISOString() };
    const updatedMessages = [...currentMessages, userMessage];
    
    // 如果是新对话或对话中没有消息，创建新对话
    let conversationId = currentConversationId;
    if (!conversationId || !conversations.some(c => c.id === conversationId)) {
      conversationId = uuidv4();
      const newTitle = inputValue.length > 20 ? inputValue.substring(0, 20) + '...' : inputValue;
      const newConversation = {
        id: conversationId,
        title: newTitle,
        messages: updatedMessages,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      setConversations(prev => {
        const updated = [newConversation, ...prev];
        saveConversations(updated);
        return updated;
      });
      
      setCurrentConversationId(conversationId);
    } else {
      // 更新现有对话
      setConversations(prev => {
        const updated = prev.map(c => 
          c.id === conversationId 
            ? { 
                ...c, 
                messages: updatedMessages,
                title: c.title === '新对话' && inputValue.length > 20 
                  ? inputValue.substring(0, 20) + '...' 
                  : c.title,
                updatedAt: new Date().toISOString()
              }
            : c
        );
        saveConversations(updated);
        return updated;
      });
    }
    
    setCurrentMessages(updatedMessages);
    setInputValue('');
    setIsLoading(true);

    try {
      const response = await apiClient.post('/ai/rag-qa', { question: inputValue });
      const botMessage = { 
        sender: 'bot', 
        text: response.data.answer,
        timestamp: new Date().toISOString()
      };
      
      const finalMessages = [...updatedMessages, botMessage];
      setCurrentMessages(finalMessages);
      
      // 更新对话中的消息
      setConversations(prev => {
        const updated = prev.map(c => 
          c.id === conversationId 
            ? { ...c, messages: finalMessages, updatedAt: new Date().toISOString() }
            : c
        );
        saveConversations(updated);
        return updated;
      });
    } catch (error) {
      console.error('Error fetching AI response:', error);
      const errorMessage = { 
        sender: 'bot', 
        text: '抱歉，我遇到了一些问题，请稍后再试。',
        timestamp: new Date().toISOString()
      };
      
      const finalMessages = [...updatedMessages, errorMessage];
      setCurrentMessages(finalMessages);
      
      setConversations(prev => {
        const updated = prev.map(c => 
          c.id === conversationId 
            ? { ...c, messages: finalMessages, updatedAt: new Date().toISOString() }
            : c
        );
        saveConversations(updated);
        return updated;
      });
    } finally {
      setIsLoading(false);
    }
  };

  // 清空所有对话
  const handleClearAllConversations = () => {
    if (window.confirm('确定要清空所有对话记录吗？此操作不可撤销。')) {
      setConversations([]);
      localStorage.removeItem('ai-conversations');
      handleNewConversation();
    }
  };

  // 导出对话
  const handleExportConversations = () => {
    const dataStr = JSON.stringify(conversations, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = `ai-conversations-${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  // 格式化时间
  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else {
      return date.toLocaleDateString();
    }
  };

  return (
    <div className="agent-page-container">
      {/* 侧边栏 */}
      <div className="sidebar">
        <div className="sidebar-header">
          <h3>AI助手</h3>
          <div className="sidebar-actions">
            <button 
              onClick={handleNewConversation} 
              className="new-chat-btn"
              title="新建对话"
            >
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/>
              </svg>
            </button>
          </div>
        </div>
        
        <div className="conversations-list">
          {conversations.map((conversation) => (
            <div
              key={conversation.id}
              className={`conversation-item ${currentConversationId === conversation.id ? 'active' : ''}`}
              onClick={() => handleSelectConversation(conversation.id)}
            >
              <div className="conversation-icon">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-2 12H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z"/>
                </svg>
              </div>
              <div className="conversation-content">
                <div className="conversation-title">{conversation.title}</div>
                <div className="conversation-time">
                  {formatTime(conversation.updatedAt)}
                </div>
              </div>
              <div className="conversation-actions">
                <button 
                  onClick={(e) => handleEditTitle(e, conversation.id, conversation.title)}
                  className="edit-btn"
                  title="编辑标题"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
                  </svg>
                </button>
                <button 
                  onClick={(e) => handleDeleteConversation(e, conversation.id)}
                  className="delete-btn"
                  title="删除对话"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
                  </svg>
                </button>
              </div>
            </div>
          ))}
          
          {conversations.length === 0 && (
            <div className="empty-conversations">
              <p>暂无对话记录</p>
              <p className="hint">点击右上角按钮开始新的对话</p>
            </div>
          )}
        </div>
        
        <div className="sidebar-footer">
          <button onClick={handleClearAllConversations} className="clear-btn">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
            </svg>
            清空对话
          </button>
          <button onClick={handleExportConversations} className="export-btn">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/>
            </svg>
            导出数据
          </button>
        </div>
      </div>
      
      {/* 主聊天区域 */}
      <div className="chat-main">
        <div className="chat-header">
          <div className="chat-header-left">
            <Avatar type="bot" size="small" />
            <div>
              <h4>AI助手</h4>
              <p className="subtitle">基于RAG的知识库问答</p>
            </div>
          </div>
          <div className="chat-header-right">
            <span className="conversation-count">
              {conversations.length} 个对话
            </span>
          </div>
        </div>
        
        <div className="chat-window">
          {currentMessages.map((msg, index) => (
            <div key={index} className={`message ${msg.sender}`}>
              <div className="message-avatar">
                <Avatar type={msg.sender} size="medium" />
              </div>
              <div className="message-content">
                <div className="message-bubble">{msg.text}</div>
                {msg.timestamp && (
                  <div className="message-time">
                    {formatTime(msg.timestamp)}
                  </div>
                )}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="message bot">
              <div className="message-avatar">
                <Avatar type="bot" size="medium" />
              </div>
              <div className="message-content">
                <div className="message-bubble typing-indicator">
                  <span></span><span></span><span></span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} className="scroll-anchor" />
        </div>
        
        <form className="chat-input-form" onSubmit={handleSendMessage}>
          <div className="input-container">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="在这里输入你的问题..."
              disabled={isLoading}
              autoFocus
            />
            <div className="input-actions">
              <button 
                type="submit" 
                className="send-btn"
                disabled={isLoading || !inputValue.trim()}
                title="发送消息"
              >
                {isLoading ? (
                  <div className="loading-spinner"></div>
                ) : (
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
                  </svg>
                )}
              </button>
            </div>
          </div>
          <div className="input-hint">
            <span>按 Enter 发送，Shift + Enter 换行</span>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AgentPage;