import { createClient } from "@/lib/supabase/server";
import { dancers as fallbackDancers } from "@/lib/data";

export type CrewMember = {
  id: string;
  name: string;
  role: string;
  chapter: string;
  tag: string;
  image_url: string;
  is_active: boolean;
  show_on_homepage: boolean;
  display_order: number;
};

export type FaceSettings = {
  id: number;
  featured_member_id: string | null;
  week_label: string;
  winner_badge: string;
  vote_count: number;
  vote_label: string;
  spotlight_label: string;
  caption_label: string;
  page_eyebrow: string;
  page_title: string;
  page_accent: string;
  page_description: string;
  voting_eyebrow: string;
  voting_heading: string;
  voting_open_message: string;
  voting_closed_message: string;
  is_voting_open: boolean;
  voting_starts_at: string | null;
  voting_ends_at: string | null;
};

export const DEFAULT_FACE_SETTINGS: FaceSettings = {
  id: 1,
  featured_member_id: null,
  week_label: "WEEK 48 WINNER",
  winner_badge: "🏆 WEEK 48 WINNER",
  vote_count: 1420,
  vote_label: "VOTES RECEIVED",
  spotlight_label: "FAMZ SPOTLIGHT",
  caption_label: "THIS WEEK'S FACE",
  page_eyebrow: "WEEKLY ROTATION · COMMUNITY VOTE",
  page_title: "FACE OF",
  page_accent: "THE WEEK.",
  page_description:
    "One dancer. One spotlight. The Famz decides who owns the moment.",
  voting_eyebrow: "VOTE NEXT WEEK'S FACE",
  voting_heading: "Who owns the spotlight?",
  voting_open_message: "Cast your vote for this week's Face of the Week.",
  voting_closed_message: "Voting is currently closed. Check back for the next round.",
  is_voting_open: true,
  voting_starts_at: null,
  voting_ends_at: null,
};

export async function getCrewMembers(): Promise<CrewMember[]> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("crew_members")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    if (error) throw error;

    if (data) return data as CrewMember[];
  } catch (error) {
    console.error("Could not load crew members:", error);
  }

  return fallbackDancers.map((dancer, index) => ({
    id: `fallback-${index}`,
    name: dancer.name,
    role: dancer.role,
    chapter: dancer.chapter,
    tag: dancer.tag,
    image_url: dancer.image,
    is_active: true,
    show_on_homepage: true,
    display_order: index + 1,
  }));
}

export async function getFaceSettings(): Promise<FaceSettings> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("face_of_week_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error) throw error;

    if (data) return data as FaceSettings;
  } catch (error) {
    console.error("Could not load Face of the Week settings:", error);
  }

  return DEFAULT_FACE_SETTINGS;
}

export async function getFeaturedDancer() {
  const [members, settings] = await Promise.all([
    getCrewMembers(),
    getFaceSettings(),
  ]);

  const featured =
    members.find((member) => member.id === settings.featured_member_id) ??
    members[0];

  return { members, settings, featured };
}

export async function getFaceNominees(): Promise<CrewMember[]> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("face_of_week_nominees")
      .select("display_order, crew_members(*)")
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    if (error) throw error;

    return (data ?? [])
      .map((item) => item.crew_members as unknown as CrewMember)
      .filter(Boolean);
  } catch (error) {
    console.error("Could not load Face of the Week nominees:", error);
    const members = await getCrewMembers();
    const { featured } = await getFeaturedDancer();
    return members.filter((member) => member.id !== featured?.id);
  }
}


export async function getCurrentFaceVoteTotal(): Promise<number> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("get_face_of_week_vote_totals");
    if (error) throw error;
    return (data ?? []).reduce(
      (total: number, row: { vote_count: number | string }) =>
        total + Number(row.vote_count),
      0,
    );
  } catch (error) {
    console.error("Could not load Face of the Week vote totals:", error);
    return 0;
  }
}
