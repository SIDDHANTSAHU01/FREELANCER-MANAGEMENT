import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FolderKanban, ArrowRight } from "lucide-react";
import api from "../services/api";

const STATUS_BADGE = {
  open: "bg-sky-50 text-sky-700",
  in_progress: "bg-indigo-50 text-indigo-700",
  in_review: "bg-amber-50 text-amber-700",
  completed: "bg-emerald-50 text-emerald-700",
  disputed: "bg-rose-50 text-rose-700",
  cancelled: "bg-slate-100 text-slate-600",
};

export default function MyProjects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/projects/mine")
      .then(({ data }) => setProjects(data.projects || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Project Workspaces</h1>
        <p className="text-sm text-slate-500">
          Manage active contracts, Kanban sprints, deliverables, and milestone invoices.
        </p>
      </div>

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-slate-200" />
      ) : projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <FolderKanban className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-slate-600">No active workspaces yet.</p>
          <Link
            to="/marketplace"
            className="mt-3 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Explore Marketplace
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {projects.map((p) => (
            <div
              key={p._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">{p.category}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      STATUS_BADGE[p.status] || "bg-slate-100"
                    }`}
                  >
                    {p.status.replace("_", " ")}
                  </span>
                </div>
                <h2 className="mt-2 text-lg font-bold text-slate-900">{p.title}</h2>
                <p className="mt-1 line-clamp-2 text-sm text-slate-500">{p.description}</p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
                <div>
                  <span className="font-bold text-slate-900">${p.budget.toLocaleString()}</span>
                  <span className="ml-3 text-xs text-slate-500">
                    {p.freelancer ? `Freelancer: ${p.freelancer.name}` : "Awaiting proposal acceptance"}
                  </span>
                </div>
                <Link
                  to={`/projects/${p._id}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Open Workspace <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
