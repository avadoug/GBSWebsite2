import { notFound } from "next/navigation";
import { PageIntro } from "@/components/page-intro";
import { ConfigurationRequired } from "@/components/configuration-required";
import { demoModeEnabled, isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export default async function Profile({params}:{params:Promise<{username:string}>}) {
  const { username } = await params;
  if (!username) notFound();
  if (demoModeEnabled) return <><PageIntro eyebrow="Community member / Demo profile" title={username} text="Plant fan · Artist · Joined this season"/><section className="profile-grid"><article><div className="profile-avatar">{username[0].toUpperCase()}</div><h2>About</h2><p>Keeping careful notes, making loud colors, and learning in public. Community interests are self-selected, not professional verification.</p></article><article><p className="eyebrow">Contributions</p><strong>24</strong><span>messages</span><strong>61</strong><span>wall marks</span><strong>3</strong><span>helpful notes</span></article></section></>;
  if (!isSupabaseConfigured) return <ConfigurationRequired feature="member profiles"/>;

  const supabase = await createClient();
  const { data: profile, error } = await supabase.from("profiles").select("username,display_name,bio,interests,created_at").eq("username", username.toLowerCase()).single();
  if (error || !profile) notFound();
  return <><PageIntro eyebrow="Community member" title={profile.display_name} text={`${profile.interests.join(" · ") || "GBS member"} · Joined ${new Intl.DateTimeFormat("en",{year:"numeric",month:"long"}).format(new Date(profile.created_at))}`}/><section className="profile-grid"><article><div className="profile-avatar">{profile.display_name[0].toUpperCase()}</div><h2>About</h2><p>{profile.bio || "This member has not added a bio."}</p><p className="micro">@{profile.username} · Interests are self-selected, not professional verification.</p></article></section></>;
}
