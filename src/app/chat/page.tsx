'use client';

import { useState } from 'react';

interface AgentStep {
  tool: string;
  input: Record<string, unknown>;
  result: unknown;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  agent_steps?: AgentStep[];
}

export default function ChatPage() {
  const [mode, setMode] = useState<'chat' | 'recommendations' | 'agent'>('chat');
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

  const handleSendMessage = async () => {
    if (!input.trim()) return;

    const userMessage: Message = { role: 'user', content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      let endpoint = '/ai/chat';
      if (mode === 'recommendations') {
        endpoint = '/ai/recommend';
      } else if (mode === 'agent') {
        endpoint = '/ai/agent';
      }

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: input,
          conversation_history: messages,
        }),
      });

      if (!response.ok) throw new Error('API error');

      const data = await response.json();
      const assistantMessage: Message = {
        role: 'assistant',
        content: mode === 'agent' ? data.response : data.reply,
        agent_steps: mode === 'agent' ? data.agent_steps : undefined,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error:', error);
      const errorMessage: Message = {
        role: 'assistant',
        content: 'Sorry, there was an error. Please try again.',
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleModeChange = (newMode: 'chat' | 'recommendations' | 'agent') => {
    setMode(newMode);
    setMessages([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !loading) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex flex-col h-screen bg-white">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 shadow-md">
        <h1 className="text-3xl font-bold mb-2">Book Assistant AI</h1>
        <p className="text-blue-100">Chat about books or get personalized recommendations</p>
      </div>

      {/* Mode Tabs */}
      <div className="flex gap-4 p-4 border-b bg-gray-50">
        <button
          onClick={() => handleModeChange('chat')}
          className={`px-6 py-2 font-semibold rounded-lg transition-colors ${
            mode === 'chat'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          💬 General Chat
        </button>
        <button
          onClick={() => handleModeChange('recommendations')}
          className={`px-6 py-2 font-semibold rounded-lg transition-colors ${
            mode === 'recommendations'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          ✨ Book Recommendations
        </button>
        <button
          onClick={() => handleModeChange('agent')}
          className={`px-6 py-2 font-semibold rounded-lg transition-colors ${
            mode === 'agent'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          🤖 Agent Mode
        </button>
      </div>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full text-gray-400">
            <p className="text-lg">
              {mode === 'chat'
                ? 'Start a conversation about books!'
                : mode === 'recommendations'
                ? 'Ask for personalized recommendations based on your reading history!'
                : 'Ask the agent to manage your books! Try: "What books do I have?" or "Add Atomic Habits to my list"'}
            </p>
          </div>
        )}

        {messages.map((msg, idx) => (
          <div key={idx}>
            <div
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-xs lg:max-w-md xl:max-w-lg px-4 py-3 rounded-lg ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white rounded-br-none'
                    : 'bg-gray-200 text-gray-900 rounded-bl-none'
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>
              </div>
            </div>
            {msg.agent_steps && msg.agent_steps.length > 0 && (
              <div className="flex justify-start mt-2">
                <div className="max-w-xs lg:max-w-md xl:max-w-lg space-y-2">
                  {msg.agent_steps.map((step, stepIdx) => (
                    <details
                      key={stepIdx}
                      className="text-xs text-gray-500 bg-gray-100 px-3 py-2 rounded-lg cursor-pointer"
                    >
                      <summary className="font-semibold text-gray-700 hover:text-gray-900">
                        🔧 Tool: {step.tool}
                      </summary>
                      <div className="mt-2 space-y-1 text-gray-600">
                        <div>
                          <p className="font-semibold text-gray-700">Input:</p>
                          <pre className="bg-white p-2 rounded text-xs overflow-auto">
                            {JSON.stringify(step.input, null, 2)}
                          </pre>
                        </div>
                        <div>
                          <p className="font-semibold text-gray-700">Result:</p>
                          <pre className="bg-white p-2 rounded text-xs overflow-auto max-h-40">
                            {JSON.stringify(step.result, null, 2)}
                          </pre>
                        </div>
                      </div>
                    </details>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-gray-200 text-gray-700 px-4 py-3 rounded-lg rounded-bl-none">
              <p className="animate-pulse">🤔 Thinking...</p>
            </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="border-t bg-gray-50 p-4 shadow-lg">
        <div className="flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your message..."
            disabled={loading}
            className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:bg-gray-100"
          />
          <button
            onClick={handleSendMessage}
            disabled={loading || !input.trim()}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
