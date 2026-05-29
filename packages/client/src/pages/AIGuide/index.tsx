import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';
import { getImageUrl } from '../../utils/image';

interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  salesCount?: number;
  categoryName?: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  products?: Product[];
  isStreaming?: boolean;
  isError?: boolean;
}

const QUICK_QUESTIONS = [
  '有什么办公用品推荐？',
  '200元以内的礼品',
  '帮我找一些清洁用品',
  '有哪些电子设备？',
];

const AIGuidePage: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [serviceUnavailable, setServiceUnavailable] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // 自动滚动到底部
  const scrollToBottom = useCallback(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // 发送消息
  const handleSend = async (text?: string) => {
    const msg = text || input.trim();
    if (!msg || loading) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: msg,
    };

    const assistantMessage: Message = {
      id: `ai-${Date.now()}`,
      role: 'assistant',
      content: '',
      isStreaming: true,
    };

    setMessages((prev) => [...prev, userMessage, assistantMessage]);
    setInput('');
    setLoading(true);

    // 构建历史消息
    const history = messages
      .filter((m) => !m.isError)
      .map((m) => ({ role: m.role, content: m.content }));

    try {
      const controller = new AbortController();
      abortRef.current = controller;

      const token = localStorage.getItem('aura_token');
      const response = await fetch('/api/client/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: msg, history }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMsg = errorData.message || '请求失败';

        if (response.status === 503) {
          setServiceUnavailable(true);
        }
        if (response.status === 429) {
          throw new Error('请求过于频繁，请稍后再试');
        }
        throw new Error(errorMsg);
      }

      // 解析 SSE 流
      const reader = response.body?.getReader();
      if (!reader) throw new Error('无法读取响应流');

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        let eventType = '';
        for (const line of lines) {
          if (line.startsWith('event: ')) {
            eventType = line.slice(7).trim();
          } else if (line.startsWith('data: ')) {
            const data = line.slice(6);
            try {
              const parsed = JSON.parse(data);
              handleSSEEvent(eventType, parsed, assistantMessage.id);
            } catch {
              // 忽略解析错误
            }
            eventType = '';
          }
        }
      }

      // 标记流式结束
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMessage.id ? { ...m, isStreaming: false } : m
        )
      );
    } catch (e: any) {
      if (e.name === 'AbortError') return;

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMessage.id
            ? { ...m, content: e.message || '网络错误，请重试', isStreaming: false, isError: true }
            : m
        )
      );
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  // 处理 SSE 事件
  const handleSSEEvent = (event: string, data: any, messageId: string) => {
    switch (event) {
      case 'text':
        setMessages((prev) =>
          prev.map((m) =>
            m.id === messageId ? { ...m, content: m.content + data } : m
          )
        );
        break;
      case 'products':
        setMessages((prev) =>
          prev.map((m) =>
            m.id === messageId ? { ...m, products: data } : m
          )
        );
        break;
      case 'error':
        setMessages((prev) =>
          prev.map((m) =>
            m.id === messageId
              ? { ...m, content: data.message || 'AI 服务异常', isError: true, isStreaming: false }
              : m
          )
        );
        break;
      case 'done':
        setMessages((prev) =>
          prev.map((m) =>
            m.id === messageId ? { ...m, isStreaming: false } : m
          )
        );
        break;
    }
  };

  // 重试
  const handleRetry = (msg: Message) => {
    // 找到这条错误消息前面的用户消息
    const idx = messages.findIndex((m) => m.id === msg.id);
    if (idx > 0) {
      const userMsg = messages[idx - 1];
      if (userMsg.role === 'user') {
        // 移除错误消息和对应的用户消息
        setMessages((prev) => prev.filter((m) => m.id !== msg.id && m.id !== userMsg.id));
        handleSend(userMsg.content);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // AI 服务未开启
  if (serviceUnavailable) {
    return (
      <main className="flex-grow flex flex-col items-center justify-center w-full max-w-4xl mx-auto px-6 py-stack-lg min-h-[calc(100vh-64px)]">
        <div className="text-center">
          <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-6">
            <Icon name="smart_toy" size={40} className="text-gray-400" />
          </div>
          <h2 className="text-xl font-semibold text-gray-800 mb-2">AI 导购服务暂未开启</h2>
          <p className="text-gray-500 mb-6">管理员尚未启用 AI 导购功能，请稍后再试</p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors"
          >
            <Icon name="home" size={18} />
            返回首页
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-col w-full max-w-4xl mx-auto min-h-[calc(100vh-64px)] relative">
      {/* Header */}
      <div className="sticky top-16 z-10 bg-white/95 backdrop-blur-sm border-b border-gray-100 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-black flex items-center justify-center">
            <Icon name="auto_awesome" size={18} className="text-white" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-gray-900">AI 智能导购</h1>
            <p className="text-xs text-gray-500">告诉我您的需求，我来帮您找到合适的商品</p>
          </div>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-grow overflow-y-auto px-6 py-6 pb-36 space-y-6">
        {/* 欢迎状态 */}
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center mb-5">
              <Icon name="auto_awesome" size={32} className="text-gray-700" />
            </div>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">您好，我是 AI 导购助手</h2>
            <p className="text-sm text-gray-500 mb-8 text-center max-w-sm">
              我可以帮您搜索商品、比较价格、推荐合适的产品
            </p>
            {/* 快捷问题 */}
            <div className="flex flex-wrap justify-center gap-2 max-w-lg">
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q}
                  onClick={() => handleSend(q)}
                  className="px-4 py-2 text-sm bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-full border border-gray-200 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 消息列表 */}
        {messages.map((msg) => (
          <div key={msg.id}>
            {msg.role === 'user' ? (
              <div className="flex justify-end">
                <div className="max-w-[75%] bg-black text-white px-4 py-3 rounded-2xl rounded-br-md">
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                </div>
              </div>
            ) : (
              <div className="flex gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center mt-1">
                  <Icon name="auto_awesome" size={16} className="text-gray-600" />
                </div>
                <div className="flex-grow min-w-0">
                  {/* 文字内容 */}
                  <div className={`bg-gray-50 px-4 py-3 rounded-2xl rounded-tl-md inline-block max-w-[90%] ${msg.isError ? 'bg-red-50 border border-red-100' : ''}`}>
                    {msg.content ? (
                      <p className={`text-sm leading-relaxed whitespace-pre-wrap ${msg.isError ? 'text-red-600' : 'text-gray-800'}`}>
                        {msg.content}
                      </p>
                    ) : msg.isStreaming ? (
                      <div className="flex gap-1 py-1">
                        <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    ) : null}
                    {/* 重试按钮 */}
                    {msg.isError && (
                      <button
                        onClick={() => handleRetry(msg)}
                        className="mt-2 text-xs text-red-500 hover:text-red-700 flex items-center gap-1"
                      >
                        <Icon name="refresh" size={14} />
                        重试
                      </button>
                    )}
                  </div>

                  {/* 商品卡片 */}
                  {msg.products && msg.products.length > 0 && (
                    <div className="mt-3 overflow-x-auto pb-2">
                      <div className="flex gap-3" style={{ minWidth: 'min-content' }}>
                        {msg.products.map((product) => (
                          <Link
                            key={product.id}
                            to={`/product/${product.id}`}
                            className="flex-shrink-0 w-40 bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-md transition-shadow group"
                          >
                            <div className="w-full h-32 bg-gray-50 flex items-center justify-center p-2">
                              {product.image ? (
                                <img
                                  src={getImageUrl(product.image, { width: 300 })}
                                  alt={product.name}
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                <Icon name="image" size={32} className="text-gray-300" />
                              )}
                            </div>
                            <div className="p-3">
                              <p className="text-xs font-medium text-gray-800 line-clamp-2 mb-2 leading-tight">
                                {product.name}
                              </p>
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-bold text-red-600">
                                  ¥{product.price?.toFixed(2)}
                                </span>
                              </div>
                              <p className="text-xs text-gray-400 mt-1 group-hover:text-black transition-colors">
                                查看详情 →
                              </p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
        <div ref={chatEndRef} />
      </div>

      {/* 输入区域 */}
      <div className="fixed bottom-0 left-0 w-full bg-white border-t border-gray-100 py-4 px-6 z-40">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 bg-gray-50 rounded-2xl border border-gray-200 focus-within:border-gray-400 transition-colors px-4 py-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="输入您的采购需求..."
              disabled={loading}
              className="flex-grow bg-transparent text-sm text-gray-800 placeholder:text-gray-400 outline-none py-2"
            />
            <button
              onClick={() => handleSend()}
              disabled={loading || !input.trim()}
              className="flex-shrink-0 w-8 h-8 bg-black text-white rounded-full flex items-center justify-center disabled:opacity-30 hover:bg-gray-800 transition-colors"
            >
              <Icon name="arrow_upward" size={18} />
            </button>
          </div>
          <p className="text-center text-xs text-gray-400 mt-2">
            AI 导购可能会犯错，请核实重要商品信息
          </p>
        </div>
      </div>
    </main>
  );
};

export default AIGuidePage;
