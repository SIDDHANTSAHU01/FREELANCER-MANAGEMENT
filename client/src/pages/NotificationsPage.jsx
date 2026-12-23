import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function NotificationsPage() {
  const { setUnreadNotifications } = useAuth();
  const [notifications, setNotifications] = useState([]);

  const load = async () => {
    const { data } = await api.get("/notifications");
    setNotifications(data.notifications || []);
    setUnreadNotifications(data.unreadCount || 0);
  };

  useEffect(() => {
    load();
  }, []);

  const markAll = async () => {
    await api.patch("/notifications/read-all");
    load();
  };

  const markOne = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    load();
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
        <button
          onClick={markAll}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <CheckCheck className="h-4 w-4 text-indigo-600" /> Mark All Read
        </button>
      </div>

      <div className="space-y-3">
        {notifications.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
            <Bell className="mx-auto mb-2 h-8 w-8 text-slate-300" />
            All caught up!
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n._id}
              className={`flex items-center justify-between rounded-2xl border p-4 ${
                n.isRead ? "border-slate-200 bg-white" : "border-indigo-200 bg-indigo-50/60"
              }`}
            >
              <div>
                <p className="text-sm font-bold text-slate-900">{n.title}</p>
                <p className="text-sm text-slate-600">{n.message}</p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to={n.link || "/dashboard"}
                  onClick={() => !n.isRead && markOne(n._id)}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Open
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
