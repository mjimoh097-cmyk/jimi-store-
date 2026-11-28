import { useState, useRef, useEffect, FormEvent } from 'react';
import { Bot, MessageSquare, Send, Sparkles, X, User } from 'lucide-react';
import { FashionProduct } from '../types';

interface AiConciergeModalProps {
  open: boolean;
  onClose: () => void;
  products: FashionProduct[];
  onSelectProduct: (product: FashionProduct) => void;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export function AiConciergeModal({
  open,
  onClose,
  products,
  onSelectProduct,
}: AiConciergeModalProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Hello. I am your JIMI AI Style Concierge. Ask me for personalized garment recommendations, sizing advice, color pairings, or gift suggestions from our 280gsm collection.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, messages]);

  if (!open) return null;

  const catalogSummary = products
    .map(
      (p) =>
        `- ${p.name} (${p.category}, ${p.collection}): ${p.description} Colors: ${p.colors
          .map((c) => c.label)
          .join(', ')}. Sizes: ${p.sizes.join(', ')}.`
    )
    .join('\n');

  const handleSend = async (e?: FormEvent, customPrompt?: string) => {
    if (e) e.preventDefault();
    const textToSend = customPrompt || input;
    if (!textToSend.trim() || loading) return;

    const userMsg = textToSend.trim();
    if (!customPrompt) setInput('');
    const newMessages: ChatMessage[] = [...messages, { role: 'user', content: userMsg }];
    setMessages(newMessages);
    setLoading(true);

    try {
      const res = await fetch('/api/jimi-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg,
          catalogSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to get response');
      }
      setMessages([...newMessages, { role: 'assistant', content: data.reply }]);
    } catch (err: any) {
      setMessages([
        ...newMessages,
        {
          role: 'assistant',
          content:
            err?.message ||
            'I am currently experiencing connection issues. Please explore our gallery or contact studio directly.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-title"
        onClick={(e) => e.stopPropagation()}
        className="flex h-[85vh] w-full max-w-2xl flex-col rounded-sm border border-ink/15 bg-canvas shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-ink/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xs bg-ink text-canvas">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 id="ai-title" className="font-display text-base font-bold text-ink">
                JIMI AI Style Concierge
              </h2>
              <p className="text-[11px] text-muted">Powered by Jimoh Inspires Intelligence</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI assistant"
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-sm border border-ink/15 text-ink hover:border-ink hover:bg-surface cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Quick Prompts */}
        <div className="flex flex-wrap gap-1.5 border-b border-ink/10 bg-surface px-6 py-3">
          <button
            type="button"
            onClick={() => void handleSend(undefined, 'What is your recommendation for an everyday oversized tee?')}
            className="rounded-xs border border-ink/15 bg-canvas px-3 py-1 text-[11px] font-medium text-ink hover:border-ink cursor-pointer"
          >
            ✨ Everyday Oversized Tee?
          </button>
          <button
            type="button"
            onClick={() => void handleSend(undefined, 'How should I choose my size for a relaxed drape?')}
            className="rounded-xs border border-ink/15 bg-canvas px-3 py-1 text-[11px] font-medium text-ink hover:border-ink cursor-pointer"
          >
            📏 Sizing Advice
          </button>
          <button
            type="button"
            onClick={() => void handleSend(undefined, 'Suggest a gift outfit in Espresso Brown or Sand.')}
            className="rounded-xs border border-ink/15 bg-canvas px-3 py-1 text-[11px] font-medium text-ink hover:border-ink cursor-pointer"
          >
            🎁 Gift Outfit Suggestion
          </button>
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex gap-3 ${
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {msg.role === 'assistant' && (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xs bg-ink text-canvas">
                  <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-sm p-4 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-ink text-canvas'
                    : 'border border-ink/10 bg-surface text-ink'
                }`}
              >
                <p className="whitespace-pre-line">{msg.content}</p>
              </div>
              {msg.role === 'user' && (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xs border border-ink/20 bg-canvas text-ink">
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-3">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xs bg-ink text-canvas">
                <Bot className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <div className="rounded-sm border border-ink/10 bg-surface p-3 text-xs text-muted animate-pulse">
                JIMI AI is curating styling recommendations...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Form */}
        <form onSubmit={(e) => void handleSend(e)} className="border-t border-ink/15 bg-surface p-4 sm:p-5">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about styling, colors, fabric weights, or gift recommendations..."
              className="min-h-[46px] flex-1 rounded-sm border border-ink/20 bg-canvas px-4 py-2 text-xs text-ink focus:border-ink focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="inline-flex min-h-[46px] min-w-[46px] items-center justify-center rounded-sm bg-ink text-canvas hover:bg-ink/85 disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
