import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Icon } from '../../components/ui/Icon';
import { Header } from '../../components/layout/Header';
import { getImageUrl } from '../../utils/image';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { clearAuthStorage } from '../../services/api';

interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  salesCount?: number;
  categoryName?: string;
  unit?: string;
  minOrder?: number;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  products?: Product[];
  isStreaming?: boolean;
  isError?: boolean;
}

interface AiConfig {
  avatar: string;
  suggestedQuestions: string[];
  maxRounds: number;
}

const STORAGE_KEY = 'aura_ai_chat_history';
const DEFAULT_QUESTIONS = [
  '有什么办公用品推荐？',
  '200元以内的礼品',
  '帮我找一些清洁用品',
  '有哪些电子设备？',
];

function loadChatHistory(): Message[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Message[];
    return parsed.filter((m) => !m.isStreaming).slice(-50);
  } catch {
    return [];
  }
}

function saveChatHistory(messages: Message[]) {
  try {
    const toSave = messages.filter((m) => !m.isStreaming && m.content).slice(-50);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
}

const MarkdownContent: React.FC<{ content: string }> = React.memo(({ content }) => (
  <ReactMarkdown
    remarkPlugins={[remarkGfm]}
    components={{
      p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
      ul: ({ children }) => <ul className="list-disc pl-4 mb-2 space-y-1">{children}</ul>,
      ol: ({ children }) => <ol className="list-decimal pl-4 mb-2 space-y-1">{children}</ol>,
      li: ({ children }) => <li className="text-sm">{children}</li>,
      strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
      em: ({ children }) => <em className="italic">{children}</em>,
      code: ({ children, className }) => {
        const isBlock = className?.includes('language-');
        if (isBlock) {
          return (
            <pre className="bg-gray-800 text-gray-100 rounded-lg p-3 my-2 overflow-x-auto text-xs">
              <code>{children}</code>
            </pre>
          );
        }
        return (
          <code className="bg-gray-200 text-gray-800 px-1.5 py-0.5 rounded text-xs font-mono">
            {children}
          </code>
        );
      },
      a: ({ href, children }) => (
        <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
          {children}
        </a>
      ),
      h1: ({ children }) => <h1 className="text-base font-bold mb-2">{children}</h1>,
      h2: ({ children }) => <h2 className="text-sm font-bold mb-1.5">{children}</h2>,
      h3: ({ children }) => <h3 className="text-sm font-semibold mb-1">{children}</h3>,
      table: ({ children }) => (
        <div className="overflow-x-auto my-2">
          <table className="text-xs border-collapse border border-gray-200 w-full">{children}</table>
        </div>
      ),
      th: ({ children }) => (
        <th className="border border-gray-200 bg-gray-50 px-2 py-1 text-left font-medium">{children}</th>
      ),
      td: ({ children }) => (
        <td className="border border-gray-200 px-2 py-1">{children}</td>
      ),
    }}
  >
    {content}
  </ReactMarkdown>
));
MarkdownContent.displayName = 'MarkdownContent';

// 登录失效：清除登录态并跳转登录页
function handleUnauthorized() {
  clearAuthStorage();
  window.location.href = '/login?expired=1';
}

const AIGuidePage: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>(loadChatHistory);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [serviceUnavailable, setServiceUnavailable] = useState(false);
  const [config, setConfig] = useState<AiConfig | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const shouldAutoScroll = useRef(true);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const token = localStorage.getItem('aura_token');
        const resp = await fetch('/api/client/ai/config', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (resp.status === 401) {
          handleUnauthorized();
          return;
        }
        if (resp.status === 503) {
          setServiceUnavailable(true);
          return;
        }
        if (resp.ok) {
          const data = await resp.json();
          setConfig(data.data);
        }
      } catch {
        // silent
      }
    };
    fetchConfig();
  }, []);

  useEffect(() => {
    saveChatHistory(messages);
  }, [messages]);

  const handleScroll = useCallback(() => {
    const container = chatContainerRef.current;
    if (!container) return;
    const { scrollTop, scrollHeight, clientHeight } = container;
    shouldAutoScroll.current = scrollHeight - scrollTop - clientHeight < 100;
  }, []);

  const scrollToBottom = useCallback((force?: boolean) => {
    if (force || shouldAutoScroll.current) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleAbort = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
      setLoading(false);
      setMessages((prev) =>
        prev.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m))
      );
    }
  }, []);

  const handleClear = useCallback(() => {
    if (loading) handleAbort();
    setMessages([]);
    localStorage.removeItem(STORAGE_KEY);
  }, [loading, handleAbort]);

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
    shouldAutoScroll.current = true;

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
        let errorMsg = errorData.message || '请求失败';

        if (response.status === 401) {
          handleUnauthorized();
          return;
        }
        if (response.status === 503) {
          setServiceUnavailable(true);
          return;
        }
        if (response.status === 429) {
          errorMsg = errorData.message?.includes('对话轮数')
            ? errorData.message
            : '您的提问太快了，请喝杯茶休息一下再来 ☕';
        }
        throw new Error(errorMsg);
      }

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
              // ignore
            }
            eventType = '';
          }
        }
      }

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

  const handleRetry = (msg: Message) => {
    const idx = messages.findIndex((m) => m.id === msg.id);
    if (idx > 0) {
      const userMsg = messages[idx - 1];
      if (userMsg.role === 'user') {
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

  const quickQuestions = config?.suggestedQuestions?.length
    ? config.suggestedQuestions
    : DEFAULT_QUESTIONS;

  // 服务未开启 - 正常文档流
  if (serviceUnavailable) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-6">
        <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-6">
          <Icon name="smart_toy" size={40} className="text-gray-400" />
        </div>
        <h2 className="text-xl font-semibold text-gray-800 mb-2">AI 导购服务暂未开启</h2>
        <p className="text-gray-500 mb-6">管理员尚未启用 AI 导购功能，请稍后再试</p>
        <a
          href="/"
          className="inline-flex items-center gap-2 px-6 py-3 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors"
        >
          返回首页
        </a>
      </div>
    );
  }

  // 主布局 - 使用 h-[calc(100vh-XXpx)] 填满 MainLayout 剩余空间
  // 使用 100dvh 填满整个视口
  return (
    <div className="flex flex-col h-[100dvh]">
      <Header />
      <div className="flex flex-col flex-1 min-h-0">
      {/* 子标题栏 - AI 信息 + 清空按钮 */}
      <div className="flex-shrink-0 bg-white border-b border-gray-100 px-4 sm:px-6 py-2.5">
        <div className="flex items-center justify-between max-w-4xl mx-auto">
          <div className="flex items-center gap-3">
            {config?.avatar ? (
              <img
                src={getImageUrl(config.avatar, { width: 72 })}
                alt="AI"
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-black flex items-center justify-center">
                <Icon name="sparkles" size={16} className="text-white" />
              </div>
            )}
            <div>
              <h1 className="text-sm font-semibold text-gray-900">AI 智能导购</h1>
              <p className="text-xs text-gray-400">帮您找到合适的商品</p>
            </div>
          </div>
          {messages.length > 0 && (
            <button
              onClick={handleClear}
              className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1 px-2 py-1 rounded hover:bg-gray-50 transition-colors"
              title="清空对话"
            >
              <Icon name="delete" size={14} />
              <span className="hidden sm:inline">清空</span>
            </button>
          )}
        </div>
      </div>

      {/* 聊天区域 - 填满中间空间 */}
      <div
        ref={chatContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-5"
      >
        <div className="max-w-4xl mx-auto">
          {/* 欢迎状态 */}
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 sm:py-20">
              <div className="w-14 h-14 rounded-full bg-gray-50 flex items-center justify-center mb-4 overflow-hidden">
                {config?.avatar ? (
                  <img
                    src={getImageUrl(config.avatar, { width: 128 })}
                    alt="AI"
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <Icon name="sparkles" size={28} className="text-gray-700" />
                )}
              </div>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">您好，我是 AI 导购助手</h2>
              <p className="text-sm text-gray-500 mb-8 text-center max-w-sm">
                我可以帮您搜索商品、比较价格、推荐合适的产品
              </p>
              <div className="flex flex-wrap justify-center gap-2 max-w-lg">
                {quickQuestions.map((q) => (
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
            <div key={msg.id} className="mb-5 last:mb-0">
              {msg.role === 'user' ? (
                <div className="flex justify-end">
                  <div className="max-w-[80%] sm:max-w-[70%] bg-black text-white px-4 py-3 rounded-2xl rounded-br-md">
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              ) : (
                <div className="flex gap-3">
                  <div className="flex-shrink-0 w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center mt-1 overflow-hidden">
                    {config?.avatar ? (
                      <img
                        src={getImageUrl(config.avatar, { width: 64 })}
                        alt="AI"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Icon name="sparkles" size={14} className="text-gray-600" />
                    )}
                  </div>
                  <div className="flex-grow min-w-0 max-w-[85%] sm:max-w-[80%]">
                    <div
                      className={`px-4 py-3 rounded-2xl rounded-tl-md inline-block ${
                        msg.isError ? 'bg-red-50 border border-red-100' : 'bg-gray-50'
                      }`}
                    >
                      {msg.content ? (
                        <div
                          className={`text-sm leading-relaxed ${
                            msg.isError ? 'text-red-600' : 'text-gray-800'
                          }`}
                        >
                          {msg.isError ? (
                            <p className="whitespace-pre-wrap">{msg.content}</p>
                          ) : (
                            <MarkdownContent content={msg.content} />
                          )}
                        </div>
                      ) : msg.isStreaming ? (
                        <div className="flex gap-1 py-1">
                          <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                          <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                          <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                      ) : null}
                      {msg.isError && (
                        <button
                          onClick={() => handleRetry(msg)}
                          className="mt-2 text-xs text-red-500 hover:text-red-700 flex items-center gap-1"
                        >
                          <Icon name="autorenew" size={12} />
                          重试
                        </button>
                      )}
                    </div>

                    {/* 商品卡片 */}
                    {msg.products && msg.products.length > 0 && (
                      <div className="mt-3 overflow-x-auto pb-2 -mx-1 px-1">
                        <div className="flex gap-3" style={{ minWidth: 'min-content' }}>
                          {msg.products.map((product) => (
                            <a
                              key={product.id}
                              href={`/product/${product.id}`}
                              className="flex-shrink-0 w-36 bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-md transition-shadow group"
                            >
                              <div className="w-full h-28 bg-gray-50 flex items-center justify-center p-2">
                                {product.image ? (
                                  <img
                                    src={getImageUrl(product.image, { width: 300 })}
                                    alt={product.name}
                                    className="w-full h-full object-contain"
                                  />
                                ) : (
                                  <Icon name="image" size={28} className="text-gray-300" />
                                )}
                              </div>
                              <div className="p-2.5">
                                <p className="text-xs font-medium text-gray-800 line-clamp-2 mb-1.5 leading-tight">
                                  {product.name}
                                </p>
                                <span className="text-sm font-bold text-red-600">
                                  ¥{product.price?.toFixed(2)}/{product.unit || '件'}
                                </span>
                                {product.minOrder && product.minOrder > 1 && (
                                  <span className="text-[10px] text-gray-500 block mt-0.5">
                                    {product.minOrder}{product.unit || '件'}起订
                                  </span>
                                )}
                              </div>
                            </a>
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
      </div>

      {/* 输入区域 - 底部固定，移动端避开 TabBar */}
      <div className="flex-shrink-0 bg-white border-t border-gray-100 px-4 sm:px-6 py-3 pb-16 md:pb-3">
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
              className="flex-grow bg-transparent text-sm text-gray-800 placeholder:text-gray-400 outline-none py-1.5"
            />
            {loading ? (
              <button
                onClick={handleAbort}
                className="flex-shrink-0 w-8 h-8 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                title="停止生成"
              >
                <Icon name="circle-stop" size={16} />
              </button>
            ) : (
              <button
                onClick={() => handleSend()}
                disabled={!input.trim()}
                className="flex-shrink-0 w-8 h-8 bg-black text-white rounded-full flex items-center justify-center disabled:opacity-30 hover:bg-gray-800 transition-colors"
              >
                <Icon name="send" size={16} />
              </button>
            )}
          </div>
          <p className="text-center text-xs text-gray-400 mt-2">
            AI 导购可能会犯错，请核实重要商品信息
          </p>
        </div>
      </div>
      </div>
    </div>
  );
};

export default AIGuidePage;
