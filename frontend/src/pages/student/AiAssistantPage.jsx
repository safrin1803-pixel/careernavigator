import { useState } from 'react';
import { Bot, Send, Trash2, User } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Badge, Button, Card } from '../../components/ui';

const SUGGESTED_QUESTIONS = [
  'What skills should I prioritize for my top recommended career?',
  'How can I improve my resume bullet points without exaggerating?',
  'How should I prepare for technical and behavioral interviews?',
  'How do I explore colleges and compare annual fees?',
];

export function AiAssistantPage() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hello! I am the CareerNavigator AI Assistant. Ask me about career guidance, skill gaps, learning roadmaps, resume improvement, interview preparation, or job descriptions.',
      mode: 'ready',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const sendMessage = async (textToSend) => {
    const text = (textToSend ?? input).trim();
    if (!text || loading) return;

    const nextHistory = [...messages, { role: 'user', content: text }];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await api.post('/assistant/chat', {
        message: text,
        history: nextHistory.map((m) => ({ role: m.role, content: m.content })),
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.data.reply,
          mode: res.data.mode,
          note: res.data.note,
        },
      ]);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout
      title="CareerNavigator AI Assistant"
      subtitle="Profile-aware career mentoring, resume feedback, and interview preparation"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="flex h-[70vh] flex-col lg:col-span-8" padding="p-0">
          <div className="flex items-center justify-between border-b border-[#E6D6FF] px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-[#7027C8]" />
              <span className="font-heading text-sm font-bold text-[#25213A]">
                CareerNavigator AI Assistant
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMessages(messages.slice(0, 1))}
            >
              <Trash2 className="h-4 w-4" /> Clear Chat
            </Button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.role === 'assistant' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E6D6FF] text-[#7027C8]">
                    <Bot className="h-4 w-4" />
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#7027C8] text-white'
                      : 'border border-[#E6D6FF] bg-[#F8F7FC] text-[#25213A]'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.content}</p>
                  {m.note && (
                    <p className="mt-2 border-t border-[#E6D6FF] pt-1.5 text-[10px] text-[#77738A]">
                      {m.note}
                    </p>
                  )}
                </div>
                {m.role === 'user' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#452078] text-white">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-[#77738A]">
                <Bot className="h-4 w-4 animate-pulse text-[#7027C8]" /> Thinking...
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex gap-2 border-t border-[#E6D6FF] p-4"
          >
            <input
              className="input-field flex-1"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about career paths, skills, interviews, or resumes..."
            />
            <Button type="submit" loading={loading}>
              <Send className="h-4 w-4" /> Send
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-4">
          <h3 className="font-heading text-sm font-bold text-[#25213A]">Suggested Questions</h3>
          <div className="mt-3 space-y-2">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="w-full rounded-xl border border-[#E6D6FF] bg-[#F8F7FC] p-3 text-left text-xs font-medium text-[#452078] hover:bg-[#E6D6FF]/50"
              >
                {q}
              </button>
            ))}
          </div>
          <div className="mt-5 rounded-xl border border-[#E6D6FF] bg-white p-3.5 text-[11px] text-[#77738A]">
            <Badge className="mb-2">Transparency</Badge>
            <p>
              The assistant distinguishes career suggestions from verified facts and will not invent
              college placements or live job listings.
            </p>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
