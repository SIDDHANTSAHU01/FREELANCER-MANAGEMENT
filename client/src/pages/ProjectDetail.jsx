import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { toast } from "react-toastify";
import {
  CheckCircle2,
  FileUp,
  Send,
  Kanban,
  Receipt,
  MessageSquare,
  Star,
  AlertTriangle,
  Trash2,
} from "lucide-react";
import api, { resolveAssetUrl } from "../services/api";
import { getSocket } from "../services/socket";
import { useAuth } from "../context/AuthContext";

const COLUMNS = [
  { key: "todo", label: "To Do" },
  { key: "in_progress", label: "In Progress" },
  { key: "review", label: "In Review" },
  { key: "done", label: "Done" },
];

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [tab, setTab] = useState("overview");
  const [project, setProject] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [deliverables, setDeliverables] = useState([]);
  const [messages, setMessages] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typingUser, setTypingUser] = useState("");

  // Forms
  const [bidForm, setBidForm] = useState({ bidAmount: "", deliveryDays: 14, coverLetter: "" });
  const [taskForm, setTaskForm] = useState({ title: "", priority: "medium" });
  const [delivForm, setDelivForm] = useState({ title: "", notes: "", file: null });
  const [chatText, setChatText] = useState("");
  const [invoiceForm, setInvoiceForm] = useState({ title: "", amount: "" });
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: "" });

  const isMember =
    project &&
    (user?.role === "admin" ||
      project.client?._id === user?._id ||
      project.freelancer?._id === user?._id);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/projects/${id}`);
      setProject(data.project);
      setBidForm((b) => ({ ...b, bidAmount: data.project.budget }));

      const [propRes, revRes] = await Promise.all([
        api.get(`/projects/${id}/proposals`).catch(() => ({ data: { proposals: [] } })),
        api.get(`/projects/${id}/reviews`).catch(() => ({ data: { reviews: [] } })),
      ]);
      setProposals(propRes.data.proposals || []);
      setReviews(revRes.data.reviews || []);

      const member =
        user?.role === "admin" ||
        data.project.client?._id === user?._id ||
        data.project.freelancer?._id === user?._id;

      if (member) {
        const [taskRes, delRes, msgRes, invRes] = await Promise.all([
          api.get(`/projects/${id}/tasks`),
          api.get(`/projects/${id}/deliverables`),
          api.get(`/projects/${id}/messages`),
          api.get(`/projects/${id}/invoices`),
        ]);
        setTasks(taskRes.data.tasks || []);
        setDeliverables(delRes.data.deliverables || []);
        setMessages(msgRes.data.messages || []);
        setInvoices(invRes.data.invoices || []);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load project");
    } finally {
      setLoading(false);
    }
  }, [id, user?._id, user?.role]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !isMember) return;

    socket.emit("joinProjectRoom", id);

    const onMessage = (msg) => {
      if (msg.project === id) {
        setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
      }
    };
    const onTyping = ({ name, isTyping }) => {
      setTypingUser(isTyping ? `${name} is typing...` : "");
    };
    const onTaskUpdated = ({ action, task, taskId }) => {
      if (action === "created") setTasks((prev) => [task, ...prev.filter((t) => t._id !== task._id)]);
      if (action === "updated") setTasks((prev) => prev.map((t) => (t._id === task._id ? task : t)));
      if (action === "deleted") setTasks((prev) => prev.filter((t) => t._id !== taskId));
    };
    const onInvoicePaid = (paid) => {
      setInvoices((prev) => prev.map((inv) => (inv._id === paid._id ? { ...inv, ...paid } : inv)));
    };

    socket.on("project:message", onMessage);
    socket.on("project:typing", onTyping);
    socket.on("workspace:taskUpdated", onTaskUpdated);
    socket.on("workspace:invoicePaid", onInvoicePaid);

    return () => {
      socket.emit("leaveProjectRoom", id);
      socket.off("project:message", onMessage);
      socket.off("project:typing", onTyping);
      socket.off("workspace:taskUpdated", onTaskUpdated);
      socket.off("workspace:invoicePaid", onInvoicePaid);
    };
  }, [id, isMember]);

  const handleProposalSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/projects/${id}/proposals`, bidForm);
      toast.success("Proposal submitted!");
      loadWorkspace();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not submit proposal");
    }
  };

  const handleAcceptProposal = async (proposalId) => {
    try {
      await api.patch(`/proposals/${proposalId}/accept`);
      toast.success("Proposal accepted! Workspace is now active.");
      loadWorkspace();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not accept proposal");
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    try {
      await api.post(`/projects/${id}/tasks`, taskForm);
      setTaskForm({ title: "", priority: "medium" });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create task");
    }
  };

  const handleMoveTask = async (taskId, status) => {
    try {
      await api.patch(`/projects/${id}/tasks/${taskId}`, { status });
    } catch {
      toast.error("Failed to move task");
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await api.delete(`/projects/${id}/tasks/${taskId}`);
    } catch {
      toast.error("Failed to delete task");
    }
  };

  const handleUploadDeliverable = async (e) => {
    e.preventDefault();
    if (!delivForm.file) return toast.error("Please select a file");
    const fd = new FormData();
    fd.append("title", delivForm.title || delivForm.file.name);
    fd.append("notes", delivForm.notes);
    fd.append("file", delivForm.file);
    try {
      const { data } = await api.post(`/projects/${id}/deliverables`, fd);
      setDeliverables((prev) => [data.deliverable, ...prev]);
      setDelivForm({ title: "", notes: "", file: null });
      toast.success("Deliverable uploaded!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Upload failed");
    }
  };

  const handleDeliverableStatus = async (deliverableId, status) => {
    try {
      const { data } = await api.patch(`/projects/${id}/deliverables/${deliverableId}`, { status });
      setDeliverables((prev) => prev.map((d) => (d._id === deliverableId ? { ...d, status: data.deliverable.status } : d)));
      toast.success(`Deliverable marked ${status.replace("_", " ")}`);
    } catch {
      toast.error("Could not update deliverable");
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    const socket = getSocket();
    if (socket?.connected) {
      socket.emit("project:message", { projectId: id, content: chatText });
      socket.emit("project:typing", { projectId: id, isTyping: false });
      setChatText("");
    } else {
      const { data } = await api.post(`/projects/${id}/messages`, { content: chatText });
      setMessages((prev) => [...prev, data.message]);
      setChatText("");
    }
  };

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post(`/projects/${id}/invoices`, invoiceForm);
      setInvoices((prev) => [data.invoice, ...prev]);
      setInvoiceForm({ title: "", amount: "" });
      toast.success("Invoice generated!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to generate invoice");
    }
  };

  const handlePayInvoice = async (invoiceId) => {
    try {
      const { data } = await api.post(`/billing/invoices/${invoiceId}/pay`);
      if (data.mode === "stripe" && data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }
      setInvoices((prev) => prev.map((inv) => (inv._id === invoiceId ? data.invoice : inv)));
      toast.success("Payment confirmed!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Payment failed");
    }
  };

  const handleUpdateProjectStatus = async (status) => {
    const disputeReason =
      status === "disputed" ? window.prompt("Describe the dispute reason for admin review:") : undefined;
    if (status === "disputed" && !disputeReason) return;
    try {
      const { data } = await api.patch(`/projects/${id}/status`, { status, disputeReason });
      setProject((p) => ({ ...p, status: data.project.status }));
      toast.success(`Project status set to ${status.replace("_", " ")}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update status");
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post(`/projects/${id}/reviews`, reviewForm);
      setReviews((prev) => [data.review, ...prev]);
      setReviewForm({ rating: 5, comment: "" });
      toast.success("Review submitted!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not submit review");
    }
  };

  if (loading) return <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />;
  if (!project) return <div className="p-8 text-center text-slate-500">Project not found.</div>;

  const tabs = [
    { key: "overview", label: "Brief & Proposals" },
    ...(isMember
      ? [
          { key: "tasks", label: "Kanban Board", icon: Kanban },
          { key: "deliverables", label: "Deliverables", icon: FileUp },
          { key: "chat", label: "Live Chat", icon: MessageSquare },
          { key: "billing", label: "Invoices & Pay", icon: Receipt },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                {project.category}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase text-slate-700">
                {project.status.replace("_", " ")}
              </span>
              <span className="text-sm font-bold text-emerald-700">${project.budget.toLocaleString()}</span>
            </div>
            <h1 className="mt-3 text-2xl font-bold text-slate-900">{project.title}</h1>
            <p className="mt-1 text-sm text-slate-500">
              Client:{" "}
              <Link to={`/profile/${project.client?._id}`} className="font-semibold text-indigo-600 hover:underline">
                {project.client?.name}
              </Link>
              {project.freelancer && (
                <>
                  {" "}
                  • Freelancer:{" "}
                  <Link
                    to={`/profile/${project.freelancer._id}`}
                    className="font-semibold text-indigo-600 hover:underline"
                  >
                    {project.freelancer.name}
                  </Link>
                </>
              )}
            </p>
          </div>

          {isMember && (
            <div className="flex flex-wrap gap-2">
              {project.status === "in_progress" && (
                <button
                  onClick={() => handleUpdateProjectStatus("in_review")}
                  className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                >
                  Mark In Review
                </button>
              )}
              {["in_progress", "in_review"].includes(project.status) &&
                (user._id === project.client?._id || user.role === "admin") && (
                  <button
                    onClick={() => handleUpdateProjectStatus("completed")}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Complete Project
                  </button>
                )}
              {["in_progress", "in_review"].includes(project.status) && (
                <button
                  onClick={() => handleUpdateProjectStatus("disputed")}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <AlertTriangle className="h-3.5 w-3.5" /> Flag Dispute
                </button>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                tab === t.key ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Overview & Proposals */}
      {tab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Project Brief</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {project.description}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {(project.skillsRequired || []).map((s) => (
                  <span key={s} className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Proposals ({proposals.length})</h2>
              {proposals.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No proposals visible yet.</p>
              ) : (
                <div className="mt-4 space-y-4">
                  {proposals.map((prop) => (
                    <div key={prop._id} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <Link
                            to={`/profile/${prop.freelancer?._id}`}
                            className="font-semibold text-slate-900 hover:text-indigo-600"
                          >
                            {prop.freelancer?.name}
                          </Link>
                          <p className="text-xs text-slate-500">{prop.freelancer?.headline}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-bold text-emerald-700">${prop.bidAmount}</span>
                          <span className="text-xs text-slate-500">{prop.deliveryDays} days</span>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-700">
                            {prop.status}
                          </span>
                        </div>
                      </div>
                      <p className="mt-3 text-sm text-slate-600">{prop.coverLetter}</p>
                      {project.status === "open" &&
                        prop.status === "pending" &&
                        (user._id === project.client?._id || user.role === "admin") && (
                          <button
                            onClick={() => handleAcceptProposal(prop._id)}
                            className="mt-3 rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                          >
                            Accept Proposal & Launch Workspace
                          </button>
                        )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            {project.status === "open" && user?.role === "freelancer" && (
              <form
                onSubmit={handleProposalSubmit}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
              >
                <h2 className="text-lg font-bold text-slate-900">Submit Proposal</h2>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Bid Amount (USD)</label>
                  <input
                    type="number"
                    required
                    value={bidForm.bidAmount}
                    onChange={(e) => setBidForm((b) => ({ ...b, bidAmount: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Delivery Days</label>
                  <input
                    type="number"
                    required
                    value={bidForm.deliveryDays}
                    onChange={(e) => setBidForm((b) => ({ ...b, deliveryDays: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Cover Letter</label>
                  <textarea
                    rows={4}
                    required
                    minLength={15}
                    value={bidForm.coverLetter}
                    onChange={(e) => setBidForm((b) => ({ ...b, coverLetter: e.target.value }))}
                    placeholder="Highlight relevant architecture experience and execution plan..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <button className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
                  Send Proposal
                </button>
              </form>
            )}

            {/* Reviews */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Project Reviews</h2>
              {reviews.length > 0 ? (
                <div className="mt-3 space-y-3">
                  {reviews.map((r) => (
                    <div key={r._id} className="rounded-xl bg-slate-50 p-3 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-800">{r.reviewer?.name}</span>
                        <span className="flex items-center gap-1 font-bold text-amber-600">
                          <Star className="h-3.5 w-3.5 fill-amber-500" /> {r.rating}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-600">{r.comment}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-500">Reviews unlock once the project is completed.</p>
              )}

              {project.status === "completed" && isMember && (
                <form onSubmit={handleSubmitReview} className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                  <label className="block text-xs font-semibold text-slate-700">Leave a Rating</label>
                  <select
                    value={reviewForm.rating}
                    onChange={(e) => setReviewForm((r) => ({ ...r, rating: Number(e.target.value) }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} Stars
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={2}
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm((r) => ({ ...r, comment: e.target.value }))}
                    placeholder="Share feedback..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <button className="w-full rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white">
                    Submit Review
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Kanban Board */}
      {tab === "tasks" && isMember && (
        <div className="space-y-4">
          <form onSubmit={handleCreateTask} className="flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <input
              type="text"
              value={taskForm.title}
              onChange={(e) => setTaskForm((t) => ({ ...t, title: e.target.value }))}
              placeholder="Add sprint task..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={taskForm.priority}
              onChange={(e) => setTaskForm((t) => ({ ...t, priority: e.target.value }))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
            </select>
            <button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">
              Add Task
            </button>
          </form>

          <div className="grid gap-4 md:grid-cols-4">
            {COLUMNS.map((col) => {
              const colTasks = tasks.filter((t) => t.status === col.key);
              return (
                <div key={col.key} className="rounded-2xl border border-slate-200 bg-slate-100/70 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-800">{col.label}</h3>
                    <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600">
                      {colTasks.length}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {colTasks.map((t) => (
                      <div key={t._id} className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-800">{t.title}</p>
                          <button
                            onClick={() => handleDeleteTask(t._id)}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="mt-2 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                          {t.priority}
                        </span>
                        <div className="mt-3 flex flex-wrap gap-1">
                          {COLUMNS.filter((c) => c.key !== col.key).map((target) => (
                            <button
                              key={target.key}
                              onClick={() => handleMoveTask(t._id, target.key)}
                              className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-100"
                            >
                              → {target.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Deliverables */}
      {tab === "deliverables" && isMember && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleUploadDeliverable}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h3 className="text-base font-bold text-slate-900">Upload Deliverable</h3>
            <input
              type="text"
              value={delivForm.title}
              onChange={(e) => setDelivForm((d) => ({ ...d, title: e.target.value }))}
              placeholder="Deliverable title"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <textarea
              rows={3}
              value={delivForm.notes}
              onChange={(e) => setDelivForm((d) => ({ ...d, notes: e.target.value }))}
              placeholder="Release notes..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="file"
              onChange={(e) => setDelivForm((d) => ({ ...d, file: e.target.files?.[0] || null }))}
              className="block w-full text-xs text-slate-600"
            />
            <button className="w-full rounded-xl bg-indigo-600 py-2 text-sm font-semibold text-white">
              Upload File
            </button>
          </form>

          <div className="space-y-3 lg:col-span-2">
            {deliverables.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                No deliverables uploaded yet.
              </div>
            ) : (
              deliverables.map((d) => (
                <div
                  key={d._id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div>
                    <p className="font-bold text-slate-900">{d.title}</p>
                    <p className="text-xs text-slate-500">
                      Uploaded by {d.uploadedBy?.name} • {d.fileName}
                    </p>
                    {d.notes && <p className="mt-1 text-sm text-slate-600">{d.notes}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-700">
                      {d.status.replace("_", " ")}
                    </span>
                    <a
                      href={resolveAssetUrl(d.fileUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Download
                    </a>
                    {(user._id === project.client?._id || user.role === "admin") &&
                      d.status === "submitted" && (
                        <>
                          <button
                            onClick={() => handleDeliverableStatus(d._id, "approved")}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleDeliverableStatus(d._id, "revision_requested")}
                            className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Revision
                          </button>
                        </>
                      )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Real-Time Project Chat */}
      {tab === "chat" && isMember && (
        <div className="flex h-[500px] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-3 text-xs font-semibold text-slate-500">
            Real-Time Encrypted Socket.IO Room {typingUser && <span className="ml-3 text-indigo-600">{typingUser}</span>}
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {messages.map((m) => {
              const mine = m.sender?._id === user._id;
              return (
                <div key={m._id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-md rounded-2xl px-4 py-2.5 text-sm ${
                      mine ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-800"
                    }`}
                  >
                    <p className={`text-[11px] font-semibold ${mine ? "text-indigo-100" : "text-slate-500"}`}>
                      {m.sender?.name}
                    </p>
                    <p className="mt-0.5">{m.content}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <form onSubmit={handleSendMessage} className="flex gap-2 border-t border-slate-100 p-4">
            <input
              type="text"
              value={chatText}
              onChange={(e) => {
                setChatText(e.target.value);
                getSocket()?.emit("project:typing", { projectId: id, isTyping: Boolean(e.target.value) });
              }}
              placeholder="Write a message..."
              className="flex-1 rounded-xl border border-slate-300 px-4 py-2 text-sm outline-none focus:border-indigo-500"
            />
            <button className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">
              <Send className="h-4 w-4" /> Send
            </button>
          </form>
        </div>
      )}

      {/* Invoices & Billing */}
      {tab === "billing" && isMember && (
        <div className="grid gap-6 lg:grid-cols-3">
          {project.freelancer?._id === user._id && (
            <form
              onSubmit={handleCreateInvoice}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h3 className="text-base font-bold text-slate-900">Issue Milestone Invoice</h3>
              <input
                type="text"
                required
                value={invoiceForm.title}
                onChange={(e) => setInvoiceForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Milestone 2 Delivery"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={10}
                required
                value={invoiceForm.amount}
                onChange={(e) => setInvoiceForm((f) => ({ ...f, amount: e.target.value }))}
                placeholder="Amount (USD)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <p className="text-xs text-slate-500">5% platform fee applies on payout.</p>
              <button className="w-full rounded-xl bg-indigo-600 py-2 text-sm font-semibold text-white">
                Generate Invoice
              </button>
            </form>
          )}

          <div className={`space-y-3 ${project.freelancer?._id === user._id ? "lg:col-span-2" : "lg:col-span-3"}`}>
            {invoices.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                No invoices generated yet.
              </div>
            ) : (
              invoices.map((inv) => (
                <div
                  key={inv._id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-500">{inv.invoiceNumber}</p>
                    <p className="font-bold text-slate-900">{inv.title}</p>
                    <p className="text-xs text-slate-500">
                      Gross: ${inv.amount.toLocaleString()} • Platform Fee: ${inv.platformFee} • Net: $
                      {inv.netAmount.toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
                        inv.status === "paid" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {inv.status}
                    </span>
                    {inv.status === "pending" &&
                      (user._id === project.client?._id || user.role === "admin") && (
                        <button
                          onClick={() => handlePayInvoice(inv._id)}
                          className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Pay ${inv.amount.toLocaleString()}
                        </button>
                      )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
