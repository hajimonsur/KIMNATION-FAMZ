"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Heart, MessageCircle, Send, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getCommunityDeviceId } from "@/lib/community-device";

type Membership = {
  display_name: string;
  chapter: string | null;
  status: "pending" | "active" | "suspended";
};

type CommunityPost = {
  id: string;
  author_id: string;
  author_name: string;
  chapter: string | null;
  content: string;
  media_url: string | null;
  media_type: "image" | "video" | null;
  status: "published";
  created_at: string;
};

type CommunityComment = {
  id: string;
  post_id: string;
  author_id: string;
  author_name: string;
  content: string;
  created_at: string;
};

function formatPostTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit",
  }).format(date);
}

export function CommunityPostDetail() {
  const params = useParams<{ postId: string }>();
  const postId = params.postId;
  const supabase = useMemo(() => createClient(), []);
  const [post, setPost] = useState<CommunityPost | null>(null);
  const [comments, setComments] = useState<CommunityComment[]>([]);
  const [membership, setMembership] = useState<Membership | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [liking, setLiking] = useState(false);
  const [error, setError] = useState("");

  const loadPost = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [authResult, postResult, commentsResult, likesResult] = await Promise.all([
        supabase.auth.getSession(),
        supabase.from("community_posts")
          .select("id, author_id, author_name, chapter, content, media_url, media_type, status, created_at")
          .eq("id", postId).eq("status", "published").maybeSingle(),
        supabase.from("community_comments")
          .select("id, post_id, author_id, author_name, content, created_at")
          .eq("post_id", postId).order("created_at", { ascending: true }),
        supabase.from("community_likes").select("user_id, device_id").eq("post_id", postId),
      ]);
      if (postResult.error) throw postResult.error;
      if (commentsResult.error) throw commentsResult.error;
      if (likesResult.error) throw likesResult.error;
      if (!postResult.data) {
        setPost(null);
        setComments([]);
        setLikeCount(0);
        setError("This post may have been removed or is no longer published.");
        return;
      }

      const user = authResult.data.session?.user ?? null;
      const currentDeviceId = getCommunityDeviceId();
      setDeviceId(currentDeviceId);
      setUserId(user?.id ?? null);
      setPost(postResult.data as CommunityPost);
      setComments((commentsResult.data ?? []) as CommunityComment[]);
      const likeRows = likesResult.data ?? [];
      setLikeCount(likeRows.length);
      setLiked(likeRows.some((row) => row.device_id === currentDeviceId || (user && row.user_id === user.id)));

      if (user) {
        const { data: member, error: memberError } = await supabase
          .from("community_members")
          .select("display_name, chapter, status")
          .eq("user_id", user.id).maybeSingle();
        if (memberError) throw memberError;
        setMembership((member as Membership | null) ?? null);
      } else {
        setMembership(null);
      }
    } catch (err) {
      console.error("Community post loading error:", err);
      setError(err && typeof err === "object" && "message" in err
        ? String(err.message) : "This post could not be loaded. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [postId, supabase]);

  useEffect(() => { void loadPost(); }, [loadPost]);

  async function ensureGuestSession() {
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData.session?.user) {
      setUserId(sessionData.session.user.id);
      return sessionData.session.user.id;
    }
    const { data, error: guestError } = await supabase.auth.signInAnonymously();
    if (guestError) throw new Error("Guest access is not enabled yet. Enable Anonymous Sign-ins in Supabase Authentication settings.");
    if (!data.user) throw new Error("A guest session could not be created. Please try again.");
    setUserId(data.user.id);
    return data.user.id;
  }

  async function toggleLike() {
    if (liking) return;
    let actorId = userId;
    try {
      if (!actorId) actorId = await ensureGuestSession();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start guest access.");
      return;
    }
    setLiking(true);
    setError("");
    const wasLiked = liked;
    setLiked(!wasLiked);
    setLikeCount((count) => Math.max(0, count + (wasLiked ? -1 : 1)));
    const currentDeviceId = deviceId ?? getCommunityDeviceId();
    setDeviceId(currentDeviceId);
    const result = await supabase.rpc("toggle_community_hype", {
      p_post_id: postId,
      p_device_id: currentDeviceId,
      p_action: wasLiked ? "remove" : "add",
    });
    if (result.error || !result.data?.success) {
      setLiked(wasLiked);
      setLikeCount((count) => Math.max(0, count + (wasLiked ? 1 : -1)));
      setError(result.error?.message || result.data?.message || "Your HYPE could not be saved.");
    }
    setLiking(false);
  }

  async function submitComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || sending) return;
    let actorId = userId;
    try {
      if (!actorId) actorId = await ensureGuestSession();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start guest access.");
      return;
    }
    setSending(true);
    setError("");
    try {
      const { data, error: insertError } = await supabase.from("community_comments")
        .insert({
          post_id: postId,
          author_id: actorId,
          author_name: membership?.status === "active" ? membership.display_name : "Guest",
          content,
        })
        .select("id, post_id, author_id, author_name, content, created_at")
        .single();
      if (insertError) throw insertError;
      setComments((current) => [...current, data as CommunityComment]);
      setDraft("");
    } catch (err) {
      setError(err && typeof err === "object" && "message" in err
        ? String(err.message) : "Your reply could not be submitted.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="community-post-page">
      <style jsx>{`
        .community-post-page { min-height: 65vh; padding: 34px 18px 80px; color: #f3f3f3; }
        .post-detail-wrap { width: min(780px, 100%); margin: 0 auto; }
        .back-link { display: inline-flex; align-items: center; gap: 8px; margin-bottom: 22px; color: #aaa; text-decoration: none; font-size: 12px; }
        .back-link:hover { color: var(--lime); }
        .detail-card { padding: clamp(18px, 4vw, 30px); border: 1px solid #303034; border-radius: 18px; background: #151517; }
        .detail-author { display: flex; align-items: center; gap: 12px; margin-bottom: 22px; }
        .detail-avatar { display: grid; place-items: center; width: 44px; height: 44px; flex: 0 0 44px; border-radius: 50%; background: var(--lime); color: #090909; font-weight: 900; }
        .detail-author b { display: block; font-size: 13px; }
        .detail-author small { display: block; margin-top: 4px; color: #85858a; font-size: 11px; }
        .detail-content { margin: 0; color: #e4e4e6; font-size: 15px; line-height: 1.8; white-space: pre-wrap; overflow-wrap: anywhere; }
        .detail-media { margin-top: 20px; overflow: hidden; border-radius: 13px; background: #080808; }
        .detail-media img, .detail-media video { display: block; width: 100%; max-height: 680px; object-fit: contain; }
        .detail-actions { display: flex; gap: 24px; align-items: center; margin-top: 22px; padding-top: 18px; border-top: 1px solid #303034; }
        .detail-actions button { display: inline-flex; align-items: center; gap: 8px; padding: 0; border: 0; background: transparent; color: #aaa; font: inherit; font-size: 12px; cursor: pointer; }
        .detail-actions button.liked { color: var(--lime); }
        .detail-actions button:disabled { opacity: .6; cursor: wait; }
        .comments-card { margin-top: 18px; padding: clamp(18px, 4vw, 26px); border: 1px solid #303034; border-radius: 18px; background: #151517; }
        .comments-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 18px; }
        .comments-heading h2 { margin: 0; font-size: 16px; }
        .comments-heading span { color: #929297; font-size: 11px; }
        .comment-list { display: grid; gap: 12px; }
        .comment-item { padding: 13px 14px; border-radius: 11px; background: #202023; }
        .comment-item b { display: block; margin-bottom: 6px; color: #f0f0f0; font-size: 12px; }
        .comment-item p { margin: 0; color: #c5c5c8; font-size: 13px; line-height: 1.65; white-space: pre-wrap; overflow-wrap: anywhere; }
        .comment-item time { display: block; margin-top: 7px; color: #777; font-size: 10px; }
        .comment-empty, .comment-gate { color: #929297; font-size: 12px; line-height: 1.6; }
        .comment-form { display: flex; gap: 9px; align-items: flex-end; margin-top: 18px; }
        .comment-form textarea { flex: 1; min-width: 0; min-height: 48px; max-height: 150px; resize: vertical; padding: 12px 13px; border: 1px solid #38383b; border-radius: 11px; outline: none; background: #0e0e10; color: #fff; font: inherit; font-size: 13px; }
        .comment-form textarea:focus { border-color: var(--lime); }
        .comment-form button { display: grid; place-items: center; width: 46px; height: 46px; flex: 0 0 46px; border: 0; border-radius: 11px; background: var(--lime); color: #080808; cursor: pointer; }
        .comment-form button:disabled { opacity: .5; cursor: not-allowed; }
        .post-error { margin: 0 0 16px; padding: 12px 14px; border-radius: 10px; color: #ff9292; background: rgba(255,80,80,.1); font-size: 12px; line-height: 1.6; overflow-wrap: anywhere; }
        .post-loading, .post-missing { padding: 50px 20px; color: #aaa; text-align: center; font-size: 13px; }
        @media (max-width: 520px) { .community-post-page { padding: 24px 13px 55px; } .detail-actions { gap: 18px; } }
      `}</style>

      <div className="post-detail-wrap">
        <Link href="/community" className="back-link"><ArrowLeft size={15} /> Back to community</Link>
        {error && <p className="post-error" role="alert">{error}</p>}
        {loading ? (
          <div className="post-loading"><Loader2 size={22} className="spin" /> Loading post and all replies…</div>
        ) : !post ? (
          <div className="post-missing">This community post is unavailable.</div>
        ) : (
          <>
            <article className="detail-card">
              <div className="detail-author">
                <span className="detail-avatar">{post.author_name.charAt(0).toUpperCase()}</span>
                <div><b>{post.author_name}</b><small>{post.chapter || "KIMNATION FAMZ"} · {formatPostTime(post.created_at)}</small></div>
              </div>
              <p className="detail-content">{post.content}</p>
              {post.media_url && (
                <div className="detail-media">
                  {post.media_type === "video"
                    ? <video src={post.media_url} controls playsInline preload="metadata" />
                    : post.media_type === "image"
                      ? <img src={post.media_url} alt={`Community post by ${post.author_name}`} />
                      : <a href={post.media_url} target="_blank" rel="noreferrer">View attachment</a>}
                </div>
              )}
              <div className="detail-actions">
                <button type="button" className={liked ? "liked" : ""} aria-pressed={liked} disabled={liking} onClick={() => void toggleLike()}>
                  <Heart size={17} fill={liked ? "currentColor" : "none"} /> {likeCount} HYPE
                </button>
                <span><MessageCircle size={16} /> {comments.length} REPLIES</span>
              </div>
            </article>

            <section className="comments-card" aria-labelledby="comments-heading">
              <div className="comments-heading">
                <h2 id="comments-heading">Conversation</h2>
                <span>{comments.length} {comments.length === 1 ? "reply" : "replies"}</span>
              </div>
              {comments.length ? (
                <div className="comment-list">
                  {comments.map((comment) => (
                    <article className="comment-item" key={comment.id}>
                      <b>{comment.author_name}</b>
                      <p>{comment.content}</p>
                      <time>{formatPostTime(comment.created_at)}</time>
                    </article>
                  ))}
                </div>
              ) : <p className="comment-empty">No replies yet. Start the conversation.</p>}

              <form className="comment-form" onSubmit={submitComment}>
                <textarea value={draft} maxLength={1000} rows={2} onChange={(event) => setDraft(event.target.value)} placeholder={membership?.status === "active" ? "Write a reply…" : "Reply as Guest…"} aria-label="Write a reply" />
                <button type="submit" disabled={!draft.trim() || sending} aria-label="Send reply">
                  {sending ? <Loader2 size={18} className="spin" /> : <Send size={18} />}
                </button>
              </form>
              {membership?.status !== "active" && <p className="comment-gate">Your reply will appear as Guest. Only approved members can publish posts.</p>}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
