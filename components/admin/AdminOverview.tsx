"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Users,
  FileText,
  Video,
  Trophy,
  Activity,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const stats = [
  ["Members", "1,284", "+12% this month", Users],
  ["Published content", "36", "4 drafts awaiting review", FileText],
  ["Community posts", "218", "18 pending moderation", Video],
  ["Active competitions", "2", "Face of the Week + Battle", Trophy],
] as const;

export function AdminOverview() {
  const [username, setUsername] = useState("Loading...");
  const [greeting, setGreeting] = useState("Welcome");
  const [today, setToday] = useState("");
  const [profileError, setProfileError] = useState("");

  useEffect(() => {
    let mounted = true;

    const updateClock = () => {
      const now = new Date();
      const hour = now.getHours();

      const currentGreeting =
        hour < 12
          ? "Good morning"
          : hour < 17
            ? "Good afternoon"
            : "Good evening";

      if (!mounted) return;

      setGreeting(currentGreeting);

      setToday(
        now.toLocaleDateString("en-NG", {
          day: "2-digit",
          month: "long",
          year: "numeric",
        }),
      );
    };

    updateClock();

    const timer = window.setInterval(updateClock, 60000);

    async function loadAdminUsername() {
      try {
        const supabase = createClient();

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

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
          .select("handle")
          .eq("id", user.id)
          .maybeSingle();

        if (!mounted) return;

        if (error) {
          console.error("Admin profile loading error:", error);
          setProfileError("Could not load your profile name.");
        }

        const displayName =
          profile?.handle?.trim() ||
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          user.email?.split("@")[0] ||
          "Admin";

        setUsername(displayName);
      } catch (error) {
        console.error("Admin identity loading error:", error);

        if (mounted) {
          setUsername("Admin");
          setProfileError("Unable to retrieve administrator details.");
        }
      }
    }

    loadAdminUsername();

    return () => {
      mounted = false;
      window.clearInterval(timer);
    };
  }, []);

  return (
    <div className="admin-content">
      <div className="admin-welcome">
        <div>
          <span className="eyebrow">{today.toUpperCase()} · CONTROL ROOM</span>

          <h1>
            {greeting}, <em>{username}.</em>
          </h1>

          <p>
            Welcome to your Kimnation control room. Here's your movement at a
            glance.
          </p>

          {profileError && <small role="status">{profileError}</small>}
        </div>

        <Link href="/admin/pages" className="primary-cta">
          Manage content <ArrowUpRight size={16} />
        </Link>
      </div>

      <div className="admin-stats">
        {stats.map(([label, value, detail, Icon]) => (
          <div className="admin-stat" key={label}>
            <Icon size={19} />
            <span>{label}</span>
            <b>{value}</b>
            <small>{detail}</small>
          </div>
        ))}
      </div>

      <div className="admin-panels">
        <section className="admin-panel">
          <div className="admin-panel-head">
            <h2>Content activity</h2>
            <span>LAST 7 DAYS</span>
          </div>

          <div className="activity-chart">
            {[38, 55, 44, 76, 61, 92, 72].map((n, i) => (
              <div key={i}>
                <i style={{ height: `${n}%` }} />
                <small>{["M", "T", "W", "T", "F", "S", "S"][i]}</small>
              </div>
            ))}
          </div>
        </section>

        <section className="admin-panel">
          <div className="admin-panel-head">
            <h2>Quick actions</h2>
            <span>SHORTCUTS</span>
          </div>

          <div className="quick-actions">
            <Link href="/admin/pages">＋ Create page</Link>
            <Link href="/admin/community">◉ Review submissions</Link>
            <Link href="/admin/events">＋ Add an event</Link>
            <Link href="/admin/voting">✓ Manage voting</Link>
          </div>
        </section>
      </div>

      <section className="admin-panel">
        <div className="admin-panel-head">
          <h2>Recent activity</h2>
          <span>DEMO LOG</span>
        </div>

        {[
          [
            "New member registration",
            "@jade_malete joined KWASU",
            "12 min ago",
          ],
          [
            "Community clip submitted",
            "@tunde.moves · Lagos Chapter",
            "38 min ago",
          ],
          [
            "Event draft updated",
            "Kimnation End-of-Year Cypher",
            "2 hours ago",
          ],
        ].map(([title, description, time]) => (
          <div className="activity-row" key={title}>
            <Activity size={16} />

            <div>
              <b>{title}</b>
              <small>{description}</small>
            </div>

            <time>{time}</time>
          </div>
        ))}
      </section>

      <p className="admin-disclaimer">
        Dashboard statistics and activity records are currently demo data. Live
        database integration is still in progress.
      </p>
    </div>
  );
}
