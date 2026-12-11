import Link from "next/link";
import { ArrowUpRight, Vote } from "lucide-react";
import { SectionHeading } from "../ui/SectionHeading";
import { getCurrentFaceVoteTotal, getFeaturedDancer } from "@/lib/crew";

export async function FaceOfWeek() {
  const [{ featured, settings }, totalVotes] = await Promise.all([
    getFeaturedDancer(),
    getCurrentFaceVoteTotal(),
  ]);

  if (!featured) return null;

  const now = Date.now();
  const votingOpen = Boolean(
    settings.is_voting_open &&
    (!settings.voting_starts_at || new Date(settings.voting_starts_at).getTime() <= now) &&
    (!settings.voting_ends_at || new Date(settings.voting_ends_at).getTime() > now),
  );

  return (
    <section className="face-section">
      <div className="wrap face-layout">
        <div>
          <SectionHeading
            eyebrow={settings.page_eyebrow}
            title={settings.page_title}
            accent={settings.page_accent}
            copy={settings.page_description}
          />

          <div className="winner-tag">{settings.winner_badge}</div>

          <h3 className="face-name">{featured.name}</h3>
          <p className="muted">{featured.role}</p>

          <div className="vote-count">
            <small>{settings.week_label}</small>
            <b>{totalVotes.toLocaleString()}</b>
            <span>{settings.vote_label}</span>
          </div>

          <Link href="/face-of-the-week" className="primary-cta">
            Meet the nominees <ArrowUpRight size={17} />
          </Link>
        </div>

        <div
          className="face-portrait"
          style={{
            backgroundImage: `linear-gradient(0deg,#090909 0%,transparent 65%),url("${featured.image_url}")`,
          }}
        >
          <span className="portrait-stamp">{settings.spotlight_label}</span>

          <div className="portrait-caption">
            <small>{settings.caption_label}</small>
            <strong>{featured.name}</strong>
          </div>
        </div>

        <div className="next-vote">
          <Vote size={22} />
          <b>{votingOpen ? settings.voting_eyebrow : "VOTING CLOSED"}</b>
          <span>
            {votingOpen
              ? settings.voting_open_message
              : settings.voting_closed_message}
          </span>
          <Link href="/face-of-the-week">See how it works →</Link>
        </div>
      </div>
    </section>
  );
}
