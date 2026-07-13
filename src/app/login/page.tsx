import { AuthButton } from "@/components/auth-button";
import { ConfigurationRequired } from "@/components/configuration-required";
import { PageIntro } from "@/components/page-intro";
import { isSupabaseConfigured } from "@/lib/env";

export default function LoginPage() {
  if (!isSupabaseConfigured) return <ConfigurationRequired feature="Discord sign-in"/>;
  return <><PageIntro eyebrow="Member access" title="Enter with Discord." text="Discord is the primary identity provider. GBS receives only the account information authorized through the configured Supabase provider."/><section className="prose"><AuthButton/><p className="micro">Authentication creates a basic privacy-conscious member profile. Community roles and interests are not professional verification.</p></section></>;
}
