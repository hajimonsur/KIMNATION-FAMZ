"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Heart, MessageCircle, Send, Loader2, LogIn } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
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

function formatPostTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function CommunityFeed() {
  const supabase = useMemo(() => createClient(), []);
  const [items, setItems] = useState<CommunityPost[]>([]);
  const [membership, setMembership] = useState<Membership | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [liked, setLiked] = useState<string[]>([]);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [authResult, postsResult] = await Promise.all([
        supabase.auth.getUser(),
        supabase
          .from("community_posts")
          .select("id, author_id, author_name, chapter, content, media_url, media_type, status, created_at")
          .eq("status", "published")
          .order("created_at", { ascending: false }),
      ]);

      if (authResult.error) throw authResult.error;
      if (postsResult.error) throw postsResult.error;

      const user = authResult.data.user;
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

      setItems((postsResult.data ?? []) as CommunityPost[]);
    } catch (err) {
      console.error("Community feed loading error:", err);
      setError(
        err && typeof err === "object" && "message" in err
          ? String(err.message)
          : "The community feed could not be loaded. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  async function publish() {
    const content = draft.trim();
    if (!content || posting) return;

    if (!userId || membership?.status !== "active") {
      setError("You need an approved, active community membership to post.");
      return;
    }

    setPosting(true);
    setError("");
    setNotice("");

    try {
      const { error: insertError } = await supabase.from("community_posts").insert({
        author_id: userId,
        author_name: membership.display_name,
        chapter: membership.chapter,
        content,
        status: "pending",
      });

      if (insertError) throw insertError;

      setDraft("");
      setNotice("Your update has been submitted. It will appear in the feed after admin approval.");
    } catch (err) {
      console.error("Community post submission error:", err);
      setError(
        err && typeof err === "object" && "message" in err
          ? String(err.message)
          : "Your post could not be submitted. Please try again.",
      );
    } finally {
      setPosting(false);
    }
  }

  function toggleLike(postId: string) {
    setLiked((current) =>
      current.includes(postId)
        ? current.filter((id) => id !== postId)
        : [...current, postId],
    );
  }

  const canPost = Boolean(userId && membership?.status === "active");

  return (
    <>
      <style jsx>{`
        .feed-feedback {
          margin: 0 0 14px;
          padding: 12px 14px;
          border-radius: 10px;
          font-size: 12px;
          line-height: 1.6;
        }
        .feed-feedback.error {
          color: #ff8585;
          background: rgba(255, 80, 80, .1);
        }
        .feed-feedback.success {
          color: #c7ff00;
          background: rgba(199, 255, 0, .09);
        }
        .feed-gate {
          margin: 8px 0 0;
          color: #999;
          font-size: 11px;
          line-height: 1.6;
        }
        .feed-submit:disabled {
          opacity: .55;
          cursor: not-allowed;
        }
        .feed-loading, .feed-empty {
          padding: 38px 18px;
          color: #999;
          text-align: center;
          font-size: 13px;
        }
        .feed-loading :global(svg) { margin: 0 auto 10px; color: #c7ff00; }
        .feed-media {
          max-width: 100%;
          max-height: 420px;
          margin: 14px 0;
          overflow: hidden;
          border-radius: 12px;
          background: #090909;
        }
        .feed-media img, .feed-media video {
          display: block;
          width: 100%;
          max-height: 420px;
          object-fit: contain;
        }
        .feed-post-actions button { cursor: pointer; }
        @media (max-width: 650px) {
          .feed-post-actions { gap: 15px; flex-wrap: wrap; }
        }
      `}</style>

      <PageIntro
        eyebrow="THE FAMZ ARE HERE"
        title="COMMUNITY"
        accent="FEED."
        copy="Rehearsal gist, dance clips, shout-outs and the latest moves from both hubs."
      />

      <section className="wrap feed-layout">
        <div className="feed-main">
          <div className="composer">
            <div className="avatar">
              {membership?.display_name?.charAt(0).toUpperCase() || "F"}
            </div>
            <div className="composer-content">
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value.slice(0, 3000))}
                placeholder={canPost ? "Drop a dance update for the Famz..." : "Join and get approved to post with the Famz..."}
                maxLength={3000}
                disabled={!canPost || posting}
              />
              <div className="composer-actions">
                <span>{draft.length}/3000 characters</span>
                <button className="feed-submit" type="button" onClick={publish} disabled={!canPost || !draft.trim() || posting}>
                  {posting ? <Loader2 size={15} className="spin" /> : <Send size={15} />}
                  {posting ? "Submitting..." : "Submit for review"}
                </button>
              </div>
              {!userId && <p className="feed-gate"><LogIn size={13} /> Sign in with your community account to submit an update.</p>}
              {userId && membership?.status === "pending" && <p className="feed-gate">Your membership is awaiting administrator approval. Posting will unlock once approved.</p>}
              {userId && membership?.status === "suspended" && <p className="feed-gate">Your community membership is currently suspended. Contact an administrator for assistance.</p>}
              {userId && !membership && <p className="feed-gate">You do not have a community membership yet. Register to request access.</p>}
            </div>
          </div>

          {error && <p className="feed-feedback error" role="alert">{error}</p>}
          {notice && <p className="feed-feedback success" role="status">{notice}</p>}

          {loading ? (
            <div className="feed-loading"><Loader2 size={22} className="spin" /><p>Loading the Famz feed...</p></div>
          ) : items.length === 0 ? (
            <div className="feed-empty">No approved community updates yet. Be the first to share once your membership is active.</div>
          ) : (
            items.map((post) => (
              <article className="feed-post" key={post.id}>
                <div className="post-head">
                  <span className="avatar">{post.author_name.charAt(0).toUpperCase()}</span>
                  <div>
                    <b>{post.author_name}</b>
                    <small>{post.chapter || "KIMNATION FAMZ"} · {formatPostTime(post.created_at)}</small>
                  </div>
                  <span className="post-menu">•••</span>
                </div>
                <p>{post.content}</p>
                {post.media_url && (
                  <div className="feed-media">
                    {post.media_type === "video" ? (
                      <video src={post.media_url} controls preload="metadata" />
                    ) : post.media_type === "image" ? (
                      <img src={post.media_url} alt={`Community post by ${post.author_name}`} />
                    ) : (
                      <a href={post.media_url} target="_blank" rel="noreferrer">View attachment</a>
                    )}
                  </div>
                )}
                <div className="post-actions feed-post-actions">
                  <button type="button" onClick={() => toggleLike(post.id)}>
                    <Heart size={16} fill={liked.includes(post.id) ? "currentColor" : "none"} />
                    {liked.includes(post.id) ? "1" : "0"} HYPE
                  </button>
                  <span><MessageCircle size={16} /> REPLIES</span>
                </div>
              </article>
            ))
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
