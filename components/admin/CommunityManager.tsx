"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  MessageSquare,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  RefreshCw,
  Trash2,
  Eye,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const communityStyles = `
  .community-admin {
    width: 100%;
  }

  .community-stats {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 12px;
    margin: 28px 0;
  }

  .community-stat {
    min-width: 0;
    padding: 19px;
    border: 1px solid rgba(255,255,255,.09);
    border-radius: 14px;
    background: #111;
    display: flex;
    flex-direction: column;
    gap: 9px;
  }

  .community-stat svg {
    color: #c6ff00;
  }

  .community-stat span {
    color: #999;
    font-size: 12px;
  }

  .community-stat b {
    color: #fff;
    font-size: 27px;
  }

  .community-manager {
    overflow: hidden;
    border: 1px solid rgba(255,255,255,.09);
    border-radius: 16px;
    background: #101010;
  }

  .community-tabs {
    display: flex;
    gap: 8px;
    padding: 15px 20px;
    border-bottom: 1px solid rgba(255,255,255,.08);
  }

  .community-tabs button {
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 11px 17px;
    border-radius: 9px;
    color: #999;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
  }

  .community-tabs button.active {
    background: rgba(198,255,0,.12);
    color: #c6ff00;
  }

  .community-tabs button span {
    min-width: 20px;
    padding: 2px 6px;
    border-radius: 20px;
    background: rgba(255,255,255,.09);
    text-align: center;
    font-size: 11px;
  }

  .community-toolbar {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 18px 20px;
  }

  .community-toolbar label {
    display: flex;
    align-items: center;
    flex: 1;
    gap: 10px;
    padding: 11px 13px;
    border: 1px solid rgba(255,255,255,.1);
    border-radius: 9px;
    color: #888;
    background: #080808;
  }

  .community-toolbar input {
    width: 100%;
    min-width: 0;
    color: white;
    outline: none;
    background: transparent;
  }

  .community-toolbar select {
    padding: 11px 13px;
    border: 1px solid rgba(255,255,255,.1);
    border-radius: 9px;
    color: white;
    background: #080808;
    outline: none;
  }

  .community-record-list {
    padding: 0 20px 18px;
  }

  .community-record {
    display: flex;
    align-items: center;
    gap: 15px;
    padding: 17px 0;
    border-bottom: 1px solid rgba(255,255,255,.07);
  }

  .community-avatar {
    width: 43px;
    height: 43px;
    flex: 0 0 43px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: #c6ff00;
    color: #080808;
    font-size: 17px;
    font-weight: 900;
  }

  .community-record-main {
    display: flex;
    flex: 1;
    min-width: 0;
    flex-direction: column;
    gap: 5px;
  }

  .community-record-main b {
    color: #fff;
    font-size: 14px;
  }

  .community-record-main small {
    color: #888;
    font-size: 11px;
  }

  .community-id {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .community-status {
    padding: 6px 10px;
    border-radius: 30px;
    font-size: 10px;
    font-weight: 800;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .community-status.active {
    color: #42df91;
    background: rgba(36,210,125,.1);
  }

  .community-status.pending {
    color: #f5c45c;
    background: rgba(245,196,92,.1);
  }

  .community-status.suspended {
    color: #ff7777;
    background: rgba(255,80,80,.1);
  }

  .community-actions,
  .community-post-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .community-action {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 8px 11px;
    border-radius: 8px;
    font-size: 11px;
    font-weight: 800;
    cursor: pointer;
    transition: .2s;
    text-decoration: none;
  }

  .community-action:disabled {
    opacity: .5;
    cursor: not-allowed;
  }

  .community-action.approve {
    color: #c6ff00;
    background: rgba(198,255,0,.1);
  }

  .community-action.reject {
    color: #ff8585;
    background: rgba(255,80,80,.1);
  }

  .community-action.neutral {
    color: #ccc;
    background: rgba(255,255,255,.08);
  }

  .community-post-record {
    padding: 20px 0;
    border-bottom: 1px solid rgba(255,255,255,.08);
  }

  .community-post-top {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
  }

  .community-post-top > div {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .community-post-top b {
    color: white;
    font-size: 14px;
  }

  .community-post-top small {
    color: #888;
    font-size: 11px;
  }

  .community-post-content {
    margin: 15px 0;
    color: #ccc;
    font-size: 14px;
    line-height: 1.7;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .community-media {
    max-width: 440px;
    max-height: 340px;
    margin: 15px 0;
    overflow: hidden;
    border-radius: 12px;
    background: #080808;
  }

  .community-media img,
  .community-media video {
    display: block;
    width: 100%;
    max-height: 340px;
    object-fit: contain;
  }

  .community-media a {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 15px;
    color: #c6ff00;
  }

  .community-post-actions {
    margin-top: 16px;
  }

  .community-moderation-note {
    display: block;
    margin-top: 12px;
    color: #999;
  }

  .community-alert {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin: 0 20px 15px;
    padding: 13px 15px;
    border-radius: 9px;
    font-size: 13px;
    line-height: 1.6;
  }

  .community-alert.error {
    color: #ff8585;
    background: rgba(255,80,80,.1);
  }

  .community-alert.success {
    color: #c6ff00;
    background: rgba(198,255,0,.09);
  }

  .community-empty {
    display: flex;
    min-height: 180px;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    color: #888;
    text-align: center;
  }

  .community-empty svg {
    color: #c6ff00;
  }

  .community-list-footer {
    display: flex;
    justify-content: space-between;
    padding-top: 17px;
    color: #777;
    font-size: 11px;
  }

  @media(max-width: 1050px) {
    .community-stats {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  @media(max-width: 650px) {
    .community-stats {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .community-toolbar {
      align-items: stretch;
      flex-direction: column;
    }

    .community-record {
      align-items: flex-start;
      flex-wrap: wrap;
    }

    .community-record-main {
      flex-basis: calc(100% - 60px);
    }

    .community-record > .community-status {
      margin-left: 58px;
    }

    .community-actions {
      width: 100%;
      padding-left: 58px;
    }

    .community-post-top {
      flex-wrap: wrap;
    }

    .community-tabs {
      padding: 12px;
    }

    .community-tabs button {
      flex: 1;
      justify-content: center;
      padding: 10px 8px;
    }
  }
`;

