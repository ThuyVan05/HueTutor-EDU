import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  MessageCircle,
  Send,
  Search,
  ExternalLink,
  BookOpen,
  ArrowLeft,
  Check,
  CheckCheck,
  Clock,
  Sparkles,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import TutorAvatar from '../components/TutorAvatar';
import StatusBadge from '../components/StatusBadge';
import VerifiedBadge from '../components/VerifiedBadge';

function formatShortTime(dateInput) {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const isSameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (isSameDay) {
    return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();

  if (isYesterday) return 'Hôm qua';

  return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}

function formatMessageTime(dateInput) {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

function getDateDividerLabel(dateInput) {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const isSameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();
  if (isSameDay) return 'Hôm nay';

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();
  if (isYesterday) return 'Hôm qua';

  return date.toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function getDateKey(dateInput) {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

export default function MessagesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedClassId = Number(searchParams.get('classId')) || null;

  const [conversations, setConversations] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [selectedClassId, setSelectedClassId] = useState(requestedClassId);
  const [mobileShowChat, setMobileShowChat] = useState(Boolean(requestedClassId));

  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const messagesContainerRef = useRef(null);
  const inputRef = useRef(null);
  const prevLastMsgIdRef = useRef(null);
  const prevSelectedClassRef = useRef(null);

  const scrollToBottom = useCallback((behavior = 'smooth') => {
    const el = messagesContainerRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior,
    });
  }, []);

  const fetchConversations = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoadingConversations(true);
      const res = await axiosClient.get('/messages/conversations');
      const list = res.data?.data?.conversations || [];
      setConversations(list);
      return list;
    } catch (err) {
      if (!silent) {
        toast.error(err.response?.data?.message || 'Không thể tải danh sách cuộc trò chuyện.');
      }
      return null;
    } finally {
      if (!silent) setLoadingConversations(false);
    }
  }, []);

  const fetchMessages = useCallback(
    async (classId, { silent = false } = {}) => {
      if (!classId) return;
      try {
        if (!silent) setLoadingMessages(true);
        const res = await axiosClient.get(`/messages/class/${classId}`);
        const fetchedMessages = res.data?.data?.messages || [];

        const container = messagesContainerRef.current;
        const isNearBottom =
          !container ||
          container.scrollHeight - container.scrollTop - container.clientHeight < 120;
        const nextLastId = fetchedMessages[fetchedMessages.length - 1]?.id || null;
        const classChanged = prevSelectedClassRef.current !== classId;
        const hasNewMessage = nextLastId !== prevLastMsgIdRef.current;

        setMessages(fetchedMessages);
        prevLastMsgIdRef.current = nextLastId;
        prevSelectedClassRef.current = classId;

        // Cập nhật ngay trạng thái unreadCount = 0 trên sidebar cho lớp đang mở
        setConversations((prev) =>
          prev.map((conv) =>
            conv.class_id === classId
              ? { ...conv, unread_count: 0, unreadCount: 0 }
              : conv
          )
        );
        window.dispatchEvent(new Event('messages-updated'));

        if (classChanged || (hasNewMessage && isNearBottom)) {
          requestAnimationFrame(() => {
            scrollToBottom(classChanged ? 'auto' : 'smooth');
          });
        }
      } catch (err) {
        if (!silent) {
          toast.error(err.response?.data?.message || 'Không thể tải lịch sử tin nhắn.');
        }
      } finally {
        if (!silent) setLoadingMessages(false);
      }
    },
    [scrollToBottom]
  );

  // Tải danh sách cuộc trò chuyện lần đầu
  useEffect(() => {
    let active = true;
    (async () => {
      const list = await fetchConversations({ silent: false });
      if (!active || !list) return;

      if (requestedClassId && list.some((c) => c.class_id === requestedClassId)) {
        setSelectedClassId(requestedClassId);
        setMobileShowChat(true);
      } else if (list.length > 0) {
        setSelectedClassId((prev) =>
          prev && list.some((c) => c.class_id === prev) ? prev : list[0].class_id
        );
      } else {
        setSelectedClassId(null);
      }
    })();

    return () => {
      active = false;
    };
  }, [fetchConversations, requestedClassId]);

  // Khi chọn một cuộc trò chuyện -> tải lịch sử tin nhắn + bật polling mỗi 3 giây
  useEffect(() => {
    if (!selectedClassId) {
      setMessages([]);
      return undefined;
    }

    fetchMessages(selectedClassId, { silent: false });

    const intervalId = setInterval(() => {
      fetchMessages(selectedClassId, { silent: true });
      fetchConversations({ silent: true });
    }, 3000);

    return () => clearInterval(intervalId);
  }, [selectedClassId, fetchMessages, fetchConversations]);

  // Nếu chưa chọn lớp nào nhưng đã mở trang Messages, vẫn làm mới danh sách mỗi 10 giây
  useEffect(() => {
    if (selectedClassId) return undefined;
    const intervalId = setInterval(() => {
      fetchConversations({ silent: true });
    }, 10000);
    return () => clearInterval(intervalId);
  }, [selectedClassId, fetchConversations]);

  const handleSelectConversation = (classId) => {
    setSelectedClassId(classId);
    setMobileShowChat(true);
    setSearchParams({ classId: String(classId) }, { replace: true });
    setTimeout(() => {
      inputRef.current?.focus();
    }, 80);
  };

  const handleSendMessage = async (e) => {
    e?.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || !selectedClassId || sending) return;

    try {
      setSending(true);
      const res = await axiosClient.post(`/messages/class/${selectedClassId}`, {
        content: trimmed,
      });
      const created = res.data?.data?.message;
      setDraft('');

      if (created) {
        setMessages((prev) => [...prev, created]);
        prevLastMsgIdRef.current = created.id;
        setConversations((prev) => {
          const updated = prev.map((conv) =>
            conv.class_id === selectedClassId
              ? {
                  ...conv,
                  last_message: {
                    id: created.id,
                    class_id: created.class_id,
                    sender_id: created.sender_id,
                    sender_name: created.sender?.full_name || user?.full_name || '',
                    content: created.content,
                    is_read: false,
                    created_at: created.created_at,
                  },
                  last_activity_at: created.created_at,
                  unread_count: 0,
                  unreadCount: 0,
                }
              : conv
          );
          return [...updated].sort(
            (a, b) => new Date(b.last_activity_at) - new Date(a.last_activity_at)
          );
        });
        window.dispatchEvent(new Event('messages-updated'));
        requestAnimationFrame(() => scrollToBottom('smooth'));
      } else {
        await fetchMessages(selectedClassId, { silent: true });
      }
      inputRef.current?.focus();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể gửi tin nhắn. Vui lòng thử lại.');
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const filteredConversations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((conv) => {
      const name = (conv.counterpart?.full_name || '').toLowerCase();
      const subject = (conv.subject || '').toLowerCase();
      const grade = (conv.grade_level || '').toLowerCase();
      return name.includes(q) || subject.includes(q) || grade.includes(q);
    });
  }, [conversations, searchTerm]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.class_id === selectedClassId) || null,
    [conversations, selectedClassId]
  );

  const totalUnread = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [conversations]
  );

  const getBadgeStatus = (conv) =>
    conv.status === 'TRIAL' && !conv.trial_confirmed ? 'TRIAL_UNCONFIRMED' : conv.status;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Page Title */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display flex items-center gap-2.5 text-2xl font-extrabold text-slate-900">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm">
              <MessageCircle className="h-5 w-5" />
            </span>
            <span>Tin nhắn lớp học</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Trao đổi trực tiếp lịch học, tài liệu và bài tập giữa Học sinh và Gia sư trong các lớp đã kết nối.
          </p>
        </div>

        {totalUnread > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-bold text-indigo-700">
            <span className="h-2 w-2 rounded-full bg-indigo-600" />
            {totalUnread} tin nhắn chưa đọc
          </span>
        )}
      </div>

      {/* Main 2-Column Chat Container */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-sm backdrop-blur-md">
        {loadingConversations ? (
          <div className="flex h-[540px] flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
            <p className="text-sm font-medium">Đang tải danh sách cuộc trò chuyện...</p>
          </div>
        ) : conversations.length === 0 ? (
          <div className="flex min-h-[460px] flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <MessageCircle className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Bạn chưa có lớp học nào được kết nối để nhắn tin.
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
              {user?.role === 'STUDENT'
                ? 'Hãy tìm gia sư sinh viên Đại học Huế phù hợp và đặt lịch học thử, hoặc duyệt gia sư ứng tuyển vào yêu cầu của bạn để mở khung trò chuyện trực tiếp.'
                : 'Khi Học sinh đặt lịch học thử với bạn hoặc duyệt đơn ứng tuyển lớp học, cuộc trò chuyện của lớp sẽ tự động hiển thị tại đây.'}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {user?.role === 'STUDENT' ? (
                <>
                  <Link to="/" className="btn-primary">
                    Tìm gia sư ngay
                  </Link>
                  <Link to="/student/requests" className="btn-secondary">
                    Tạo yêu cầu tìm gia sư
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/tutor/requests" className="btn-primary">
                    Khám phá lớp đang tìm gia sư
                  </Link>
                  <Link to="/tutor/classes" className="btn-secondary">
                    Xem lớp đang dạy
                  </Link>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="grid h-[calc(100vh-13.5rem)] min-h-[540px] max-h-[760px] grid-cols-1 lg:grid-cols-12">
            {/* LEFT COLUMN: Connected Classes List */}
            <aside
              className={`${
                mobileShowChat ? 'hidden lg:flex' : 'flex'
              } flex-col border-slate-200 bg-slate-50/50 lg:col-span-4 lg:border-r`}
            >
              {/* Search Header */}
              <div className="border-b border-slate-200/80 bg-white p-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Tìm theo tên hoặc môn học..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
                <p className="mt-2.5 text-xs font-medium text-slate-500">
                  {filteredConversations.length} lớp học đã kết nối
                </p>
              </div>

              {/* Conversations Scroll List */}
              <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
                {filteredConversations.length === 0 ? (
                  <div className="px-4 py-12 text-center text-sm text-slate-400">
                    Không tìm thấy cuộc trò chuyện phù hợp.
                  </div>
                ) : (
                  filteredConversations.map((conv) => {
                    const isActive = conv.class_id === selectedClassId;
                    const unread = conv.unreadCount || 0;
                    const lastMsg = conv.last_message;
                    const lastSentByMe = lastMsg && lastMsg.sender_id === user?.id;

                    return (
                      <button
                        key={conv.class_id}
                        type="button"
                        onClick={() => handleSelectConversation(conv.class_id)}
                        className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-all ${
                          isActive
                            ? 'border-l-4 border-l-indigo-600 bg-indigo-50/70'
                            : 'border-l-4 border-l-transparent bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="relative shrink-0 pt-0.5">
                          <TutorAvatar
                            avatarUrl={conv.counterpart?.avatar_url}
                            fullName={conv.counterpart?.full_name}
                            sizeClass="w-11 h-11"
                            textSizeClass="text-xs"
                          />
                          {unread > 0 && (
                            <span className="absolute -right-1 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                              {unread > 9 ? '9+' : unread}
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p
                              className={`truncate text-sm ${
                                unread > 0
                                  ? 'font-extrabold text-slate-950'
                                  : 'font-bold text-slate-900'
                              }`}
                            >
                              {conv.counterpart?.full_name}
                            </p>
                            <span className="shrink-0 text-[11px] font-medium text-slate-400">
                              {formatShortTime(conv.last_activity_at)}
                            </span>
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                              <BookOpen className="h-3 w-3 text-indigo-600" />
                              {conv.subject} • {conv.grade_level}
                            </span>
                            <StatusBadge status={getBadgeStatus(conv)} />
                          </div>

                          <p
                            className={`mt-1.5 line-clamp-1 text-xs ${
                              unread > 0
                                ? 'font-semibold text-slate-800'
                                : 'text-slate-500'
                            }`}
                          >
                            {lastMsg ? (
                              <>
                                {lastSentByMe && (
                                  <span className="font-semibold text-indigo-600">Bạn: </span>
                                )}
                                {lastMsg.content}
                              </>
                            ) : (
                              <span className="italic text-slate-400">
                                Chưa có tin nhắn. Bấm để bắt đầu trao đổi...
                              </span>
                            )}
                          </p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>

            {/* RIGHT COLUMN: Active Chat Room */}
            <section
              className={`${
                mobileShowChat ? 'flex' : 'hidden lg:flex'
              } min-h-0 flex-col bg-white lg:col-span-8`}
            >
              {!activeConversation ? (
                <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-slate-400">
                  <MessageCircle className="h-12 w-12 text-slate-300" />
                  <p className="mt-3 text-sm font-medium text-slate-500">
                    Chọn một lớp học bên trái để xem tin nhắn và trao đổi.
                  </p>
                </div>
              ) : (
                <>
                  {/* Chat Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/90 bg-white px-4 py-3.5 sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setMobileShowChat(false)}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
                        aria-label="Quay lại danh sách"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </button>

                      <TutorAvatar
                        avatarUrl={activeConversation.counterpart?.avatar_url}
                        fullName={activeConversation.counterpart?.full_name}
                        sizeClass="w-11 h-11"
                        textSizeClass="text-xs"
                      />

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="truncate text-base font-extrabold text-slate-900">
                            {activeConversation.counterpart?.full_name}
                          </h2>
                          {activeConversation.counterpart?.role === 'TUTOR' &&
                            activeConversation.counterpart?.verification_status === 'VERIFIED' && (
                              <VerifiedBadge status="VERIFIED" compact />
                            )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-semibold text-indigo-700">
                            Lớp {activeConversation.subject} ({activeConversation.grade_level})
                          </span>
                          <span>•</span>
                          <span className="truncate">{activeConversation.counterpart?.subtitle}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <StatusBadge status={getBadgeStatus(activeConversation)} />
                      <Link
                        to={`/classes/${activeConversation.class_id}`}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
                      >
                        <span>Xem chi tiết lớp</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Messages Feed */}
                  <div
                    ref={messagesContainerRef}
                    className="flex-1 space-y-4 overflow-y-auto bg-slate-50/70 px-4 py-5 sm:px-6"
                  >
                    {loadingMessages ? (
                      <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-400">
                        <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
                        <span className="text-xs font-medium">Đang tải lịch sử trò chuyện...</span>
                      </div>
                    ) : messages.length === 0 ? (
                      <div className="flex h-full flex-col items-center justify-center text-center">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                          <Sparkles className="h-6 w-6" />
                        </div>
                        <p className="mt-3 text-sm font-bold text-slate-800">
                          Bắt đầu cuộc trò chuyện cho lớp {activeConversation.subject}
                        </p>
                        <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
                          Hãy nhắn tin để thống nhất tài liệu cần chuẩn bị, bài tập về nhà hoặc trao đổi trước buổi học.
                        </p>
                      </div>
                    ) : (
                      messages.map((msg, idx) => {
                        const isMine = msg.sender_id === user?.id;
                        const prevMsg = idx > 0 ? messages[idx - 1] : null;
                        const showDateDivider =
                          !prevMsg || getDateKey(prevMsg.created_at) !== getDateKey(msg.created_at);
                        const isLastMine =
                          isMine &&
                          idx === messages.length - 1;

                        return (
                          <React.Fragment key={msg.id}>
                            {showDateDivider && (
                              <div className="flex justify-center py-1">
                                <span className="rounded-full border border-slate-200/80 bg-white px-3 py-1 text-[11px] font-semibold capitalize text-slate-500 shadow-sm">
                                  {getDateDividerLabel(msg.created_at)}
                                </span>
                              </div>
                            )}

                            <div
                              className={`flex items-end gap-2.5 ${
                                isMine ? 'justify-end' : 'justify-start'
                              }`}
                            >
                              {!isMine && (
                                <TutorAvatar
                                  avatarUrl={activeConversation.counterpart?.avatar_url}
                                  fullName={
                                    msg.sender?.full_name ||
                                    activeConversation.counterpart?.full_name
                                  }
                                  sizeClass="w-8 h-8"
                                  textSizeClass="text-[11px]"
                                />
                              )}

                              <div
                                className={`flex max-w-[78%] flex-col sm:max-w-[70%] ${
                                  isMine ? 'items-end' : 'items-start'
                                }`}
                              >
                                <div
                                  className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
                                    isMine
                                      ? 'rounded-br-md bg-indigo-600 text-white'
                                      : 'rounded-bl-md border border-slate-200/80 bg-slate-100 text-slate-800'
                                  }`}
                                >
                                  {msg.content}
                                </div>
                                <div className="mt-1 flex items-center gap-1.5 px-1 text-[11px] text-slate-400">
                                  <Clock className="h-3 w-3" />
                                  <span>{formatMessageTime(msg.created_at)}</span>
                                  {isLastMine && (
                                    <span className="inline-flex items-center gap-0.5 font-medium text-indigo-500">
                                      {msg.is_read ? (
                                        <>
                                          <CheckCheck className="h-3.5 w-3.5" />
                                          <span>Đã xem</span>
                                        </>
                                      ) : (
                                        <>
                                          <Check className="h-3.5 w-3.5" />
                                          <span>Đã gửi</span>
                                        </>
                                      )}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </React.Fragment>
                        );
                      })
                    )}
                  </div>

                  {/* Message Composer */}
                  <form
                    onSubmit={handleSendMessage}
                    className="border-t border-slate-200/90 bg-white px-4 py-3.5 sm:px-6"
                  >
                    <div className="flex items-end gap-2.5">
                      <textarea
                        ref={inputRef}
                        rows={1}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={`Nhắn tin cho ${activeConversation.counterpart?.full_name}... (Enter để gửi)`}
                        maxLength={2000}
                        className="max-h-28 min-h-[44px] flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                      />
                      <button
                        type="submit"
                        disabled={!draft.trim() || sending}
                        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {sending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                        <span className="hidden sm:inline">Gửi</span>
                      </button>
                    </div>
                  </form>
                </>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
