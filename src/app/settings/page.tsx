import { notFound } from "next/navigation";
import { PageIntro } from "@/components/page-intro";
import { SettingsForm } from "@/components/settings-form";
import { ConfigurationRequired } from "@/components/configuration-required";
import { demoModeEnabled, isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export default async function SettingsPage() {
  if (demoModeEnabled) return <><PageIntro eyebrow="Member preferences / Demo" title="Settings" text="Control what the community sees and how GBS behaves on this device."/><SettingsForm demo/></>;
  if (!isSupabaseConfigured) return <ConfigurationRequired feature="member settings"/>;
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) notFound();
  return <ConfigurationRequired feature="production settings adapter (authentication passed; writes not implemented)"/>;
}
