import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  DollarSign,
  Briefcase,
  TrendingUp,
  Star,
  Activity,
  Clock,
  ArrowUpRight,
} from "lucide-react";
import api from "../services/api";
import { getSocket } from "../services/socket";
import { useAuth } from "../context/AuthContext";
import { AreaTrendChart, HorizontalBarList } from "../components/Charts";

export default function AnalyticsDashboard() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [anaRes, invRes] = await Promise.all([
        api.get("/analytics/me"),
        api.get("/billing/invoices/mine"),
      ]);
      setAnalytics(anaRes.data);
      setInvoices((invRes.data.invoices || []).slice(0, 5));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const socket = getSocket();
    if (!socket) return;

    const refresh = () => loadData();
    socket.on("notification:new", refresh);
    socket.on("workspace:invoicePaid", refresh);
    socket.on("workspace:taskUpdated", refresh);
    return () => {
      socket.off("notification:new", refresh);
      socket.off("workspace:invoicePaid", refresh);
      socket.off("workspace:taskUpdated", refresh);
    };
  }, [loadData]);

  if (loading) {
    return <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />;
  }

  const kpis = analytics?.kpis || {};
  const isFreelancer = user?.role === "freelancer";

  const cards = [
    {
      label: isFreelancer ? "Net Earnings (Paid)" : "Total Invested (Paid)",
      value: `$${(kpis.totalVolume || 0).toLocaleString()}`,
      sub: `$${(kpis.pendingVolume || 0).toLocaleString()} pending`,
      icon: DollarSign,
      color: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "Active Workspaces",
      value: kpis.activeProjects || 0,
      sub: `${kpis.completedProjects || 0} completed`,
      icon: Briefcase,
      color: "text-indigo-600 bg-indigo-50",
    },
    isFreelancer
      ? {
          label: "Proposal Win Rate",
          value: `${kpis.winRate || 0}%`,
          sub: `${kpis.proposalsSubmitted || 0} proposals sent`,
          icon: TrendingUp,
          color: "text-violet-600 bg-violet-50",
        }
      : {
          label: "Total Posted Briefs",
          value: kpis.totalProjects || 0,
          sub: "Across all categories",
          icon: TrendingUp,
          color: "text-violet-600 bg-violet-50",
        },
    {
      label: "Reputation Score",
      value: kpis.ratingAverage ? `${kpis.ratingAverage} ★` : "New",
      sub: `${analytics?.onlineUsers || 1} users online now`,
      icon: Star,
      color: "text-amber-600 bg-amber-50",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">Real-Time Analytics</h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              <Activity className="h-3.5 w-3.5 animate-pulse" /> Live Sync
            </span>
          </div>
          <p className="text-sm text-slate-500">
            Welcome back, {user?.name}. Live revenue, task velocity, and contract performance.
          </p>
        </div>

        <div className="flex gap-2">
          <Link
            to="/marketplace"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Browse Marketplace
          </Link>
          {user?.role === "admin" && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
            >
              Open Admin Console <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {c.label}
                </span>
                <div className={`rounded-xl p-2 ${c.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-extrabold text-slate-900">{c.value}</p>
              <p className="mt-1 text-xs text-slate-500">{c.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {isFreelancer ? "6-Month Gross vs Net Earnings" : "6-Month Project Spend"}
              </h2>
              <p className="text-xs text-slate-500">Aggregated from paid milestone invoices</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" /> Gross
              </span>
              {isFreelancer && (
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Net
                </span>
              )}
            </div>
          </div>
          <AreaTrendChart
            data={analytics?.revenueTimeline || []}
            valueKey="gross"
            secondaryKey={isFreelancer ? "net" : null}
            label="Gross"
          />
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-base font-bold text-slate-900">Kanban Task Velocity</h2>
            <HorizontalBarList
              items={analytics?.taskVelocity || []}
              labelKey="status"
              valueKey="count"
              suffix=" tasks"
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-base font-bold text-slate-900">Project Lifecycle</h2>
            <HorizontalBarList
              items={analytics?.statusBreakdown || []}
              labelKey="status"
              valueKey="count"
            />
          </div>
        </div>
      </div>

      {/* Recent Invoices */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Recent Billing Activity</h2>
          <Clock className="h-4 w-4 text-slate-400" />
        </div>
        {invoices.length === 0 ? (
          <p className="text-sm text-slate-500">No invoices recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                  <th className="py-2">Invoice</th>
                  <th className="py-2">Project</th>
                  <th className="py-2">Amount</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr key={inv._id}>
                    <td className="py-3 font-semibold text-slate-800">{inv.invoiceNumber}</td>
                    <td className="py-3 text-slate-600">
                      <Link to={`/projects/${inv.project?._id}`} className="hover:text-indigo-600">
                        {inv.project?.title || inv.title}
                      </Link>
                    </td>
                    <td className="py-3 font-semibold text-slate-900">${inv.amount.toLocaleString()}</td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
                          inv.status === "paid"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
