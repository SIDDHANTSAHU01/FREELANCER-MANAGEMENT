import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import api from "../services/api";
import { getSocket } from "../services/socket";
import { useAuth } from "../context/AuthContext";

export default function MessagesPage() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");

  useEffect(() => {
    api.get("/conversations").then(({ data }) => {
      const list = data.conversations || [];
      setConversations(list);
      if (list[0]) setActiveId(list[0]._id);
    });
  }, []);

  useEffect(() => {
    if (!activeId) return;
    api.get(`/conversations/${activeId}/messages`).then(({ data }) => {
      setMessages(data.messages || []);
    });
  }, [activeId]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onDirect = ({ conversationId, message }) => {
      if (conversationId === activeId) {
        setMessages((prev) => (prev.some((m) => m._id === message._id) ? prev : [...prev, message]));
      }
      setConversations((prev) =>
        prev.map((c) => (c._id === conversationId ? { ...c, lastMessage: message.content } : c))
      );
    };
    socket.on("direct:message", onDirect);
    return () => socket.off("direct:message", onDirect);
  }, [activeId]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !activeId) return;
    await api.post(`/conversations/${activeId}/messages`, { content: text });
    setText("");
  };

  const activeConvo = conversations.find((c) => c._id === activeId);
  const otherUser = activeConvo?.participants?.find((p) => p._id !== user._id);

  return (
    <div className="grid h-[600px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:grid-cols-3">
      <div className="border-r border-slate-200 bg-slate-50 p-4">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">Direct Messages</h2>
        <div className="space-y-2">
          {conversations.length === 0 ? (
            <p className="text-xs text-slate-500">Visit any user profile to start a conversation.</p>
          ) : (
            conversations.map((c) => {
              const peer = c.participants?.find((p) => p._id !== user._id);
              return (
                <button
                  key={c._id}
                  onClick={() => setActiveId(c._id)}
                  className={`w-full rounded-xl p-3 text-left transition ${
                    c._id === activeId ? "bg-indigo-600 text-white" : "bg-white hover:bg-slate-100"
                  }`}
                >
                  <p className="text-sm font-bold">{peer?.name || "Conversation"}</p>
                  <p className={`truncate text-xs ${c._id === activeId ? "text-indigo-100" : "text-slate-500"}`}>
                    {c.lastMessage || "No messages yet"}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="flex flex-col md:col-span-2">
        <div className="border-b border-slate-200 px-5 py-3">
          <p className="font-bold text-slate-900">{otherUser?.name || "Select a conversation"}</p>
          <p className="text-xs text-slate-500">{otherUser?.headline}</p>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {messages.map((m) => {
            const mine = m.sender?._id === user._id;
            return (
              <div key={m._id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-sm rounded-2xl px-4 py-2 text-sm ${
                    mine ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-800"
                  }`}
                >
                  {m.content}
                </div>
              </div>
            );
          })}
        </div>

        {activeId && (
          <form onSubmit={handleSend} className="flex gap-2 border-t border-slate-200 p-4">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type a direct message..."
              className="flex-1 rounded-xl border border-slate-300 px-4 py-2 text-sm outline-none focus:border-indigo-500"
            />
            <button className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">
              <Send className="h-4 w-4" /> Send
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
