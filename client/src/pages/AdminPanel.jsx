import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import {
  ShieldCheck,
  Users,
  DollarSign,
  AlertOctagon,
  Radio,
  BadgeCheck,
  Ban,
  CheckCircle2,
  ScrollText,
} from "lucide-react";
import api from "../services/api";
import { getSocket } from "../services/socket";
import { AreaTrendChart, HorizontalBarList } from "../components/Charts";

export default function AdminPanel() {
  const [tab, setTab] = useState("overview");
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState(1);
  const [livePulses, setLivePulses] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAdminData = useCallback(async () => {
    try {
      const [anaRes, userRes, projRes, logRes] = await Promise.all([
        api.get("/analytics/admin"),
        api.get("/admin/users"),
        api.get("/admin/projects"),
        api.get("/admin/audit-logs"),
      ]);
      setAnalytics(anaRes.data);
      setOnlineUsers(anaRes.data.live?.onlineUsers || 1);
      setUsers(userRes.data.users || []);
      setProjects(projRes.data.projects || []);
      setAuditLogs(logRes.data.logs || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load admin console");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
    const socket = getSocket();
    if (!socket) return;

    const onPresence = (payload) => setOnlineUsers(payload.onlineUsers || 1);
    const onAudit = (entry) => setAuditLogs((prev) => [entry, ...prev].slice(0, 50));
    const onPulse = (pulse) => setLivePulses((prev) => [pulse, ...prev].slice(0, 6));
    const onRevenue = () => loadAdminData();

    socket.on("analytics:presence", onPresence);
    socket.on("analytics:audit", onAudit);
    socket.on("analytics:pulse", onPulse);
    socket.on("analytics:revenue", onRevenue);

    return () => {
      socket.off("analytics:presence", onPresence);
      socket.off("analytics:audit", onAudit);
      socket.off("analytics:pulse", onPulse);
      socket.off("analytics:revenue", onRevenue);
    };
  }, [loadAdminData]);

  const handleUpdateUser = async (userId, payload) => {
    try {
      const { data } = await api.patch(`/admin/users/${userId}`, payload);
      setUsers((prev) => prev.map((u) => (u._id === userId ? data.user : u)));
      toast.success("User governance updated");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update user");
    }
  };

  const handleModerateProject = async (projectId, payload) => {
    try {
      const { data } = await api.patch(`/admin/projects/${projectId}`, payload);
      setProjects((prev) => prev.map((p) => (p._id === projectId ? { ...p, ...data.project } : p)));
      toast.success("Project moderation updated");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not moderate project");
    }
  };

  if (loading) return <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />;

  const kpis = analytics?.kpis || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-900 p-6 text-white shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-emerald-400" />
            <h1 className="text-2xl font-bold">Admin Governance & Live Telemetry</h1>
          </div>
          <p className="mt-1 text-sm text-slate-300">
            Role-based access control, platform GMV analytics, dispute arbitration, and real-time audit logs.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5">
          <Radio className="h-4 w-4 animate-pulse text-emerald-400" />
          <div className="text-xs">
            <p className="font-semibold text-emerald-300">{onlineUsers} Live Connections</p>
            <p className="text-slate-400">WebSocket stream active</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "overview", label: "Platform Analytics" },
          { key: "users", label: `User Governance (${users.length})` },
          { key: "projects", label: `Project Moderation (${projects.length})` },
          { key: "audit", label: `Live Audit Stream (${auditLogs.length})` },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === t.key
                ? "bg-indigo-600 text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                <span>Platform GMV</span>
                <DollarSign className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-3 text-2xl font-extrabold text-slate-900">
                ${(kpis.totalGMV || 0).toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-emerald-700">
                ${(kpis.platformRevenue || 0).toLocaleString()} net platform fee (5%)
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                <span>Total Users</span>
                <Users className="h-4 w-4 text-indigo-600" />
              </div>
              <p className="mt-3 text-2xl font-extrabold text-slate-900">{kpis.totalUsers || 0}</p>
              <p className="mt-1 text-xs text-slate-500">
                {kpis.verifiedUsers || 0} verified • {kpis.suspendedUsers || 0} suspended
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                <span>Active Contracts</span>
                <CheckCircle2 className="h-4 w-4 text-sky-600" />
              </div>
              <p className="mt-3 text-2xl font-extrabold text-slate-900">{kpis.activeProjects || 0}</p>
              <p className="mt-1 text-xs text-slate-500">{kpis.totalProjects || 0} total projects</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                <span>Flagged / Disputed</span>
                <AlertOctagon className="h-4 w-4 text-rose-600" />
              </div>
              <p className="mt-3 text-2xl font-extrabold text-rose-600">{kpis.disputedProjects || 0}</p>
              <p className="mt-1 text-xs text-slate-500">Requires governance action</p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
              <h2 className="mb-1 text-base font-bold text-slate-900">
                6-Month GMV & Platform Fee Trend
              </h2>
              <p className="mb-4 text-xs text-slate-500">Gross Marketplace Volume vs 5% Platform Revenue</p>
              <AreaTrendChart
                data={analytics?.timeline || []}
                valueKey="gmv"
                secondaryKey="platformRevenue"
                label="GMV"
              />
            </div>

            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-base font-bold text-slate-900">Category Demand</h2>
                <HorizontalBarList
                  items={analytics?.categories || []}
                  labelKey="category"
                  valueKey="count"
                  suffix=" projects"
                />
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-3 text-base font-bold text-slate-900">Live Event Pulse</h2>
                {livePulses.length === 0 ? (
                  <p className="text-xs text-slate-500">Listening for real-time platform mutations...</p>
                ) : (
                  <div className="space-y-2">
                    {livePulses.map((p, idx) => (
                      <div key={idx} className="rounded-lg bg-indigo-50 p-2 text-xs text-indigo-900">
                        <span className="font-bold">{p.event}: </span>
                        {p.summary}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "users" && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                <th className="py-3">User</th>
                <th className="py-3">Role</th>
                <th className="py-3">Verified</th>
                <th className="py-3">Status</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="py-3">
                    <Link to={`/profile/${u._id}`} className="font-semibold text-slate-900 hover:text-indigo-600">
                      {u.name}
                    </Link>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="py-3">
                    <select
                      value={u.role}
                      onChange={(e) => handleUpdateUser(u._id, { role: e.target.value })}
                      className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold capitalize"
                    >
                      <option value="freelancer">freelancer</option>
                      <option value="client">client</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="py-3">
                    <button
                      onClick={() => handleUpdateUser(u._id, { isVerified: !u.isVerified })}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                        u.isVerified ? "bg-indigo-50 text-indigo-700" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      <BadgeCheck className="h-3.5 w-3.5" />
                      {u.isVerified ? "Verified" : "Unverified"}
                    </button>
                  </td>
                  <td className="py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
                        u.status === "active"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    <button
                      onClick={() =>
                        handleUpdateUser(u._id, {
                          status: u.status === "active" ? "suspended" : "active",
                        })
                      }
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        u.status === "active"
                          ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
                          : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      }`}
                    >
                      <Ban className="h-3.5 w-3.5" />
                      {u.status === "active" ? "Suspend" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "projects" && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                <th className="py-3">Project</th>
                <th className="py-3">Budget</th>
                <th className="py-3">Status</th>
                <th className="py-3">Moderation</th>
                <th className="py-3 text-right">Governance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {projects.map((p) => (
                <tr key={p._id}>
                  <td className="py-3">
                    <Link to={`/projects/${p._id}`} className="font-semibold text-indigo-700 hover:underline">
                      {p.title}
                    </Link>
                    <p className="text-xs text-slate-500">
                      Client: {p.client?.name} {p.disputeReason ? `• Dispute: ${p.disputeReason}` : ""}
                    </p>
                  </td>
                  <td className="py-3 font-semibold">${p.budget.toLocaleString()}</td>
                  <td className="py-3 capitalize">{p.status.replace("_", " ")}</td>
                  <td className="py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
                        p.moderationStatus === "approved"
                          ? "bg-emerald-50 text-emerald-700"
                          : p.moderationStatus === "flagged"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {p.moderationStatus}
                    </span>
                  </td>
                  <td className="py-3 text-right space-x-2">
                    <button
                      onClick={() =>
                        handleModerateProject(p._id, {
                          moderationStatus: "approved",
                          status: p.status === "disputed" ? "in_progress" : p.status,
                          resolutionNote: "",
                        })
                      }
                      className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      Approve / Resolve
                    </button>
                    <button
                      onClick={() => handleModerateProject(p._id, { moderationStatus: "removed", status: "cancelled" })}
                      className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "audit" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <ScrollText className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">Real-Time Security & Platform Audit Trail</h2>
          </div>
          <div className="space-y-3">
            {auditLogs.map((log) => (
              <div
                key={log._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm"
              >
                <div>
                  <span className="mr-2 rounded bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-800">
                    {log.action}
                  </span>
                  <span className="text-slate-800">{log.summary}</span>
                </div>
                <span className="text-xs text-slate-400">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
