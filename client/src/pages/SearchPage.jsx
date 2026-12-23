import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../services/api";

export default function SearchPage() {
  const [params] = useSearchParams();
  const q = params.get("q") || "";
  const [results, setResults] = useState({ users: [], projects: [], posts: [] });

  useEffect(() => {
    if (q) {
      api.get("/search", { params: { q } }).then(({ data }) => setResults(data));
    }
  }, [q]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Search Results for "{q}"</h1>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">Projects ({results.projects.length})</h2>
          <div className="mt-3 space-y-3">
            {results.projects.map((p) => (
              <Link
                key={p._id}
                to={`/projects/${p._id}`}
                className="block rounded-xl border border-slate-100 p-3 hover:bg-slate-50"
              >
                <p className="font-semibold text-indigo-700">{p.title}</p>
                <p className="text-xs text-slate-500">${p.budget} • {p.category}</p>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">Talent & Clients ({results.users.length})</h2>
          <div className="mt-3 space-y-3">
            {results.users.map((u) => (
              <Link
                key={u._id}
                to={`/profile/${u._id}`}
                className="block rounded-xl border border-slate-100 p-3 hover:bg-slate-50"
              >
                <p className="font-semibold text-slate-900">{u.name}</p>
                <p className="text-xs text-slate-500">{u.headline} ({u.role})</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
