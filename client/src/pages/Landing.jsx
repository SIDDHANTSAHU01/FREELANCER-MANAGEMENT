import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck, BarChart3, MessageSquare, FolderKanban, CreditCard } from "lucide-react";

export default function Landing() {
  const highlights = [
    {
      icon: BarChart3,
      title: "Real-Time Analytics",
      desc: "Track live revenue velocity, proposal win rates, task throughput, and active Socket.IO presence.",
    },
    {
      icon: ShieldCheck,
      title: "Role-Based Admin Panel",
      desc: "Verify accounts, resolve project disputes, moderate listings, and inspect live audit logs.",
    },
    {
      icon: FolderKanban,
      title: "Private Project Workspaces",
      desc: "Collaborate on a Kanban task board, upload deliverables, and chat with typing indicators.",
    },
    {
      icon: CreditCard,
      title: "Invoicing & Checkout",
      desc: "Generate milestone invoices with 5% platform fee accounting via Stripe or Demo Escrow.",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500 font-bold text-white">
            TB
          </div>
          <span className="text-xl font-bold tracking-tight">TalentBridge</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="rounded-lg px-4 py-2 text-sm font-medium text-slate-300 hover:text-white">
            Sign In
          </Link>
          <Link
            to="/signup"
            className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400"
          >
            Get Started
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 pb-20 pt-14">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
            MERN Stack • Socket.IO • RBAC • Real-Time Telemetry
          </span>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight sm:text-6xl">
            Where high-trust freelance teams{" "}
            <span className="bg-gradient-to-r from-indigo-400 to-emerald-400 bg-clip-text text-transparent">
              ship, bill, and scale.
            </span>
          </h1>
          <p className="mt-5 text-lg text-slate-300">
            An end-to-end freelance marketplace and project collaboration OS featuring real-time analytics,
            Kanban workspaces, WebSocket chat, automated invoicing, and an administrative governance console.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-400"
            >
              Launch Live Demo <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/signup"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-6 py-3.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-900"
            >
              Create Account
            </Link>
          </div>
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {highlights.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
                <Icon className="h-7 w-7 text-indigo-400" />
                <h3 className="mt-4 text-base font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-12 flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/40 px-6 py-4 text-sm text-slate-300">
          <MessageSquare className="h-5 w-5 text-emerald-400" />
          <span>
            Includes one-click demo accounts for <strong>Admin</strong>, <strong>Client</strong>, and{" "}
            <strong>Freelancer</strong> roles after running <code className="text-indigo-300">npm run seed</code>.
          </span>
        </div>
      </main>
    </div>
  );
}
