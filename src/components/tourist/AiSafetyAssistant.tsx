import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Globe,
  Languages,
  Send,
  Shield,
  Siren,
} from 'lucide-react';
import { useYatra } from '../../context/YatraContext';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

const QUICK_PROMPTS = [
  'What should I do if I enter a caution zone after dusk?',
  'Translate "I need police and medical help immediately" to Hindi.',
  'What are official tourist helpline numbers in Madhya Pradesh?',
  'Explain how my Safety Score is calculated.',
];

export const AiSafetyAssistant: React.FC = () => {
  const { language, currentCity, safetyScore, isEffectivelyOffline, setTouristView } = useYatra();

  const [mode, setMode] = useState<'chat' | 'translate'>('chat');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text:
        language === 'hi'
          ? 'नमस्ते! मैं YatraRakshak सुरक्षा सहायक हूँ। आप यात्रा सुरक्षा सुझाव, अलर्ट स्पष्टीकरण, या आपातकालीन वाक्यांश अनुवाद पूछ सकते हैं। तत्काल खतरे में SOS बटन दबाएँ या 112 डायल करें।'
          : `Hello! I am the YatraRakshak AI Safety Assistant. Ask me about travel safety tips for ${currentCity}, understanding your geo-fence alerts, emergency helpline info, or emergency message translations. Note: I do not replace the SOS button.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  // Translator state
  const [translateInput, setTranslateInput] = useState('Please help me, I am a tourist and need to reach the nearest police station.');
  const [targetLang, setTargetLang] = useState('Hindi');
  const [translatedResult, setTranslatedResult] = useState<string | null>(null);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;
    setError(null);

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');

    if (isEffectivelyOffline) {
      setError('You are currently offline. AI Safety Assistant requires connectivity. Use Emergency SOS or dial 112 for urgent help.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/ai/safety-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          language,
          context: {
            destination: currentCity,
            zoneStatus: safetyScore.zoneStatus,
            zoneName: safetyScore.zoneName,
            safetyScore: safetyScore.score,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to reach AI Safety Assistant.');
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch {
      setError('Network error while contacting the AI safety service.');
    } finally {
      setLoading(false);
    }
  };

  const handleTranslate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!translateInput.trim() || loading) return;
    setError(null);

    if (isEffectivelyOffline) {
      setError('Live translation requires internet connectivity.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/ai/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: translateInput,
          targetLanguage: targetLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Translation failed.');
        return;
      }
      setTranslatedResult(data.translatedText);
    } catch {
      setError('Network error during translation.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-full flex flex-col bg-[#F8F5FA] pb-20 lg:pb-0">
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-[#E5E7EB] px-4 h-14 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={() => setTouristView('home')}
          aria-label="Back to Home"
          className="w-10 h-10 -ml-2 rounded-full hover:bg-[#F8F5FA] flex items-center justify-center text-[#171717]"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[16px] font-semibold text-[#171717]">AI Safety Assistant</h1>
        <button
          type="button"
          onClick={() => setTouristView('sos')}
          className="px-2.5 py-1.5 rounded-xl bg-[#EF4444] text-white text-xs font-bold inline-flex items-center gap-1"
        >
          <Siren className="w-3.5 h-3.5" />
          SOS
        </button>
      </header>

      <div className="max-w-2xl w-full mx-auto px-4 pt-3 flex-1 flex flex-col gap-3">
        {/* Safety Guardrail Notice */}
        <div className="rounded-xl bg-white border border-[#E5E7EB] px-3.5 py-2.5 flex items-start gap-2.5 text-[11px] text-[#6B7280]">
          <Shield className="w-4 h-4 text-[#58134B] shrink-0 mt-0.5" />
          <span>
            Informational guidance only. This assistant does not dispatch emergency responders or guarantee real-time street safety. In danger, always use <strong className="text-[#EF4444]">Emergency SOS</strong> or dial <strong className="text-[#171717]">112</strong>.
          </span>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 p-1 bg-white rounded-2xl border border-[#E5E7EB]">
          <button
            type="button"
            onClick={() => setMode('chat')}
            className={`py-2 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors ${
              mode === 'chat' ? 'bg-[#58134B] text-white' : 'text-[#6B7280]'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            Safety Chat
          </button>
          <button
            type="button"
            onClick={() => setMode('translate')}
            className={`py-2 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors ${
              mode === 'translate' ? 'bg-[#58134B] text-white' : 'text-[#6B7280]'
            }`}
          >
            <Languages className="w-3.5 h-3.5" />
            Emergency Translator
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-[#EF4444] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {mode === 'chat' ? (
          <>
            {/* Conversation Stream */}
            <div className="flex-1 bg-white rounded-2xl border border-[#E5E7EB] p-4 space-y-3 overflow-y-auto min-h-[300px] max-h-[55vh]">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-[#58134B] text-white rounded-br-sm'
                        : 'bg-[#F8F5FA] text-[#171717] border border-[#E5E7EB] rounded-bl-sm'
                    }`}
                  >
                    {m.text}
                  </div>
                  <span className="text-[10px] text-[#6B7280] mt-1 px-1 tabular-nums">
                    {m.timestamp}
                  </span>
                </div>
              ))}
              {loading && (
                <div className="text-xs text-[#6B7280] italic px-2">
                  Drafting safety guidance...
                </div>
              )}
            </div>

            {/* Quick Prompts */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendMessage(q)}
                  className="px-3 py-1.5 rounded-xl bg-white border border-[#E5E7EB] text-xs text-[#171717] hover:border-[#58134B] whitespace-nowrap shrink-0"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Message Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(input);
              }}
              className="flex items-center gap-2 pb-4"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a travel safety question or explain an alert..."
                className="flex-1 h-12 px-4 rounded-[14px] bg-white border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#58134B]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="w-12 h-12 rounded-[14px] bg-[#58134B] hover:bg-[#8B276F] text-white flex items-center justify-center disabled:opacity-50 shrink-0"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        ) : (
          <form onSubmit={(e) => void handleTranslate(e)} className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#6B7280] mb-1">
                Emergency or Safety Message
              </label>
              <textarea
                rows={3}
                value={translateInput}
                onChange={(e) => setTranslateInput(e.target.value)}
                className="w-full p-3 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#58134B]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B7280] mb-1">
                Target Language
              </label>
              <select
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                className="w-full h-11 px-3.5 rounded-[14px] border border-[#E5E7EB] text-sm bg-white"
              >
                {['Hindi', 'English', 'Marathi', 'Rajasthani', 'Nepali', 'Pahadi', 'Bengali', 'Tamil'].map(
                  (l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  )
                )}
              </select>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-[14px] bg-[#58134B] hover:bg-[#8B276F] text-white text-sm font-semibold disabled:opacity-50"
            >
              {loading ? 'Translating...' : `Translate to ${targetLang}`}
            </button>

            {translatedResult && (
              <div className="p-4 rounded-xl bg-[#F8F5FA] border border-[#58134B]/20 text-sm text-[#171717] whitespace-pre-wrap leading-relaxed">
                {translatedResult}
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
};
