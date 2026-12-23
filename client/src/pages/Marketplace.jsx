import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, DollarSign, Clock, Users, BadgeCheck, PlusCircle } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const CATEGORIES = [
  "all",
  "Full-Stack Web",
  "AI & Data",
  "Mobile Apps",
  "UI/UX Design",
  "Cloud & DevOps",
  "API & Backend",
];

export default function Marketplace() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/projects", {
        params: { status: "open", category, search: search || undefined },
      });
      setProjects(data.projects || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [category]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchProjects();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Project Marketplace</h1>
          <p className="text-sm text-slate-500">
            Browse verified client briefs, submit proposals, and launch live workspaces.
          </p>
        </div>
        {(user?.role === "client" || user?.role === "admin") && (
          <Link
            to="/projects/new"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <PlusCircle className="h-4 w-4" />
            Post New Project
          </Link>
        )}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                category === cat
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {cat === "all" ? "All Categories" : cat}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search skills or title..."
              className="rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">
            Filter
          </button>
        </form>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          No open projects match your current filters.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {projects.map((p) => (
            <div
              key={p._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-indigo-300 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                    {p.category}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-slate-500">
                    <Users className="h-3.5 w-3.5" />
                    {p.proposalCount || 0} proposals
                  </span>
                </div>

                <Link
                  to={`/projects/${p._id}`}
                  className="mt-3 block text-lg font-bold text-slate-900 hover:text-indigo-600"
                >
                  {p.title}
                </Link>
                <p className="mt-2 line-clamp-3 text-sm text-slate-600">{p.description}</p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {(p.skillsRequired || []).map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
                <div className="flex items-center gap-4 text-slate-600">
                  <span className="flex items-center gap-1 font-semibold text-slate-900">
                    <DollarSign className="h-4 w-4 text-emerald-600" />
                    ${p.budget?.toLocaleString()}
                  </span>
                  <span className="flex items-center gap-1 text-xs">
                    <Clock className="h-3.5 w-3.5" />
                    {p.timelineDays}d
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1 text-xs text-slate-500">
                    {p.client?.name}
                    {p.client?.isVerified && <BadgeCheck className="h-3.5 w-3.5 text-indigo-600" />}
                  </span>
                  <Link
                    to={`/projects/${p._id}`}
                    className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    View Brief
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
