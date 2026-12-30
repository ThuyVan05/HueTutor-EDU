import React, { useState, useRef, useEffect } from 'react';
import { Send, X, Sparkles, RotateCcw } from 'lucide-react';
import axiosClient from '../api/axiosClient';

const QUICK_REPLIES = [
  'Học phí gia sư tại Huế khoảng bao nhiêu?',
  'Làm sao để xác thực thẻ sinh viên?',
  'Quy trình đặt lịch học thử như thế nào?',
];

const WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  text: 'Xin chào! Mình là Trợ lý AI HueTutor EDU. Mình có thể tư vấn giúp bạn về gia sư sinh viên Đại học Huế cho học sinh THPT (Lớp 10, 11, 12), 5 nhóm môn học, học phí tham khảo tại Huế hoặc quy trình học thử & xác thực thẻ sinh viên nhé!',
};

function formatMessageText(rawText) {
  if (!rawText) return null;

  const lines = String(rawText).replace(/\r\n/g, '\n').split('\n');

  return lines.map((line, lineIdx) => {
    // Chuẩn hóa gạch đầu dòng markdown "* " hoặc "- " thành dấu chấm tròn "• " và bỏ tiêu đề ###
    const cleanedLine = line
      .replace(/^\s*#{1,6}\s+/, '')
      .replace(/^\s*[\*\-]\s+/, '• ');

    // Tách các cụm **in đậm** thành thẻ <strong>, đồng thời loại bỏ mọi dấu * thừa còn sót
    const parts = cleanedLine.split(/(\*\*[^*]+\*\*)/g);

    return (
      <React.Fragment key={lineIdx}>
        {parts.map((part, partIdx) => {
          if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            const inner = part.slice(2, -2).replace(/\*/g, '');
            return (
              <strong key={partIdx} className="font-semibold text-slate-900">
                {inner}
              </strong>
            );
          }
          return <React.Fragment key={partIdx}>{part.replace(/\*/g, '')}</React.Fragment>;
        })}
        {lineIdx < lines.length - 1 && '\n'}
      </React.Fragment>
    );
  });
}

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [isOpen, messages, isTyping]);

  const sendMessage = async (textToSend) => {
    const cleanText = String(textToSend ?? input).trim();
    if (!cleanText || isTyping) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: cleanText,
    };

    const historyForApi = messages
      .filter((m) => m.id !== 'welcome')
      .map((m) => ({
        role: m.role === 'user' ? 'user' : 'model',
        text: m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const res = await axiosClient.post('/chat', {
        message: cleanText,
        history: historyForApi,
      });

      const replyText =
        res.data?.data?.reply ||
        'Mình đang xử lý hơi chậm một chút, bạn vui lòng thử hỏi lại nhé!';

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          text: replyText,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: 'Hiện mình tạm mất kết nối với máy chủ HueTutor. Bạn kiểm tra lại server cổng 5000 và thử gửi lại câu hỏi nhé!',
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleResetChat = () => {
    setMessages([WELCOME_MESSAGE]);
    setInput('');
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {/* Chat Window */}
      {isOpen && (
        <div className="mb-3 flex h-[460px] w-80 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:w-96">
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3.5 text-white">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/80 bg-white p-0.5 shadow-sm">
                <img
                  src="/huetutor-mascot.png"
                  alt="Trợ lý AI HueTutor"
                  className="h-full w-full rounded-full object-contain"
                />
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-indigo-600" />
              </div>
              <div className="min-w-0 leading-tight">
                <div className="flex items-center gap-1.5 text-sm font-bold">
                  <span className="truncate">Trợ lý AI HueTutor</span>
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                </div>
                <p className="mt-0.5 truncate text-[11px] text-blue-100">
                  Trực tuyến • Tư vấn Gia sư ĐH Huế
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleResetChat}
                title="Làm mới cuộc trò chuyện"
                className="rounded-lg p-1.5 text-blue-100 transition hover:bg-white/15 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Thu gọn trợ lý AI"
                className="rounded-lg p-1.5 text-blue-100 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-indigo-100 bg-white p-0.5 shadow-sm">
                      <img
                        src="/huetutor-mascot.png"
                        alt="Trợ lý AI HueTutor"
                        className="h-full w-full object-contain"
                      />
                    </div>
                  )}
                  <div
                    className={`max-w-[82%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      isUser
                        ? 'rounded-br-sm bg-indigo-600 text-white shadow-sm'
                        : 'rounded-bl-sm border border-slate-200/80 bg-white text-slate-700 shadow-sm'
                    }`}
                  >
                    {isUser ? msg.text : formatMessageText(msg.text)}
                  </div>
                </div>
              );
            })}

            {/* Quick Reply Chips (shown on initial welcome state) */}
            {messages.length === 1 && !isTyping && (
              <div className="space-y-1.5 pl-9 pt-1">
                <p className="text-[11px] font-semibold text-slate-400">Câu hỏi gợi ý nhanh:</p>
                <div className="flex flex-col gap-1.5">
                  {QUICK_REPLIES.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="w-fit max-w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-left text-xs font-semibold text-indigo-700 shadow-sm transition hover:border-indigo-400 hover:bg-indigo-50"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex items-end gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-indigo-100 bg-white p-0.5 shadow-sm">
                  <img
                    src="/huetutor-mascot.png"
                    alt="Trợ lý AI HueTutor"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-500 shadow-sm">
                  <span className="flex gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500 [animation-delay:-0.3s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500 [animation-delay:-0.15s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500" />
                  </span>
                  <span>Đang trả lời...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <form
            onSubmit={handleSubmit}
            className="flex shrink-0 items-center gap-2 border-t border-slate-200 bg-white p-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isTyping}
              placeholder="Hỏi về gia sư ĐH Huế, học phí..."
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isTyping || !input.trim()}
              aria-label="Gửi tin nhắn"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-label={isOpen ? 'Đóng Trợ lý AI HueTutor' : 'Mở Trợ lý AI HueTutor'}
        className={`group relative flex items-center justify-center rounded-full transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-4 focus:ring-indigo-300 ${
          isOpen
            ? 'h-14 w-14 bg-indigo-600 text-white shadow-lg shadow-indigo-600/35 hover:bg-indigo-700'
            : 'h-16 w-16 border-2 border-white bg-gradient-to-br from-indigo-50 via-white to-blue-50 p-1 shadow-xl shadow-indigo-600/30 ring-2 ring-indigo-500/40 hover:ring-indigo-600'
        }`}
      >
        {isOpen ? (
          <X className="h-6 w-6" />
        ) : (
          <img
            src="/huetutor-mascot.png"
            alt="Trợ lý AI HueTutor"
            className="h-full w-full rounded-full object-contain"
          />
        )}

        {/* Online Green Status Dot */}
        {!isOpen && (
          <span className="absolute right-0.5 top-0.5 flex h-3.5 w-3.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-emerald-500 ring-2 ring-white" />
          </span>
        )}
      </button>
    </div>
  );
}
