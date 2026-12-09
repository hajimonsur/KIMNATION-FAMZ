"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Heart, MessageCircle, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { SectionHeading } from "../ui/SectionHeading";

type PreviewPost = {
  id: string;
  author_name: string;
  chapter: string | null;
  content: string;
  media_url: string | null;
  media_type: "image" | "video" | null;
  created_at: string;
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
  const [posts, setPosts] = useState<PreviewPost[]>([]);
  const [loading, setLoading] = useState(true);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("community_posts")
      .select("id, author_name, chapter, content, media_url, media_type, created_at")
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(3);

    if (error) {
      console.error("Homepage community preview loading error:", error);
      setPosts([]);
    } else {
      setPosts((data ?? []) as PreviewPost[]);
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  return (
    <>
      <style jsx>{`
        .community-preview-state {
          grid-column: 1 / -1;
          padding: 28px 18px;
          border: 1px solid #29292c;
          border-radius: 14px;
          color: #999;
          text-align: center;
          font-size: 12px;
        }
        .preview-media {
          height: 180px;
          margin-top: 12px;
          overflow: hidden;
          border-radius: 12px;
          background: #090909;
        }
        .preview-media img, .preview-media video {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .preview-post-copy {
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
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

        <div className="post-grid">
          {loading ? (
            <div className="community-preview-state"><Loader2 size={19} className="spin" /> Loading community updates...</div>
          ) : posts.length === 0 ? (
            <div className="community-preview-state">The Famz community is getting ready. Approved updates will appear here.</div>
          ) : (
            posts.map((post, index) => (
              <article className="post-card" key={post.id}>
                <div className="post-head">
                  <span className="avatar">{post.author_name.charAt(0).toUpperCase()}</span>
                  <div>
                    <b>{post.author_name}</b>
                    <small>{post.chapter || "KIMNATION FAMZ"} · {formatPreviewTime(post.created_at)}</small>
                  </div>
                  <span className="post-menu">•••</span>
                </div>
                <p className="preview-post-copy">{post.content}</p>
                {post.media_url ? (
                  <div className="preview-media">
                    {post.media_type === "video" ? (
                      <video src={post.media_url} controls preload="metadata" />
                    ) : (
                      <img src={post.media_url} alt={`Community update by ${post.author_name}`} />
                    )}
                  </div>
                ) : (
                  <div className={`post-art art-${(index % 3) + 1}`}>
                    <span>{index === 0 ? "FAMZ MOMENT" : index === 1 ? "LAGOS ENERGY" : "ONE CREW. ONE VIBE."}</span>
                  </div>
                )}
                <div className="post-actions">
                  <span><Heart size={16} /> HYPE</span>
                  <span><MessageCircle size={16} /> REPLIES</span>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </>
  );
}
