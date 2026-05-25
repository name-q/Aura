import React, { useState } from 'react';
import { Icon } from '../../components/ui/Icon';
import api from '../../services/api';
import { getImageUrl } from '../../utils/image';

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  products?: Product[];
}

const AIGuidePage: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.post('/client/ai-guide', { message: userMessage.content });
      const data = res as { content?: string; products?: Product[] };
      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.content || '暂时无法为您推荐，请稍后再试。',
        products: data.products,
      };
      setMessages((prev) => [...prev, aiResponse]);
    } catch {
      const errorResponse: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '抱歉，服务暂时不可用，请稍后再试。',
      };
      setMessages((prev) => [...prev, errorResponse]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <main className="flex-grow flex flex-col items-center w-full max-w-4xl mx-auto px-6 py-stack-lg relative min-h-[calc(100vh-64px)]">
      {/* Chat Area */}
      <div className="w-full flex-grow flex flex-col justify-end gap-stack-md mb-stack-lg overflow-y-auto pb-48">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center flex-grow text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Icon name="smart_toy" size={32} className="text-primary" />
            </div>
            <h2 className="font-h3 text-h3 text-primary mb-2">AI 采购助手</h2>
            <p className="font-body-md text-body-md text-on-surface-variant max-w-md">
              告诉我您的采购需求，我会为您推荐合适的商品。
            </p>
          </div>
        )}
        {messages.map((msg) => (
          <div key={msg.id}>
            {msg.role === 'user' ? (
              <div className="flex flex-col items-end w-full">
                <div className="bg-surface-container-low px-6 py-4 rounded-xl rounded-tr-sm max-w-[80%] border border-surface-variant">
                  <p className="font-body-md text-body-md text-on-surface">{msg.content}</p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-start w-full gap-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center">
                    <Icon name="smart_toy" size={18} />
                  </div>
                  <span className="font-label-sm text-label-sm text-on-surface-variant">灵光助手</span>
                </div>
                <div className="bg-surface-container-lowest px-6 py-4 rounded-xl rounded-tl-sm w-full border border-surface-variant shadow-[0px_10px_30px_rgba(0,0,0,0.04)]">
                  <p className="font-body-md text-body-md text-on-surface mb-6">{msg.content}</p>
                  {/* Product Recommendations Grid */}
                  {msg.products && msg.products.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {msg.products.map((product) => (
                        <div
                          key={product.id}
                          className="group flex flex-col bg-surface-container-lowest border border-surface-variant rounded-lg overflow-hidden transition-all duration-300 hover:bg-surface hover:shadow-[0px_10px_30px_rgba(0,0,0,0.04)]"
                        >
                          <div className="w-full aspect-square bg-[#F5F5F5] relative p-4 flex items-center justify-center">
                            {product.image ? (
                              <img
                                alt={product.name}
                                className="w-full h-full object-contain mix-blend-multiply"
                                src={getImageUrl(product.image, { width: 400 })}
                              />
                            ) : (
                              <Icon name="image" size={64} className="text-outline" />
                            )}
                          </div>
                          <div className="p-5 flex flex-col flex-grow">
                            <h4 className="font-label-sm text-label-sm font-semibold mb-1 truncate">
                              {product.name}
                            </h4>
                            <p className="font-caption text-caption text-secondary mb-4 line-clamp-2">
                              {product.description}
                            </p>
                            <div className="flex items-center justify-between mt-auto">
                              <span className="font-h3 text-h3 font-bold">
                                ¥{product.price.toLocaleString()}
                              </span>
                              <button className="bg-primary text-on-primary font-label-sm text-label-sm px-4 py-2 rounded hover:opacity-90 transition-opacity flex items-center gap-2">
                                <Icon name="add_shopping_cart" size={16} />
                                加购
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center">
              <Icon name="smart_toy" size={18} />
            </div>
            <div className="bg-surface-container-lowest px-4 py-3 rounded-xl border border-surface-variant">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-on-surface-variant/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-on-surface-variant/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-on-surface-variant/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input Area (Fixed at bottom) */}
      <div className="fixed bottom-0 left-0 w-full bg-white/90 backdrop-blur-md border-t border-surface-variant py-6 px-6 z-40">
        <div className="max-w-4xl mx-auto flex items-center gap-4 relative">
          <button className="p-3 text-secondary hover:text-primary transition-colors">
            <Icon name="attach_file" />
          </button>
          <div className="flex-grow relative">
            <input
              className="w-full bg-surface-container-low border border-surface-variant focus:border-primary focus:ring-0 rounded-lg py-4 pl-4 pr-12 font-body-md text-body-md text-on-surface transition-colors placeholder:text-on-tertiary-container outline-none shadow-none"
              placeholder="输入您的采购需求，或告诉我想找什么样的商品..."
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <button
              onClick={handleSend}
              disabled={loading}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-primary text-on-primary rounded hover:opacity-90 transition-opacity flex items-center justify-center disabled:opacity-50"
            >
              <Icon name="arrow_upward" size={20} />
            </button>
          </div>
        </div>
        <div className="max-w-4xl mx-auto mt-3 text-center">
          <p className="font-caption text-caption text-on-tertiary-container">
            AI 导购可能会犯错，请核实重要商品信息。
          </p>
        </div>
      </div>
    </main>
  );
};

export default AIGuidePage;
