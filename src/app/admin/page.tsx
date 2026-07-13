import { notFound } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { PageIntro } from "@/components/page-intro";
import { ConfigurationRequired } from "@/components/configuration-required";
import { demoModeEnabled, isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

function DemoDashboard() {
  const reports = [
    { type: "Message", reason: "Probable commercial offer", user: "@sample-member", excerpt: "Can ship packs — message me for price…" },
    { type: "Wall mark", reason: "Copyright report", user: "@sample-artist", excerpt: "Reported mark is highlighted on board 01." },
  ];
  return <><PageIntro eyebrow="Protected operations" title="Moderation desk" text="Reports, context, member safety, and an immutable action trail."/><section className="admin-grid"><aside><button className="active">Open reports <b>2</b></button><button>Resolved</button><button>Audit history</button><button>Room controls</button><button>Board controls</button></aside><div><div className="admin-banner"><ShieldAlert/> Demo dashboard — actions do not affect real accounts.</div>{reports.map((report,index)=><article className="report-card" key={report.reason}><span className="eyebrow">Report 0{index+1} · {report.type}</span><h2>{report.reason}</h2><p>Target: {report.user} · Reporter context available to moderators only.</p><blockquote>{report.excerpt}</blockquote><div><button>View context</button><button>Dismiss</button><button className="danger">Remove & record action</button></div></article>)}</div></section></>;
}

export default async function AdminPage() {
  if (demoModeEnabled) return <DemoDashboard/>;
  if (!isSupabaseConfigured) return <ConfigurationRequired feature="moderation dashboard"/>;

  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) notFound();
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (!profile || !["moderator", "administrator"].includes(profile.role)) notFound();

  return <ConfigurationRequired feature="production moderation adapter (authorization passed; actions not implemented)"/>;
}
