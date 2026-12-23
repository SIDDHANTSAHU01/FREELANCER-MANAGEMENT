import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { BadgeCheck, Star, MapPin, MessageSquare, UserPlus } from "lucide-react";
import { toast } from "react-toastify";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function ProfilePage() {
  const { id } = useParams();
  const { user: currentUser, setUser } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ headline: "", bio: "", location: "", hourlyRate: 50, skills: "" });

  const isMe = currentUser?._id === id;

  useEffect(() => {
    api.get(`/users/${id}`).then(({ data }) => {
      setProfile(data.user);
      setReviews(data.reviews || []);
      setForm({
        headline: data.user.headline || "",
        bio: data.user.bio || "",
        location: data.user.location || "",
        hourlyRate: data.user.hourlyRate || 50,
        skills: (data.user.skills || []).join(", "),
      });
    });
  }, [id]);

  const handleSave = async (e) => {
    e.preventDefault();
    const { data } = await api.patch("/users/me", {
      ...form,
      hourlyRate: Number(form.hourlyRate),
      skills: form.skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setProfile(data.user);
    if (isMe) setUser(data.user);
    setEditing(false);
    toast.success("Profile updated!");
  };

  const handleConnect = async () => {
    const { data } = await api.post(`/users/${id}/connect`);
    toast.success(data.connected ? "Connected!" : "Connection removed");
  };

  const handleMessage = async () => {
    await api.post("/conversations", { recipientId: id });
    navigate("/messages");
  };

  if (!profile) return <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900">{profile.name}</h1>
              {profile.isVerified && <BadgeCheck className="h-5 w-5 text-indigo-600" />}
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold uppercase text-indigo-700">
                {profile.role}
              </span>
            </div>
            <p className="mt-1 text-base text-slate-600">{profile.headline}</p>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" /> {profile.location}
              </span>
              {profile.role === "freelancer" && <span>${profile.hourlyRate}/hr</span>}
              <span className="flex items-center gap-1 font-semibold text-amber-600">
                <Star className="h-3.5 w-3.5 fill-amber-500" /> {profile.ratingAverage || 0} ({profile.ratingCount || 0} reviews)
              </span>
            </div>
          </div>

          <div className="flex gap-2">
            {isMe ? (
              <button
                onClick={() => setEditing((e) => !e)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {editing ? "Cancel" : "Edit Profile"}
              </button>
            ) : (
              <>
                <button
                  onClick={handleConnect}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <UserPlus className="h-4 w-4" /> Connect
                </button>
                <button
                  onClick={handleMessage}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <MessageSquare className="h-4 w-4" /> Message
                </button>
              </>
            )}
          </div>
        </div>

        {editing ? (
          <form onSubmit={handleSave} className="mt-6 space-y-4 border-t border-slate-100 pt-5">
            <input
              type="text"
              value={form.headline}
              onChange={(e) => setForm((f) => ({ ...f, headline: e.target.value }))}
              placeholder="Headline"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
              placeholder="Bio"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                placeholder="Location"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="number"
                value={form.hourlyRate}
                onChange={(e) => setForm((f) => ({ ...f, hourlyRate: e.target.value }))}
                placeholder="Hourly rate"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <input
              type="text"
              value={form.skills}
              onChange={(e) => setForm((f) => ({ ...f, skills: e.target.value }))}
              placeholder="Skills (comma separated)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white">
              Save Changes
            </button>
          </form>
        ) : (
          <>
            <p className="mt-5 text-sm leading-relaxed text-slate-700">{profile.bio || "No bio provided yet."}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {(profile.skills || []).map((s) => (
                <span key={s} className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                  {s}
                </span>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Experience & Reviews */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Experience</h2>
          <div className="mt-4 space-y-4">
            {(profile.experiences || []).length === 0 ? (
              <p className="text-sm text-slate-500">No experience added yet.</p>
            ) : (
              profile.experiences.map((exp) => (
                <div key={exp._id} className="border-l-2 border-indigo-200 pl-3">
                  <p className="font-semibold text-slate-900">{exp.role}</p>
                  <p className="text-xs text-slate-500">
                    {exp.company} • {exp.period}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">{exp.summary}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Client & Freelancer Reviews</h2>
          <div className="mt-4 space-y-3">
            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500">No reviews yet.</p>
            ) : (
              reviews.map((r) => (
                <div key={r._id} className="rounded-xl bg-slate-50 p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">{r.reviewer?.name}</span>
                    <span className="font-bold text-amber-600">{r.rating} ★</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{r.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
