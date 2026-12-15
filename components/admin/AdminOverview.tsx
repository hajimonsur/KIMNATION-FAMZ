"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Users,
  FileText,
  Video,
  Trophy,
  Inbox,
  Activity,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type DashboardStats = {
  members: number;
  pages: number;
  posts: number;
  competitions: number;
  bookings: number;
};

type ActivityItem = {
  id: string;
  title: string;
  description: string;
  created_at: string;
  kind: "booking" | "community";
};

const emptyStats: DashboardStats = {
  members: 0,
  pages: 0,
  posts: 0,
  competitions: 0,
  bookings: 0,
};

function timeAgo(value: string) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;
  return new Date(value).toLocaleDateString("en-NG", { dateStyle: "medium" });
}

export function AdminOverview() {
  const [username, setUsername] = useState("Loading...");
  const [greeting, setGreeting] = useState("Welcome");
  const [today, setToday] = useState("");
  const [profileError, setProfileError] = useState("");
  const [stats, setStats] = useState<DashboardStats>(emptyStats);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState("");

  useEffect(() => {
    let mounted = true;

    const updateClock = () => {
      const now = new Date();
      const hour = now.getHours();
      setGreeting(hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening");
      setToday(now.toLocaleDateString("en-NG", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      }));
    };

    updateClock();
    const timer = window.setInterval(updateClock, 60000);

    async function loadAdminUsername() {
      try {
        const supabase = createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;

        if (!user) {
          if (mounted) {
            setUsername("Guest");
            setProfileError("No authenticated administrator session found.");
          }
          return;
        }

        const { data: profile, error } = await supabase
          .from("profiles")
          .select("handle, display_name")
          .eq("id", user.id)
          .maybeSingle();

        if (!mounted) return;
        if (error) {
          console.error("Admin profile loading error:", error);
          setProfileError("Could not load your profile name.");
        }

        setUsername(
          profile?.handle?.trim() ||
          profile?.display_name?.trim() ||
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          user.email?.split("@")[0] ||
          "Admin",
        );
      } catch (error) {
        console.error("Admin identity loading error:", error);
        if (mounted) {
          setUsername("Admin");
          setProfileError("Unable to retrieve administrator details.");
        }
      }
    }

    void loadAdminUsername();
    return () => {
      mounted = false;
      window.clearInterval(timer);
    };
  }, []);

  const loadDashboardData = useCallback(async () => {
    setStatsLoading(true);
    setStatsError("");
    try {
      const supabase = createClient();

      const [
        membersResult,
        pagesResult,
        postsResult,
        competitionsResult,
        bookingsResult,
        recentBookingsResult,
        recentPostsResult,
      ] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("site_pages").select("id", { count: "exact", head: true }).eq("status", "published"),
        supabase.from("posts").select("id", { count: "exact", head: true }),
        supabase.from("competitions").select("id", { count: "exact", head: true }).in("status", ["published", "active"]),
        supabase.from("booking_enquiries").select("id", { count: "exact", head: true }),
        supabase.from("booking_enquiries").select("id, contact_name, event_type, created_at").order("created_at", { ascending: false }).limit(4),
        supabase.from("posts").select("id, body, created_at, status").order("created_at", { ascending: false }).limit(4),
      ]);

      const firstError = [
        membersResult.error,
        pagesResult.error,
        postsResult.error,
        competitionsResult.error,
        bookingsResult.error,
        recentBookingsResult.error,
        recentPostsResult.error,
      ].find(Boolean);
      if (firstError) throw firstError;

      setStats({
        members: membersResult.count ?? 0,
        pages: pagesResult.count ?? 0,
        posts: postsResult.count ?? 0,
        competitions: competitionsResult.count ?? 0,
        bookings: bookingsResult.count ?? 0,
      });

      const bookingActivity: ActivityItem[] = (recentBookingsResult.data ?? []).map((row) => ({
        id: `booking-${row.id}`,
        title: `New booking enquiry · ${row.contact_name}`,
        description: row.event_type || "Event type not specified",
        created_at: row.created_at,
        kind: "booking",
      }));

      const postActivity: ActivityItem[] = (recentPostsResult.data ?? []).map((row) => ({
        id: `post-${row.id}`,
        title: "Community post submitted",
        description: (row.body || "").replace(/\s+/g, " ").slice(0, 90) || `Post status: ${row.status}`,
        created_at: row.created_at,
        kind: "community",
      }));

      setActivity([...bookingActivity, ...postActivity]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 6));
    } catch (error) {
      console.error("Admin dashboard data loading failed:", error);
      setStatsError(error instanceof Error ? error.message : "Unable to load live dashboard data.");
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  const cards = [
    ["Members", stats.members, "Registered profiles", Users],
    ["Published content", stats.pages, "Published CMS pages", FileText],
    ["Community posts", stats.posts, "All submitted posts", Video],
    ["Active competitions", stats.competitions, "Published competitions", Trophy],
    ["Booking enquiries", stats.bookings, "All event requests", Inbox],
  ] as const;

  return (
    <div className="admin-content">
      <div className="admin-welcome">
        <div>
          <span className="eyebrow">{today.toUpperCase()} · CONTROL ROOM</span>
          <h1>{greeting}, <em>{username}.</em></h1>
          <p>Welcome to your Kimnation control room. Here's your movement at a glance.</p>
          {profileError && <small role="status">{profileError}</small>}
        </div>
        <Link href="/admin/pages" className="primary-cta">
          Manage content <ArrowUpRight size={16} />
        </Link>
      </div>

      <div className="admin-stats">
        {cards.map(([label, value, detail, Icon]) => (
          <div className="admin-stat" key={label}>
            <Icon size={19} />
            <span>{label}</span>
            <b>{statsLoading ? "—" : value.toLocaleString("en-NG")}</b>
            <small>{detail}</small>
          </div>
        ))}
      </div>

      {statsError && (
        <div className="brand-feedback error" role="alert">
          Live dashboard data could not be loaded: {statsError}
        </div>
      )}

      <div className="admin-panels">
        <section className="admin-panel">
          <div className="admin-panel-head">
            <h2>Recent activity</h2>
            <span>LIVE DATABASE</span>
          </div>
          {statsLoading ? (
            <p className="dashboard-loading"><Loader2 size={17} className="spin" /> Loading recent activity…</p>
          ) : activity.length ? (
            activity.map((item) => (
              <div className="activity-row" key={item.id}>
                <Activity size={16} />
                <div>
                  <b>{item.title}</b>
                  <small>{item.description}</small>
                </div>
                <time>{timeAgo(item.created_at)}</time>
              </div>
            ))
          ) : (
            <p className="dashboard-loading">No recent booking or community activity yet.</p>
          )}
        </section>

        <section className="admin-panel">
          <div className="admin-panel-head">
            <h2>Quick actions</h2>
            <span>SHORTCUTS</span>
          </div>
          <div className="quick-actions">
            <Link href="/admin/pages">＋ Create page</Link>
            <Link href="/admin/community">◉ Review submissions</Link>
            <Link href="/admin/events">＋ Manage events</Link>
            <Link href="/admin/voting">✓ Manage voting</Link>
            <Link href="/admin/booking-enquiries">✉ Review booking enquiries</Link>
          </div>
        </section>
      </div>

      <div className="admin-dashboard-footer">
        <span>Dashboard figures are retrieved from your Supabase database.</span>
        <button type="button" onClick={() => void loadDashboardData()} disabled={statsLoading}>
          {statsLoading ? <Loader2 size={14} className="spin" /> : <ArrowUpRight size={14} />}
          Refresh data
        </button>
      </div>
    </div>
  );
}
