import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, MessageCircle, BadgeCheck } from "lucide-react";
import { toast } from "react-toastify";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function FeedPage() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [postType, setPostType] = useState("update");
  const [commentText, setCommentText] = useState({});

  const loadPosts = () => {
    api.get("/posts").then(({ data }) => setPosts(data.posts || []));
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    try {
      const { data } = await api.post("/posts", {
        content,
        postType,
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      });
      setPosts((prev) => [data.post, ...prev]);
      setContent("");
      setTags("");
    } catch {
      toast.error("Failed to publish post");
    }
  };

  const handleLike = async (postId) => {
    const { data } = await api.post(`/posts/${postId}/like`);
    setPosts((prev) => prev.map((p) => (p._id === postId ? { ...p, likes: data.likes } : p)));
  };

  const handleComment = async (e, postId) => {
    e.preventDefault();
    const text = commentText[postId];
    if (!text?.trim()) return;
    const { data } = await api.post(`/posts/${postId}/comments`, { text });
    setPosts((prev) => prev.map((p) => (p._id === postId ? { ...p, comments: data.comments } : p)));
    setCommentText((c) => ({ ...c, [postId]: "" }));
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <form onSubmit={handleCreatePost} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Share with the Network</h2>
          <select
            value={postType}
            onChange={(e) => setPostType(e.target.value)}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700"
          >
            <option value="update">Update</option>
            <option value="showcase">Showcase</option>
            <option value="hiring">Hiring</option>
          </select>
        </div>
        <textarea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Post a project milestone, technical insight, or hiring announcement..."
          className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-indigo-500"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="Tags (comma separated, e.g. MERN, Stripe)"
            className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
          />
          <button className="rounded-lg bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700">
            Publish
          </button>
        </div>
      </form>

      <div className="space-y-4">
        {posts.map((post) => {
          const liked = post.likes?.includes(user?._id);
          return (
            <div key={post._id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <Link
                    to={`/profile/${post.author?._id}`}
                    className="inline-flex items-center gap-1 font-bold text-slate-900 hover:text-indigo-600"
                  >
                    {post.author?.name}
                    {post.author?.isVerified && <BadgeCheck className="h-4 w-4 text-indigo-600" />}
                  </Link>
                  <p className="text-xs text-slate-500">{post.author?.headline}</p>
                </div>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-indigo-700">
                  {post.postType}
                </span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-700">{post.content}</p>

              {post.tags?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {post.tags.map((t) => (
                    <span key={t} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-indigo-700">
                      #{t}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-4 flex items-center gap-5 border-t border-slate-100 pt-3 text-xs text-slate-500">
                <button
                  onClick={() => handleLike(post._id)}
                  className={`inline-flex items-center gap-1.5 font-semibold ${
                    liked ? "text-rose-600" : "hover:text-slate-800"
                  }`}
                >
                  <Heart className={`h-4 w-4 ${liked ? "fill-rose-600" : ""}`} />
                  {post.likes?.length || 0} Likes
                </button>
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <MessageCircle className="h-4 w-4" />
                  {post.comments?.length || 0} Comments
                </span>
              </div>

              <div className="mt-3 space-y-2">
                {(post.comments || []).map((c) => (
                  <div key={c._id} className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
                    <span className="font-semibold text-slate-800">{c.author?.name}: </span>
                    <span className="text-slate-600">{c.text}</span>
                  </div>
                ))}
                <form onSubmit={(e) => handleComment(e, post._id)} className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={commentText[post._id] || ""}
                    onChange={(e) => setCommentText((c) => ({ ...c, [post._id]: e.target.value }))}
                    placeholder="Write a comment..."
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  />
                  <button className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">
                    Reply
                  </button>
                </form>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
