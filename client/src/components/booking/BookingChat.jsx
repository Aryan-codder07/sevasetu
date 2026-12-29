// ============================================================
// Booking Chat Component (components/booking/BookingChat.jsx)
// Real-time Socket.io chat box inside booking detail page with typing indicator.
// ============================================================

import React, { useEffect, useState, useRef } from 'react';
import { Send, MessageCircle } from 'lucide-react';
import { useSelector } from 'react-redux';
import api from '../../services/api';
import { getSocket } from '../../services/socket';

export default function BookingChat({ bookingId }) {
  const { user } = useSelector((state) => state.auth);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [typingUser, setTypingUser] = useState('');
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef(null);
  const typingTimerRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    const loadHistory = async () => {
      try {
        const { data } = await api.get(`/chat/${bookingId}`);
        if (mounted) setMessages(data.messages || []);
      } catch {
        // silent
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadHistory();

    const socket = getSocket();
    if (socket) {
      socket.emit('join_booking', { bookingId });

      const onMsg = (msg) => {
        if (msg.bookingId === bookingId) {
          setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
        }
      };

      const onTyping = (data) => {
        if (data.userId !== user?._id) {
          setTypingUser(data.isTyping ? data.name : '');
        }
      };

      socket.on('new_message', onMsg);
      socket.on('user_typing', onTyping);

      return () => {
        mounted = false;
        socket.emit('leave_booking', { bookingId });
        socket.off('new_message', onMsg);
        socket.off('user_typing', onTyping);
      };
    }

    return () => {
      mounted = false;
    };
  }, [bookingId, user?._id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUser]);

  const handleSend = (e) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean) return;

    const socket = getSocket();
    if (!socket) return;

    socket.emit('send_message', { bookingId, text: clean }, (ack) => {
      if (ack?.ok && ack.message) {
        setMessages((prev) =>
          prev.some((m) => m._id === ack.message._id) ? prev : [...prev, ack.message]
        );
      }
    });
    socket.emit('typing', { bookingId, isTyping: false });
    setText('');
  };

  const handleChange = (e) => {
    setText(e.target.value);
    const socket = getSocket();
    if (!socket) return;
    socket.emit('typing', { bookingId, isTyping: true });
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socket.emit('typing', { bookingId, isTyping: false });
    }, 1500);
  };

  return (
    <div className="card flex h-[410px] flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <MessageCircle className="h-4 w-4 text-brand-700" /> In-App Chat
        </h3>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600">
          <span className="h-2 w-2 rounded-full bg-emerald-500" /> Real-time
        </span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {loading ? (
          <p className="py-10 text-center text-xs text-slate-400">Loading messages...</p>
        ) : messages.length === 0 ? (
          <p className="py-10 text-center text-xs text-slate-400">
            No messages yet. Say hello or share arrival instructions!
          </p>
        ) : (
          messages.map((m) => {
            const mine = m.senderId === user?._id;
            return (
              <div key={m._id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                <span className="mb-0.5 text-[10px] font-semibold text-slate-400">
                  {mine ? 'You' : `${m.senderName} (${m.senderRole})`}
                </span>
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-sm ${
                    mine
                      ? 'rounded-tr-sm bg-brand-700 text-white'
                      : 'rounded-tl-sm bg-slate-100 text-slate-800'
                  }`}
                >
                  <p className="break-words">{m.text}</p>
                </div>
                <span className="mt-0.5 text-[10px] text-slate-400">
                  {new Date(m.createdAt).toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            );
          })
        )}
        {typingUser && (
          <p className="text-xs italic text-slate-400">{typingUser} is typing...</p>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-slate-100 p-3">
        <input
          type="text"
          value={text}
          onChange={handleChange}
          placeholder="Type a message..."
          className="input-field flex-1 py-2"
          maxLength={1000}
        />
        <button type="submit" disabled={!text.trim()} className="btn-primary px-4 py-2">
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
