"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Heart,
  MessageCircle,
  Loader2,
  MoreHorizontal,
  Send,
  Copy,
  ExternalLink,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getCommunityDeviceId } from "@/lib/community-device";
import { SectionHeading } from "../ui/SectionHeading";

type PreviewPost = {
  id: string;
  author_id: string;
  author_name: string;
  chapter: string | null;
  content: string;
  media_url: string | null;
  media_type: "image" | "video" | null;
  created_at: string;
};

type PreviewComment = {
  id: string;
  post_id: string;
  author_id: string;
  author_name: string;
  content: string;
  created_at: string;
};

type Membership = {
  display_name: string;
  status: "pending" | "active" | "suspended";
};

function formatPreviewTime(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Recently";

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
  }).format(date);
}

export function CommunityPreview() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const [posts, setPosts] = useState<PreviewPost[]>([]);
  const [loading, setLoading] = useState(true);

  const [userId, setUserId] = useState<string | null>(null);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [membership, setMembership] = useState<Membership | null>(null);

  const [liked, setLiked] = useState<string[]>([]);
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [replyCounts, setReplyCounts] = useState<Record<string, number>>({});

  const [activeComments, setActiveComments] = useState<string | null>(null);
  const [comments, setComments] = useState<Record<string, PreviewComment[]>>(
    {},
  );
  const [commentDraft, setCommentDraft] = useState("");

  const [commentLoading, setCommentLoading] = useState(false);
  const [commentSending, setCommentSending] = useState(false);

  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");

  // Load public posts, likes and existing reply counts.
  const loadPosts = useCallback(async () => {
    setLoading(true);

    const [authResult, postsResult] = await Promise.all([
      supabase.auth.getSession(),

      supabase
        .from("community_posts")
        .select(
          "id, author_id, author_name, chapter, content, media_url, media_type, created_at",
        )
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(3),
    ]);

    // Visitors without an account can still view published posts.
    if (postsResult.error) {
      console.error(
        "Homepage community preview loading error:",
        postsResult.error,
      );

      setPosts([]);
      setLoading(false);
      return;
    }

    const rows = (postsResult.data ?? []) as PreviewPost[];
    const user = authResult.data.session?.user ?? null;
    const currentDeviceId = getCommunityDeviceId();
    setDeviceId(currentDeviceId);

    setPosts(rows);
    setUserId(user?.id ?? null);

    // Load membership separately from public post access.
    if (user) {
      const { data: member, error: memberError } = await supabase
        .from("community_members")
        .select("display_name, status")
        .eq("user_id", user.id)
        .maybeSingle();

      if (memberError) {
        console.error("Community preview membership error:", memberError);
      }

      setMembership((member as Membership | null) ?? null);
    } else {
      setMembership(null);
    }

    if (rows.length) {
      const ids = rows.map((post) => post.id);

      const [
        { data: likeRows, error: likesError },
        { data: commentRows, error: commentsError },
      ] = await Promise.all([
        supabase
          .from("community_likes")
          .select("post_id, user_id, device_id")
          .in("post_id", ids),

        supabase
          .from("community_comments")
          .select("post_id")
          .in("post_id", ids),
      ]);

      // Preserve the existing reply-count implementation.
      if (commentsError) {
        console.error("Community preview comment counts error:", commentsError);
      } else {
        const replyTotals: Record<string, number> = {};

        (commentRows ?? []).forEach((row: { post_id: string }) => {
          replyTotals[row.post_id] = (replyTotals[row.post_id] ?? 0) + 1;
        });

        setReplyCounts(replyTotals);
      }

      if (likesError) {
        console.error("Community preview likes error:", likesError);
      } else {
        const counts: Record<string, number> = {};
        const mine: string[] = [];

        (likeRows ?? []).forEach(
          (row: { post_id: string; user_id: string; device_id: string | null }) => {
            counts[row.post_id] = (counts[row.post_id] ?? 0) + 1;

            if (row.device_id === currentDeviceId || (user && row.user_id === user.id)) {
              mine.push(row.post_id);
            }
          },
        );

        setLikeCounts(counts);
        setLiked(mine);
      }
    } else {
      setLikeCounts({});
      setLiked([]);
      setReplyCounts({});
    }

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  // Create an anonymous Supabase identity for visitors.
  // Existing signed-in users retain their own identity.
  async function ensureVisitorSession() {
    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();

    if (sessionError) {
      throw sessionError;
    }

    if (sessionData.session?.user) {
      setUserId(sessionData.session.user.id);
      return sessionData.session.user.id;
    }

    const { data, error } = await supabase.auth.signInAnonymously();

    if (error) {
      throw new Error(
        "Guest access is unavailable. Please enable Anonymous Sign-Ins in Supabase Authentication settings.",
      );
    }

    if (!data.user) {
      throw new Error("Could not start guest access. Please try again.");
    }

    setUserId(data.user.id);

    return data.user.id;
  }

  // HYPE and unlike are available to guests and registered users.
  async function toggleLike(postId: string) {
    let actorId = userId;

    try {
      if (!actorId) {
        actorId = await ensureVisitorSession();
      }
    } catch (error) {
      setFeedback(
        error instanceof Error
          ? error.message
          : "Could not start guest access.",
      );
      return;
    }

    const currentDeviceId = deviceId ?? getCommunityDeviceId();
    setDeviceId(currentDeviceId);
    const alreadyLiked = liked.includes(postId);

    // Optimistic update.
    setLiked((current) =>
      alreadyLiked
        ? current.filter((id) => id !== postId)
        : [...current, postId],
    );

    setLikeCounts((current) => ({
      ...current,
      [postId]: Math.max(0, (current[postId] ?? 0) + (alreadyLiked ? -1 : 1)),
    }));

    const result = await supabase.rpc("toggle_community_hype", {
      p_post_id: postId,
      p_device_id: currentDeviceId,
      p_action: alreadyLiked ? "remove" : "add",
    });

    if (result.error || !result.data?.success) {
      // Restore the previous state if the database rejects the action.
      setLiked((current) =>
        alreadyLiked
          ? [...current, postId]
          : current.filter((id) => id !== postId),
      );

      setLikeCounts((current) => ({
        ...current,
        [postId]: Math.max(0, (current[postId] ?? 0) + (alreadyLiked ? 1 : -1)),
      }));

      setFeedback(
        result.error?.message || result.data?.message ||
          "Your hype could not be saved. Please try again.",
      );
    } else {
      setFeedback("");
    }
  }

  // Load replies when the visitor opens the replies section.
  async function toggleComments(postId: string) {
    if (activeComments === postId) {
      setActiveComments(null);
      return;
    }

    setActiveComments(postId);
    setCommentDraft("");
    setCommentLoading(true);

    const { data, error } = await supabase
      .from("community_comments")
      .select("id, post_id, author_id, author_name, content, created_at")
      .eq("post_id", postId)
      .order("created_at", { ascending: true });

    if (error) {
      setFeedback(error.message || "Replies could not be loaded.");
    } else {
      const loaded = (data ?? []) as PreviewComment[];

      setComments((current) => ({
        ...current,
        [postId]: loaded,
      }));

      setReplyCounts((current) => ({
        ...current,
        [postId]: loaded.length,
      }));
    }

    setCommentLoading(false);
  }

  // Guests can comment as Guest. Active members use their display name.
  async function submitComment(postId: string) {
    const content = commentDraft.trim();

    if (!content || commentSending) return;

    let actorId = userId;

    try {
      if (!actorId) {
        actorId = await ensureVisitorSession();
      }
    } catch (error) {
      setFeedback(
        error instanceof Error
          ? error.message
          : "Could not start guest access.",
      );
      return;
    }

    setCommentSending(true);

    const authorName =
      membership?.status === "active" ? membership.display_name : "Guest";

    const { data, error } = await supabase
      .from("community_comments")
      .insert({
        post_id: postId,
        author_id: actorId,
        author_name: authorName,
        content,
      })
      .select("id, post_id, author_id, author_name, content, created_at")
      .single();

    if (error) {
      setFeedback(error.message || "Your reply could not be submitted.");
    } else {
      setComments((current) => ({
        ...current,
        [postId]: [...(current[postId] ?? []), data as PreviewComment],
      }));

      setReplyCounts((current) => ({
        ...current,
        [postId]: (current[postId] ?? 0) + 1,
      }));

      setCommentDraft("");
      setFeedback("");
    }

    setCommentSending(false);
  }

  async function copyPostLink(postId: string) {
    const url = `${window.location.origin}/community/${postId}`;

    try {
      await navigator.clipboard.writeText(url);
      setFeedback("Post link copied.");
    } catch {
      setFeedback(
        "Copying is unavailable in this browser. Open the full community post instead.",
      );
    }

    setOpenMenu(null);
  }

  return (
    <>
      <style jsx>{`
        .community-preview-grid {
          display: grid;
          grid-template-columns: repeat(
            auto-fit,
            minmax(min(100%, 360px), 520px)
          );
          justify-content: start;
          gap: 16px;
        }

        .preview-card {
          min-width: 0;
          position: relative;
          cursor: pointer;
        }

        .preview-card:focus-visible {
          outline: 2px solid var(--lime);
          outline-offset: 4px;
        }

        .preview-menu-wrap {
          margin-left: auto;
          position: relative;
        }

        .preview-menu-button {
          display: grid;
          place-items: center;
          width: 34px;
          height: 34px;
          border: 1px solid #343438;
          border-radius: 50%;
          background: #1c1c1f;
          color: #bbb;
          cursor: pointer;
        }

        .preview-menu-panel {
          position: absolute;
          top: 40px;
          right: 0;
          z-index: 10;
          min-width: 180px;
          padding: 6px;
          border: 1px solid #38383b;
          border-radius: 12px;
          background: #1a1a1d;
          box-shadow: 0 12px 30px #0009;
        }

        .preview-menu-panel a,
        .preview-menu-panel button {
          display: flex;
          align-items: center;
          gap: 9px;
          width: 100%;
          padding: 10px;
          border: 0;
          border-radius: 8px;
          background: transparent;
          color: #ddd;
          text-align: left;
          font-size: 12px;
          cursor: pointer;
          text-decoration: none;
        }

        .preview-menu-panel a:hover,
        .preview-menu-panel button:hover {
          background: #29292d;
        }

        .preview-post-copy {
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
          overflow-wrap: anywhere;
        }

        .preview-media {
          height: 180px;
          margin-top: 12px;
          overflow: hidden;
          border-radius: 12px;
          background: #090909;
        }

        .preview-media img,
        .preview-media video {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .preview-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 20px;
          padding-top: 14px;
          color: #a4a4a8;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.5px;
        }

        .preview-actions button {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 0;
          border: 0;
          background: transparent;
          color: inherit;
          font: inherit;
          cursor: pointer;
        }

        .preview-actions button.is-liked {
          color: #c7ff00;
        }

        .preview-comments {
          margin-top: 14px;
          padding-top: 13px;
          border-top: 1px solid #303034;
        }

        .preview-comment-list {
          display: grid;
          gap: 9px;
          margin-bottom: 12px;
        }

        .preview-comment {
          padding: 9px 11px;
          border-radius: 9px;
          background: #1c1c1f;
        }

        .preview-comment strong {
          display: block;
          margin-bottom: 3px;
          color: #eee;
          font-size: 11px;
        }

        .preview-comment p {
          margin: 0;
          color: #c5c5c8;
          font-size: 12px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        .preview-comment-form {
          display: flex;
          align-items: flex-end;
          gap: 8px;
        }

        .preview-comment-form textarea {
          flex: 1;
          min-width: 0;
          min-height: 42px;
          max-height: 100px;
          padding: 10px;
          border: 1px solid #38383b;
          border-radius: 9px;
          background: #101012;
          color: #fff;
          font: inherit;
          resize: vertical;
        }

        .preview-comment-form button {
          display: grid;
          place-items: center;
          width: 40px;
          height: 40px;
          border: 0;
          border-radius: 9px;
          background: var(--lime);
          color: #080808;
          cursor: pointer;
        }

        .preview-comment-form button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .preview-feedback {
          margin: 10px 0 0;
          color: #c7ff00;
          font-size: 11px;
          line-height: 1.5;
        }

        @media (max-width: 650px) {
          .community-preview-grid {
            grid-template-columns: minmax(0, 1fr);
          }

          .preview-media {
            height: auto;
            max-height: 320px;
          }

          .preview-media img,
          .preview-media video {
            height: auto;
            max-height: 320px;
            object-fit: contain;
          }
        }
      `}</style>

      <section className="section wrap">
        <div className="section-top">
          <SectionHeading
            eyebrow="THE PEOPLE MAKE THE MOVEMENT"
            title="COMMUNITY"
            accent="FEED."
            copy="Fresh clips, rehearsal moments and dance-floor gist from the Famz."
          />

          <Link className="text-link" href="/community">
            Open community <ArrowUpRight size={16} />
          </Link>
        </div>

        <div className="post-grid community-preview-grid">
          {loading ? (
            <div className="community-preview-state">
              <Loader2 size={19} className="spin" />
              Loading community updates...
            </div>
          ) : posts.length === 0 ? (
            <div className="community-preview-state">
              The Famz community is getting ready. Approved updates will appear
              here.
            </div>
          ) : (
            posts.map((post, index) => (
              <article
                className="post-card preview-card"
                key={post.id}
                role="link"
                tabIndex={0}
                aria-label={`Open community post by ${post.author_name}`}
                onClick={(event) => {
                  const target = event.target as HTMLElement;

                  if (
                    target.closest("button, a, textarea, input, form, video")
                  ) {
                    return;
                  }

                  router.push(`/community/${post.id}`);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    const target = event.target as HTMLElement;

                    if (
                      target.closest("button, a, textarea, input, form, video")
                    ) {
                      return;
                    }

                    event.preventDefault();
                    router.push(`/community/${post.id}`);
                  }
                }}
              >
                <div className="post-head">
                  <span className="avatar">
                    {post.author_name.charAt(0).toUpperCase()}
                  </span>

                  <div>
                    <b>{post.author_name}</b>
                    <small>
                      {post.chapter || "KIMNATION FAMZ"} ·{" "}
                      {formatPreviewTime(post.created_at)}
                    </small>
                  </div>

                  <div className="preview-menu-wrap">
                    <button
                      className="preview-menu-button"
                      type="button"
                      aria-label="Post options"
                      aria-expanded={openMenu === post.id}
                      onClick={() =>
                        setOpenMenu((current) =>
                          current === post.id ? null : post.id,
                        )
                      }
                    >
                      <MoreHorizontal size={19} />
                    </button>

                    {openMenu === post.id && (
                      <div className="preview-menu-panel">
                        <Link
                          href={`/community/${post.id}`}
                          onClick={() => setOpenMenu(null)}
                        >
                          <ExternalLink size={14} />
                          Open full post
                        </Link>

                        <button
                          type="button"
                          onClick={() => void copyPostLink(post.id)}
                        >
                          <Copy size={14} />
                          Copy post link
                        </button>

                        <button type="button" onClick={() => setOpenMenu(null)}>
                          <X size={14} />
                          Close menu
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <p className="preview-post-copy">{post.content}</p>

                {post.media_url ? (
                  <div className="preview-media">
                    {post.media_type === "video" ? (
                      <video src={post.media_url} controls preload="metadata" />
                    ) : (
                      <img
                        src={post.media_url}
                        alt={`Community update by ${post.author_name}`}
                      />
                    )}
                  </div>
                ) : (
                  <div className={`post-art art-${(index % 3) + 1}`}>
                    <span>
                      {index === 0
                        ? "FAMZ MOMENT"
                        : index === 1
                          ? "LAGOS ENERGY"
                          : "ONE CREW. ONE VIBE."}
                    </span>
                  </div>
                )}

                <div className="preview-actions">
                  <button
                    type="button"
                    className={liked.includes(post.id) ? "is-liked" : ""}
                    aria-pressed={liked.includes(post.id)}
                    onClick={() => void toggleLike(post.id)}
                  >
                    <Heart
                      size={16}
                      fill={liked.includes(post.id) ? "currentColor" : "none"}
                    />
                    {likeCounts[post.id] ?? 0} HYPE
                  </button>

                  <button
                    type="button"
                    aria-expanded={activeComments === post.id}
                    onClick={() => void toggleComments(post.id)}
                  >
                    <MessageCircle size={16} />
                    REPLIES (
                    {replyCounts[post.id] ?? comments[post.id]?.length ?? 0})
                  </button>
                </div>

                {activeComments === post.id && (
                  <div className="preview-comments">
                    {commentLoading ? (
                      <p className="preview-feedback">Loading replies…</p>
                    ) : (
                      <div className="preview-comment-list">
                        {(comments[post.id] ?? []).length ? (
                          comments[post.id].map((comment) => (
                            <div className="preview-comment" key={comment.id}>
                              <strong>{comment.author_name}</strong>
                              <p>{comment.content}</p>
                            </div>
                          ))
                        ) : (
                          <p className="preview-feedback">
                            No replies yet. Start the conversation.
                          </p>
                        )}
                      </div>
                    )}

                    <form
                      className="preview-comment-form"
                      onSubmit={(event) => {
                        event.preventDefault();
                        void submitComment(post.id);
                      }}
                    >
                      <textarea
                        value={commentDraft}
                        maxLength={1000}
                        rows={2}
                        onChange={(event) =>
                          setCommentDraft(event.target.value)
                        }
                        placeholder={
                          membership?.status === "active"
                            ? "Write a reply…"
                            : "Reply as Guest…"
                        }
                        aria-label="Write a reply"
                      />

                      <button
                        type="submit"
                        disabled={!commentDraft.trim() || commentSending}
                        aria-label="Send reply"
                      >
                        {commentSending ? (
                          <Loader2 size={16} className="spin" />
                        ) : (
                          <Send size={16} />
                        )}
                      </button>
                    </form>

                    {membership?.status !== "active" && (
                      <p className="preview-feedback">
                        Your reply will appear as Guest. Only approved members
                        can publish posts.
                      </p>
                    )}
                  </div>
                )}
              </article>
            ))
          )}
        </div>

        {feedback && (
          <p className="preview-feedback" role="status">
            {feedback}
          </p>
        )}
      </section>
    </>
  );
}