type MemberStatus = "pending" | "active" | "suspended";
type PostStatus = "pending" | "published" | "rejected";
type Tab = "members" | "posts";

type CommunityMember = {
  id: string;
  user_id: string;
  display_name: string;
  chapter: string | null;
  status: MemberStatus;
  created_at: string;
};

type CommunityPost = {
  id: string;
  author_id: string;
  author_name: string;
  chapter: string | null;
  content: string;
  media_url: string | null;
  media_type: "image" | "video" | null;
  status: PostStatus;
  moderated_by: string | null;
  moderated_at: string | null;
  moderation_note: string | null;
  created_at: string;
};

export function CommunityManager() {
  const supabase = useMemo(() => createClient(), []);

  const [tab, setTab] = useState<Tab>("members");
  const [members, setMembers] = useState<CommunityMember[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      // Keep the queries parallel, but identify which table fails. Supabase
      // PostgREST errors are plain objects and may not pass instanceof Error.
      const [memberResult, postResult] = await Promise.all([
        supabase
          .from("community_members")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("community_posts")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);

      if (memberResult.error) {
        const issue = memberResult.error;
        console.error("Community members query failed:", {
          message: issue.message,
          code: issue.code,
          details: issue.details,
          hint: issue.hint,
        });
        throw new Error(
          `community_members query failed: ${issue.message}` +
            (issue.code ? ` (code: ${issue.code})` : "") +
            (issue.details ? ` — ${issue.details}` : "") +
            (issue.hint ? ` Hint: ${issue.hint}` : ""),
        );
      }

      if (postResult.error) {
        const issue = postResult.error;
        console.error("Community posts query failed:", {
          message: issue.message,
          code: issue.code,
          details: issue.details,
          hint: issue.hint,
        });
        throw new Error(
          `community_posts query failed: ${issue.message}` +
            (issue.code ? ` (code: ${issue.code})` : "") +
            (issue.details ? ` — ${issue.details}` : "") +
            (issue.hint ? ` Hint: ${issue.hint}` : ""),
        );
      }

      setMembers((memberResult.data ?? []) as CommunityMember[]);
      setPosts((postResult.data ?? []) as CommunityPost[]);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
            ? String((err as { message: unknown }).message)
            : String(err || "Unknown error while loading community records.");

      console.error("Community dashboard loading error:", {
        message,
        error: err,
      });
      setError(message || "Unable to load community records.");
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const pendingMembers = members.filter(
    (member) => member.status === "pending",
  ).length;

  const activeMembers = members.filter(
    (member) => member.status === "active",
  ).length;

  const suspendedMembers = members.filter(
    (member) => member.status === "suspended",
  ).length;

  const pendingPosts = posts.filter((post) => post.status === "pending").length;

  const publishedPosts = posts.filter(
    (post) => post.status === "published",
  ).length;

  const filteredMembers = members.filter((member) => {
    const matchesSearch =
      member.display_name.toLowerCase().includes(search.toLowerCase()) ||
      (member.chapter ?? "").toLowerCase().includes(search.toLowerCase());

    return matchesSearch && (filter === "all" || member.status === filter);
  });

  const filteredPosts = posts.filter((post) => {
    const matchesSearch =
      post.author_name.toLowerCase().includes(search.toLowerCase()) ||
      post.content.toLowerCase().includes(search.toLowerCase()) ||
      (post.chapter ?? "").toLowerCase().includes(search.toLowerCase());

    return matchesSearch && (filter === "all" || post.status === filter);
  });

  async function updateMemberStatus(
    member: CommunityMember,
    status: MemberStatus,
  ) {
    const action = status === "active" ? "approve/reactivate" : "suspend";

    if (
      !window.confirm(
        `Are you sure you want to ${action} ${member.display_name}?`,
      )
    ) {
      return;
    }

    setBusyId(member.id);
    setError("");
    setSuccess("");

    try {
      const { error } = await supabase
        .from("community_members")
        .update({
          status,
          updated_at: new Date().toISOString(),
        })
        .eq("id", member.id);

      if (error) throw error;

      setMembers((current) =>
        current.map((item) =>
          item.id === member.id ? { ...item, status } : item,
        ),
      );

      setSuccess(
        `${member.display_name} ${
          status === "active" ? "is now active." : "has been suspended."
        }`,
      );
    } catch (err) {
      console.error("Member status update error:", err);
      setError(
        err instanceof Error ? err.message : "Unable to update membership.",
      );
    } finally {
      setBusyId("");
    }
  }

  async function moderatePost(post: CommunityPost, status: PostStatus) {
    const action = status === "published" ? "approve" : "reject";

    if (!window.confirm(`Are you sure you want to ${action} this post?`)) {
      return;
    }

    setBusyId(post.id);
    setError("");
    setSuccess("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Administrator session has expired.");

      const now = new Date().toISOString();

      const { error } = await supabase
        .from("community_posts")
        .update({
          status,
          moderated_by: user.id,
          moderated_at: now,
          moderation_note:
            status === "rejected" ? "Rejected by administrator." : null,
          updated_at: now,
        })
        .eq("id", post.id);

      if (error) throw error;

      setPosts((current) =>
        current.map((item) =>
          item.id === post.id
            ? {
                ...item,
                status,
                moderated_by: user.id,
                moderated_at: now,
                moderation_note:
                  status === "rejected" ? "Rejected by administrator." : null,
              }
            : item,
        ),
      );

      setSuccess(
        status === "published"
          ? "Post approved and published successfully."
          : "Post rejected successfully.",
      );
    } catch (err) {
      console.error("Post moderation error:", err);
      setError(
        err instanceof Error ? err.message : "Unable to moderate this post.",
      );
    } finally {
      setBusyId("");
    }
  }

  async function deletePost(post: CommunityPost) {
    if (
      !window.confirm("Permanently delete this post? This cannot be undone.")
    ) {
      return;
    }

    setBusyId(post.id);
    setError("");
    setSuccess("");

    try {
      const { error } = await supabase
        .from("community_posts")
        .delete()
        .eq("id", post.id);

      if (error) throw error;

      setPosts((current) => current.filter((item) => item.id !== post.id));

      setSuccess("Community post deleted successfully.");
    } catch (err) {
      console.error("Post deletion error:", err);
      setError(
        err instanceof Error ? err.message : "Unable to delete this post.",
      );
    } finally {
      setBusyId("");
    }
  }

  function switchTab(nextTab: Tab) {
    setTab(nextTab);
    setSearch("");
    setFilter("all");
    setError("");
    setSuccess("");
  }

  function statusClass(status: string) {
    if (status === "active" || status === "published") {
      return "community-status active";
    }

    if (status === "suspended" || status === "rejected") {
      return "community-status suspended";
    }

    return "community-status pending";
  }

  return (
    <div className="admin-content community-admin">
      <style jsx>{communityStyles}</style>

      <div className="admin-welcome">
        <div>
          <span className="eyebrow">COMMUNITY OPERATIONS</span>
          <h1>Community moderation</h1>
          <p>Manage membership requests and review community submissions.</p>
        </div>

        <button
          type="button"
          className="primary-cta"
          onClick={() => void loadData()}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="community-stats">
        <div className="community-stat">
          <Users size={19} />
          <span>Total members</span>
          <b>{members.length}</b>
        </div>

        <div className="community-stat">
          <Clock size={19} />
          <span>Pending approval</span>
          <b>{pendingMembers}</b>
        </div>

        <div className="community-stat">
          <ShieldCheck size={19} />
          <span>Active members</span>
          <b>{activeMembers}</b>
        </div>

        <div className="community-stat">
          <MessageSquare size={19} />
          <span>Pending posts</span>
          <b>{pendingPosts}</b>
        </div>

        <div className="community-stat">
          <CheckCircle2 size={19} />
          <span>Published posts</span>
          <b>{publishedPosts}</b>
        </div>
      </div>

      <div className="community-manager">
        <div className="community-tabs">
          <button
            type="button"
            className={tab === "members" ? "active" : ""}
            onClick={() => switchTab("members")}
          >
            <Users size={17} />
            Members
            <span>{pendingMembers}</span>
          </button>

          <button
            type="button"
            className={tab === "posts" ? "active" : ""}
            onClick={() => switchTab("posts")}
          >
            <MessageSquare size={17} />
            Posts
            <span>{pendingPosts}</span>
          </button>
        </div>

        <div className="community-toolbar">
          <label>
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={
                tab === "members"
                  ? "Search members or chapters..."
                  : "Search posts, authors or chapters..."
              }
            />
          </label>

          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="all">All statuses</option>
            {tab === "members" ? (
              <>
                <option value="pending">Pending</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </>
            ) : (
              <>
                <option value="pending">Pending review</option>
                <option value="published">Published</option>
                <option value="rejected">Rejected</option>
              </>
            )}
          </select>
        </div>

        {error && (
          <div className="community-alert error" role="alert">
            <XCircle size={17} />
            {error}
          </div>
        )}

        {success && (
          <div className="community-alert success" role="status">
            <CheckCircle2 size={17} />
            {success}
          </div>
        )}

        {loading ? (
          <div className="community-empty">
            <Loader2 size={24} className="spin" />
            <p>Loading community records...</p>
          </div>
        ) : tab === "members" ? (
          <div className="community-record-list">
            {filteredMembers.length === 0 ? (
              <div className="community-empty">
                <Users size={28} />
                <p>No members match this search.</p>
              </div>
            ) : (
              filteredMembers.map((member) => (
                <article className="community-record" key={member.id}>
                  <div className="community-avatar">
                    {member.display_name.charAt(0).toUpperCase()}
                  </div>

                  <div className="community-record-main">
                    <b>{member.display_name}</b>
                    <small>
                      {member.chapter || "Chapter not specified"} · Joined{" "}
                      {new Date(member.created_at).toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </small>
                    <small className="community-id">
                      Member ID: {member.user_id}
                    </small>
                  </div>

                  <span className={statusClass(member.status)}>
                    {member.status}
                  </span>

                  <div className="community-actions">
                    {member.status === "pending" && (
                      <button
                        type="button"
                        className="community-action approve"
                        disabled={busyId === member.id}
                        onClick={() =>
                          void updateMemberStatus(member, "active")
                        }
                      >
                        {busyId === member.id ? (
                          <Loader2 size={15} className="spin" />
                        ) : (
                          <CheckCircle2 size={15} />
                        )}
                        Approve
                      </button>
                    )}

                    {member.status === "active" && (
                      <button
                        type="button"
                        className="community-action reject"
                        disabled={busyId === member.id}
                        onClick={() =>
                          void updateMemberStatus(member, "suspended")
                        }
                      >
                        <XCircle size={15} />
                        Suspend
                      </button>
                    )}

                    {member.status === "suspended" && (
                      <button
                        type="button"
                        className="community-action approve"
                        disabled={busyId === member.id}
                        onClick={() =>
                          void updateMemberStatus(member, "active")
                        }
                      >
                        <CheckCircle2 size={15} />
                        Reactivate
                      </button>
                    )}
                  </div>
                </article>
              ))
            )}

            <div className="community-list-footer">
              {filteredMembers.length} of {members.length} members
              <span>{suspendedMembers} suspended</span>
            </div>
          </div>
        ) : (
          <div className="community-record-list">
            {filteredPosts.length === 0 ? (
              <div className="community-empty">
                <MessageSquare size={28} />
                <p>No posts match this search.</p>
              </div>
            ) : (
              filteredPosts.map((post) => (
                <article className="community-post-record" key={post.id}>
                  <div className="community-post-top">
                    <div>
                      <b>{post.author_name}</b>
                      <small>
                        {post.chapter || "Chapter not specified"} ·{" "}
                        {new Date(post.created_at).toLocaleString("en-NG")}
                      </small>
                    </div>

                    <span className={statusClass(post.status)}>
                      {post.status}
                    </span>
                  </div>

                  <p className="community-post-content">{post.content}</p>

                  {post.media_url && (
                    <div className="community-media">
                      {post.media_type === "video" ? (
                        <video
                          src={post.media_url}
                          controls
                          preload="metadata"
                        />
                      ) : post.media_type === "image" ? (
                        <img
                          src={post.media_url}
                          alt={`Post by ${post.author_name}`}
                        />
                      ) : (
                        <a
                          href={post.media_url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <Eye size={16} />
                          View attachment
                        </a>
                      )}
                    </div>
                  )}

                  <div className="community-post-actions">
                    {post.status !== "published" && (
                      <button
                        type="button"
                        className="community-action approve"
                        disabled={busyId === post.id}
                        onClick={() => void moderatePost(post, "published")}
                      >
                        {busyId === post.id ? (
                          <Loader2 size={15} className="spin" />
                        ) : (
                          <CheckCircle2 size={15} />
                        )}
                        Approve & publish
                      </button>
                    )}

                    {post.status === "pending" && (
                      <button
                        type="button"
                        className="community-action reject"
                        disabled={busyId === post.id}
                        onClick={() => void moderatePost(post, "rejected")}
                      >
                        <XCircle size={15} />
                        Reject
                      </button>
                    )}

                    {post.media_url && (
                      <a
                        href={post.media_url}
                        target="_blank"
                        rel="noreferrer"
                        className="community-action neutral"
                      >
                        <Eye size={15} />
                        Open media
                      </a>
                    )}

                    <button
                      type="button"
                      className="community-action reject"
                      disabled={busyId === post.id}
                      onClick={() => void deletePost(post)}
                    >
                      <Trash2 size={15} />
                      Delete
                    </button>
                  </div>

                  {post.moderation_note && (
                    <small className="community-moderation-note">
                      Moderation note: {post.moderation_note}
                    </small>
                  )}
                </article>
              ))
            )}

            <div className="community-list-footer">
              {filteredPosts.length} of {posts.length} posts
              <span>{publishedPosts} published</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
