"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Heart, MessageCircle, Send, Loader2, LogIn, MoreHorizontal,
  Copy, X, RefreshCw, ImagePlus,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { getCommunityDeviceId } from "@/lib/community-device";
import { PageIntro } from "@/components/ui/PageIntro";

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

export function CommunityFeed() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const [items, setItems] = useState<CommunityPost[]>([]);
  const [membership, setMembership] = useState<Membership | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [liked, setLiked] = useState<string[]>([]);
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [replyCounts, setReplyCounts] = useState<Record<string, number>>({});
  const [activeComments, setActiveComments] = useState<string | null>(null);
  const [comments, setComments] = useState<Record<string, CommunityComment[]>>({});
  const [commentDraft, setCommentDraft] = useState("");
  const [commentLoading, setCommentLoading] = useState(false);
  const [commentSending, setCommentSending] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
  const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

  function chooseMedia(file?: File) {
    if (!file) return;
    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");
    if (!isImage && !isVideo) {
      setError("Choose an image or video file.");
      return;
    }
    if (isImage && file.size > MAX_IMAGE_BYTES) {
      setError("Images must be 10 MB or smaller.");
      return;
    }
    if (isVideo && file.size > MAX_VIDEO_BYTES) {
      setError("Videos must be 100 MB or smaller.");
      return;
    }
    if (mediaPreview) URL.revokeObjectURL(mediaPreview);
    setError("");
    setMediaFile(file);
    setMediaPreview(URL.createObjectURL(file));
  }

  function clearMedia() {
    if (mediaPreview) URL.revokeObjectURL(mediaPreview);
    setMediaFile(null);
    setMediaPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  const loadFeed = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [authResult, postsResult] = await Promise.all([
        supabase.auth.getSession(),
        supabase.from("community_posts")
          .select("id, author_id, author_name, chapter, content, media_url, media_type, status, created_at")
          .eq("status", "published")
          .order("created_at", { ascending: false }),
      ]);
      // A missing session is normal for public visitors; published posts remain public.
      if (postsResult.error) throw postsResult.error;

      const user = authResult.data.session?.user ?? null;
      const currentDeviceId = getCommunityDeviceId();
      setDeviceId(currentDeviceId);
      setUserId(user?.id ?? null);
      if (user) {
        const { data: member, error: memberError } = await supabase
          .from("community_members")
          .select("display_name, chapter, status")
          .eq("user_id", user.id)
          .maybeSingle();
        if (memberError) throw memberError;
        setMembership((member as Membership | null) ?? null);
      } else {
        setMembership(null);
      }

      const posts = (postsResult.data ?? []) as CommunityPost[];
      setItems(posts);

      if (posts.length) {
        const ids = posts.map((post) => post.id);
        const [{ data: likeRows, error: likesError }, { data: commentRows, error: commentsError }] = await Promise.all([
          supabase.from("community_likes").select("post_id, user_id, device_id").in("post_id", ids),
          supabase.from("community_comments").select("post_id").in("post_id", ids),
        ]);
        if (likesError) throw likesError;
        if (commentsError) throw commentsError;
        const replyTotals: Record<string, number> = {};
        (commentRows ?? []).forEach((row: { post_id: string }) => {
          replyTotals[row.post_id] = (replyTotals[row.post_id] ?? 0) + 1;
        });
        setReplyCounts(replyTotals);

        const counts: Record<string, number> = {};
        const mine: string[] = [];
        (likeRows ?? []).forEach((row: { post_id: string; user_id: string; device_id: string | null }) => {
          counts[row.post_id] = (counts[row.post_id] ?? 0) + 1;
          if (row.device_id === currentDeviceId || (user && row.user_id === user.id)) mine.push(row.post_id);
        });
        setLikeCounts(counts);
        setLiked(mine);
      } else {
        setLikeCounts({});
        setLiked([]);
        setReplyCounts({});
      }
    } catch (err) {
      console.error("Community feed loading error:", err);
      setError(err && typeof err === "object" && "message" in err
        ? String(err.message)
        : "The community feed could not be loaded. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => { void loadFeed(); }, [loadFeed]);

  async function publish() {
    const content = draft.trim();
    if ((!content && !mediaFile) || posting) return;
    if (!userId || membership?.status !== "active") {
      setError("You need an approved, active community membership to post.");
      return;
    }

    setPosting(true);
    setError("");
    setNotice("");
    let uploadedPath: string | null = null;

    try {
      let mediaUrl: string | null = null;
      let mediaType: "image" | "video" | null = null;

      if (mediaFile) {
        const extension = mediaFile.name.split(".").pop()?.toLowerCase()
          || (mediaFile.type === "image/png" ? "png" : "bin");
        uploadedPath = `${userId}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("community-media")
          .upload(uploadedPath, mediaFile, {
            cacheControl: "3600",
            upsert: false,
            contentType: mediaFile.type,
          });
        if (uploadError) throw uploadError;

        const { data: publicUrl } = supabase.storage
          .from("community-media")
          .getPublicUrl(uploadedPath);
        mediaUrl = publicUrl.publicUrl;
        mediaType = mediaFile.type.startsWith("video/") ? "video" : "image";
      }

      const { error: insertError } = await supabase.from("community_posts").insert({
        author_id: userId,
        author_name: membership.display_name,
        chapter: membership.chapter,
        content: content || (mediaType === "video"
          ? "Shared a video with the Famz."
          : "Shared a photo with the Famz."),
        media_url: mediaUrl,
        media_type: mediaType,
        status: "pending",
      });
      if (insertError) throw insertError;

      setDraft("");
      clearMedia();
      setNotice("Your update has been submitted. It will appear in the feed after admin approval.");
    } catch (err) {
      if (uploadedPath) {
        await supabase.storage.from("community-media").remove([uploadedPath]);
      }
      console.error("Community post submission error:", err);
      setError(err && typeof err === "object" && "message" in err
        ? String(err.message)
        : "Your post could not be submitted. Please try again.");
    } finally {
      setPosting(false);
    }
  }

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

  async function toggleLike(postId: string) {
    let actorId = userId;
    try {
      if (!actorId) actorId = await ensureGuestSession();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start guest access.");
      return;
    }
    const alreadyLiked = liked.includes(postId);
    setLiked((current) => alreadyLiked ? current.filter((id) => id !== postId) : [...current, postId]);
    setLikeCounts((current) => ({
      ...current,
      [postId]: Math.max(0, (current[postId] ?? 0) + (alreadyLiked ? -1 : 1)),
    }));
    const currentDeviceId = deviceId ?? getCommunityDeviceId();
    setDeviceId(currentDeviceId);
    const result = await supabase.rpc("toggle_community_hype", {
      p_post_id: postId,
      p_device_id: currentDeviceId,
      p_action: alreadyLiked ? "remove" : "add",
    });
    if (result.error || !result.data?.success) {
      setLiked((current) => alreadyLiked ? [...current, postId] : current.filter((id) => id !== postId));
      setLikeCounts((current) => ({
        ...current,
        [postId]: Math.max(0, (current[postId] ?? 0) + (alreadyLiked ? 1 : -1)),
      }));
      setError(result.error?.message || result.data?.message || "Your HYPE could not be saved.");
    }
  }

  async function toggleComments(postId: string) {
    if (activeComments === postId) {
      setActiveComments(null);
      return;
    }
    setActiveComments(postId);
    setCommentDraft("");
    setCommentLoading(true);
    setError("");
    try {
      const { data, error: commentsError } = await supabase
        .from("community_comments")
        .select("id, post_id, author_id, author_name, content, created_at")
        .eq("post_id", postId)
        .order("created_at", { ascending: true });
      if (commentsError) throw commentsError;
      const loadedComments = (data ?? []) as CommunityComment[];
      setComments((current) => ({ ...current, [postId]: loadedComments }));
      setReplyCounts((current) => ({ ...current, [postId]: loadedComments.length }));
    } catch (err) {
      setError(err && typeof err === "object" && "message" in err
        ? String(err.message)
        : "Comments could not be loaded.");
    } finally {
      setCommentLoading(false);
    }
  }

  async function submitComment(postId: string) {
    const content = commentDraft.trim();
    if (!content || commentSending) return;
    let actorId = userId;
    try {
      if (!actorId) actorId = await ensureGuestSession();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start guest access.");
      return;
    }
    setCommentSending(true);
    setError("");
    try {
      const { data, error: insertError } = await supabase
        .from("community_comments")
        .insert({
          post_id: postId,
          author_id: actorId,
          author_name: membership?.status === "active" ? membership.display_name : "Guest",
          content,
        })
        .select("id, post_id, author_id, author_name, content, created_at")
        .single();
      if (insertError) throw insertError;
      setComments((current) => ({
        ...current,
        [postId]: [...(current[postId] ?? []), data as CommunityComment],
      }));
      setReplyCounts((current) => ({ ...current, [postId]: (current[postId] ?? 0) + 1 }));
      setCommentDraft("");
    } catch (err) {
      setError(err && typeof err === "object" && "message" in err
        ? String(err.message)
        : "Your reply could not be submitted.");
    } finally {
      setCommentSending(false);
    }
  }

  async function copyPost(postId: string) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/community/${postId}`);
      setNotice("Post link copied.");
    } catch {
      setError("Could not copy the post link on this browser.");
    }
    setOpenMenu(null);
  }


  const canPost = Boolean(userId && membership?.status === "active");

  return (
    <>
      <style jsx>{`
        .feed-feedback { margin: 0 0 14px; padding: 12px 14px; border-radius: 10px; font-size: 12px; line-height: 1.6; }
        .feed-feedback.error { color: #ff8585; background: rgba(255,80,80,.1); }
        .feed-feedback.success { color: #c7ff00; background: rgba(199,255,0,.09); }
        .feed-gate { margin: 8px 0 0; color: #999; font-size: 11px; line-height: 1.6; }
        .feed-submit:disabled { opacity: .55; cursor: not-allowed; }
        .media-picker-row { display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-top:10px; }
        .media-pick { display:inline-flex; align-items:center; gap:7px; padding:9px 12px; border:1px solid #39393d; border-radius:9px; color:#d5ff59; background:#171719; font-size:11px; cursor:pointer; }
        .media-pick:disabled { opacity:.5; cursor:not-allowed; }
        .media-hint { color:#888; font-size:10px; }
        .media-preview { position:relative; width:min(100%,280px); margin-top:12px; overflow:hidden; border:1px solid #333; border-radius:12px; background:#080808; }
        .media-preview img, .media-preview video { display:block; width:100%; max-height:220px; object-fit:contain; }
        .media-remove { position:absolute; top:7px; right:7px; display:grid; place-items:center; width:28px; height:28px; border:0; border-radius:50%; color:#fff; background:rgba(0,0,0,.75); cursor:pointer; }
        .feed-loading, .feed-empty { padding: 38px 18px; color: #999; text-align: center; font-size: 13px; }
        .feed-loading :global(svg) { margin: 0 auto 10px; color: #c7ff00; }
        .feed-media { max-width: 100%; max-height: 420px; margin: 14px 0; overflow: hidden; border-radius: 12px; background: #090909; }
        .feed-media img, .feed-media video { display: block; width: 100%; max-height: 420px; object-fit: contain; }
        .feed-post { min-width: 0; overflow-wrap: anywhere; cursor: pointer; }
        .feed-post:focus-visible { outline: 2px solid var(--lime); outline-offset: 4px; }
        .post-open-author { display: inline-flex; align-items: center; gap: 11px; min-width: 0; color: inherit; text-decoration: none; }
        .post-author-copy { display: grid; gap: 3px; min-width: 0; }
        .post-open-author:hover b, .post-open-content:hover .post-view-link { color: var(--lime); }
        .post-open-content { display: block; color: inherit; text-decoration: none; }
        .post-open-content > p { white-space: pre-wrap; }
        .post-view-link { display: inline-block; margin: 2px 0 5px; color: #999; font-size: 11px; font-weight: 700; letter-spacing: .03em; transition: color .2s ease; }
        .post-head { position: relative; }
        .post-menu-button { margin-left: auto; display: grid; place-items: center; width: 36px; height: 36px; border: 1px solid #343438; border-radius: 50%; background: #1c1c1f; color: #bbb; cursor: pointer; }
        .post-menu-panel { position: absolute; top: 42px; right: 0; z-index: 5; min-width: 170px; padding: 6px; border: 1px solid #38383b; border-radius: 12px; background: #1a1a1d; box-shadow: 0 12px 30px #0009; }
        .post-menu-panel button { display: flex; align-items: center; gap: 9px; width: 100%; padding: 10px; border: 0; border-radius: 8px; background: transparent; color: #ddd; text-align: left; font-size: 12px; cursor: pointer; }
        .post-menu-panel button:hover { background: #29292d; }
        .feed-post-actions button, .feed-post-actions .reply-trigger { display: inline-flex; align-items: center; gap: 7px; border: 0; background: transparent; color: inherit; padding: 0; cursor: pointer; font: inherit; }
        .feed-post-actions button.is-liked { color: #c7ff00; }
        .comment-panel { margin-top: 16px; padding-top: 14px; border-top: 1px solid #303034; }
        .comment-list { display: grid; gap: 12px; margin-bottom: 14px; }
        .comment-item { padding: 10px 12px; border-radius: 10px; background: #1c1c1f; }
        .comment-item strong { display: block; margin-bottom: 4px; color: #f0f0f0; font-size: 11px; }
        .comment-item p { margin: 0; color: #c5c5c8; font-size: 12px; line-height: 1.55; overflow-wrap: anywhere; }
        .comment-item time { display: block; margin-top: 5px; color: #777; font-size: 10px; }
        .comment-form { display: flex; gap: 8px; align-items: flex-end; }
        .comment-form textarea { flex: 1; min-width: 0; min-height: 42px; max-height: 110px; resize: vertical; padding: 10px 12px; border: 1px solid #38383b; border-radius: 10px; outline: none; background: #101012; color: #fff; font: inherit; font-size: 12px; }
        .comment-form button { display: grid; place-items: center; width: 42px; height: 42px; flex: 0 0 42px; border: 0; border-radius: 10px; background: var(--lime); color: #080808; cursor: pointer; }
        .comment-form button:disabled { opacity: .5; cursor: not-allowed; }
        .comment-empty, .comment-login { color: #888; font-size: 11px; line-height: 1.5; }
        .feed-refresh { display: inline-flex; align-items: center; gap: 8px; align-self: center; padding: 10px 14px; border: 1px solid #343438; border-radius: 30px; background: #171719; color: #aaa; font-size: 11px; cursor: pointer; }\n        .feed-aside { min-width: 0; }
        .aside-card { min-width: 0; overflow-wrap: anywhere; }
        .aside-card h3 { overflow-wrap: anywhere; }
        @media (max-width: 760px) {
          .feed-layout { grid-template-columns: minmax(0,1fr); gap: 18px; padding-top: 22px; padding-bottom: 38px; }
          .feed-main { min-width: 0; }
          .composer { align-items: flex-start; padding: 15px; }
          .composer .avatar { flex: 0 0 42px; }
          .composer-content { min-width: 0; }
          .composer-actions { gap: 12px; align-items: flex-start; flex-wrap: wrap; }
          .composer-actions button { display: inline-flex; align-items: center; justify-content: center; gap: 7px; }
          .feed-aside { display: grid; grid-template-columns: minmax(0,1fr); gap: 12px; }
          .feed-aside .aside-card { padding: 18px; }
          .feed-aside .lime-card { min-height: 0; }
          .feed-post { padding: 16px; }
          .feed-post-actions { gap: 20px; flex-wrap: wrap; }
        }
        @media (max-width: 390px) {
          .composer { gap: 10px; }
          .composer .avatar { width: 36px; height: 36px; flex-basis: 36px; }
          .composer-actions { flex-direction: column; }
          .composer-actions button { width: 100%; }
        }
      `}</style>

      <PageIntro eyebrow="THE FAMZ ARE HERE" title="COMMUNITY" accent="FEED."
        copy="Rehearsal gist, dance clips, shout-outs and the latest moves from both hubs." />

      <section className="wrap feed-layout">
        <div className="feed-main">
          <div className="composer">
            <div className="avatar">{membership?.display_name?.charAt(0).toUpperCase() || "F"}</div>
            <div className="composer-content">
              <textarea value={draft} onChange={(event) => setDraft(event.target.value.slice(0, 3000))}
                placeholder={canPost ? "Drop a dance update for the Famz..." : "Join and get approved to post with the Famz..."}
                maxLength={3000} disabled={!canPost || posting} />
              <input ref={fileInputRef} type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                hidden onChange={(event) => chooseMedia(event.target.files?.[0])}
                disabled={!canPost || posting} />
              <div className="media-picker-row">
                <button className="media-pick" type="button"
                  onClick={() => fileInputRef.current?.click()} disabled={!canPost || posting}>
                  <ImagePlus size={15} /> Add photo or video
                </button>
                <span className="media-hint">Images up to 10 MB · Videos up to 100 MB</span>
              </div>
              {mediaPreview && mediaFile && (
                <div className="media-preview">
                  {mediaFile.type.startsWith("video/")
                    ? <video src={mediaPreview} controls />
                    : <img src={mediaPreview} alt="Selected community upload preview" />}
                  <button className="media-remove" type="button" onClick={clearMedia}
                    aria-label="Remove selected media"><X size={15} /></button>
                </div>
              )}
              <div className="composer-actions">
                <span>{draft.length}/3000 characters</span>
                <button className="feed-submit" type="button" onClick={publish}
                  disabled={!canPost || (!draft.trim() && !mediaFile) || posting}>
                  {posting ? <Loader2 size={15} className="spin" /> : <Send size={15} />}
                  {posting ? "Submitting..." : "Submit for review"}
                </button>
              </div>
              {!userId && <p className="feed-gate"><LogIn size={13} /> Viewing is open to everyone. Join and get approved to publish posts.</p>}
              {userId && membership?.status === "pending" && <p className="feed-gate">Your membership is awaiting administrator approval. Posting will unlock once approved.</p>}
              {userId && membership?.status === "suspended" && <p className="feed-gate">Your community membership is currently suspended. Contact an administrator for assistance.</p>}
              {userId && !membership && <p className="feed-gate">You're browsing as a guest. Guest accounts can reply and HYPE, but cannot publish posts.</p>}
            </div>
          </div>

          {error && <p className="feed-feedback error" role="alert">{error}</p>}
          {notice && <p className="feed-feedback success" role="status">{notice}</p>}

          {loading ? (
            <div className="feed-loading"><Loader2 size={22} className="spin" /><p>Loading the Famz feed...</p></div>
          ) : items.length === 0 ? (
            <div className="feed-empty">No approved community updates yet. Be the first to share once your membership is active.</div>
          ) : items.map((post) => (
            <article
              className="feed-post"
              id={`post-${post.id}`}
              key={post.id}
              role="link"
              tabIndex={0}
              aria-label={`Open community post by ${post.author_name}`}
              onClick={(event) => {
                const target = event.target as HTMLElement;
                if (target.closest("button, a, textarea, input, form, video")) return;
                router.push(`/community/${post.id}`);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  const target = event.target as HTMLElement;
                  if (target.closest("button, a, textarea, input, form, video")) return;
                  event.preventDefault();
                  router.push(`/community/${post.id}`);
                }
              }}
            >
              <div className="post-head">
                <Link className="post-open-author" href={`/community/${post.id}`} aria-label={`View post by ${post.author_name}`}>
                  <span className="avatar">{post.author_name.charAt(0).toUpperCase()}</span>
                  <span className="post-author-copy">
                    <b>{post.author_name}</b>
                    <small>{post.chapter || "KIMNATION FAMZ"} · {formatPostTime(post.created_at)}</small>
                  </span>
                </Link>
                <button className="post-menu-button" type="button" aria-label="Post options"
                  aria-expanded={openMenu === post.id}
                  onClick={() => setOpenMenu((current) => current === post.id ? null : post.id)}>
                  <MoreHorizontal size={19} />
                </button>
                {openMenu === post.id && (
                  <div className="post-menu-panel">
                    <button type="button" onClick={() => void copyPost(post.id)}><Copy size={14} /> Copy post link</button>
                    <button type="button" onClick={() => setOpenMenu(null)}><X size={14} /> Close menu</button>
                  </div>
                )}
              </div>
              <Link className="post-open-content" href={`/community/${post.id}`} aria-label="Open full post and replies">
                <p>{post.content}</p>
                {post.media_url && (
                  <div className="feed-media">
                    {post.media_type === "video" ? <video src={post.media_url} controls preload="metadata" />
                      : post.media_type === "image" ? <img src={post.media_url} alt={`Community post by ${post.author_name}`} />
                      : <span>View attachment</span>}
                  </div>
                )}
                <span className="post-view-link">View post &amp; all replies →</span>
              </Link>
              <div className="post-actions feed-post-actions">
                <button type="button" className={liked.includes(post.id) ? "is-liked" : ""}
                  aria-pressed={liked.includes(post.id)} onClick={() => void toggleLike(post.id)}>
                  <Heart size={16} fill={liked.includes(post.id) ? "currentColor" : "none"} />
                  {likeCounts[post.id] ?? 0} HYPE
                </button>
                <button className="reply-trigger" type="button" aria-expanded={activeComments === post.id}
                  onClick={() => void toggleComments(post.id)}>
                  <MessageCircle size={16} /> REPLIES ({replyCounts[post.id] ?? comments[post.id]?.length ?? 0})
                </button>
              </div>
              {activeComments === post.id && (
                <div className="comment-panel">
                  {commentLoading ? <p className="comment-empty">Loading replies…</p> : (
                    <div className="comment-list">
                      {(comments[post.id] ?? []).length ? comments[post.id].map((comment) => (
                        <div className="comment-item" key={comment.id}>
                          <strong>{comment.author_name}</strong>
                          <p>{comment.content}</p>
                          <time>{formatPostTime(comment.created_at)}</time>
                        </div>
                      )) : <p className="comment-empty">No replies yet. Start the conversation.</p>}
                    </div>
                  )}
                  {canPost ? (
                    <form className="comment-form" onSubmit={(event) => { event.preventDefault(); void submitComment(post.id); }}>
                      <textarea value={commentDraft} maxLength={1000} rows={2}
                        onChange={(event) => setCommentDraft(event.target.value)}
                        placeholder="Write a reply…" aria-label="Write a reply" />
                      <button type="submit" disabled={!commentDraft.trim() || commentSending} aria-label="Send reply">
                        {commentSending ? <Loader2 size={17} className="spin" /> : <Send size={17} />}
                      </button>
                    </form>
                  ) : <form className="comment-form" onSubmit={(event) => { event.preventDefault(); void submitComment(post.id); }}>
                    <textarea value={commentDraft} maxLength={1000} rows={2}
                      onChange={(event) => setCommentDraft(event.target.value)}
                      placeholder="Reply as Guest…" aria-label="Write a reply" />
                    <button type="submit" disabled={!commentDraft.trim() || commentSending} aria-label="Send reply">
                      {commentSending ? <Loader2 size={17} className="spin" /> : <Send size={17} />}
                    </button>
                  </form>}
                </div>
              )}
            </article>
          ))}
          {!loading && items.length > 0 && (
            <button type="button" className="feed-refresh" onClick={() => void loadFeed()}>
              <RefreshCw size={14} /> Refresh feed
            </button>
          )}
        </div>

        <aside className="feed-aside">
          <div className="aside-card">
            <span className="eyebrow">YOUR CHAPTER</span>
            <h3>Find your hub.</h3>
            <p>Connect with dancers in Malete and Lagos.</p>
            <div className="hub-row">◉ KWASU · MALETE</div>
            <div className="hub-row">◉ LAGOS CHAPTER</div>
          </div>
          <div className="aside-card lime-card">
            <span className="eyebrow">WEEKLY CHALLENGE</span>
            <h3>#KimnationMaleteStep</h3>
            <p>Record your version and tag the Famz.</p>
            <a href="/">See challenge →</a>
          </div>
        </aside>
      </section>
    </>
  );
}
