import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../services/api";

const CATEGORIES = [
  "Full-Stack Web",
  "AI & Data",
  "Mobile Apps",
  "UI/UX Design",
  "Cloud & DevOps",
  "API & Backend",
];

export default function CreateProject() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "Full-Stack Web",
    skills: "",
    budget: 2500,
    timelineDays: 14,
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post("/projects", {
        title: form.title,
        description: form.description,
        category: form.category,
        skillsRequired: form.skills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        budget: Number(form.budget),
        timelineDays: Number(form.timelineDays),
      });
      toast.success("Project published to Marketplace!");
      navigate(`/projects/${data.project._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not create project");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold text-slate-900">Post a New Project</h1>
      <p className="mt-1 text-sm text-slate-500">
        Define scope, budget, and timeline to receive bids from vetted freelancers.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div>
          <label className="block text-sm font-medium text-slate-700">Project Title</label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="e.g. Build Real-Time Analytics & Stripe Portal"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-slate-700">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            >
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Budget (USD)</label>
            <input
              type="number"
              min={10}
              required
              value={form.budget}
              onChange={(e) => setForm((f) => ({ ...f, budget: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Timeline (Days)</label>
            <input
              type="number"
              min={1}
              required
              value={form.timelineDays}
              onChange={(e) => setForm((f) => ({ ...f, timelineDays: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">Required Skills (comma separated)</label>
          <input
            type="text"
            value={form.skills}
            onChange={(e) => setForm((f) => ({ ...f, skills: e.target.value }))}
            placeholder="React, Node.js, MongoDB, Socket.IO"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">Detailed Brief</label>
          <textarea
            rows={5}
            required
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="Outline deliverables, architecture expectations, and acceptance criteria..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {submitting ? "Publishing..." : "Publish Project"}
        </button>
      </form>
    </div>
  );
}
