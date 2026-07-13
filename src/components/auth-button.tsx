"use client";import { createClient } from "@/lib/supabase/client";import { siteConfig } from "@/config/site";
export function AuthButton(){async function signIn(){const supabase=createClient();await supabase.auth.signInWithOAuth({provider:"discord",options:{redirectTo:`${siteConfig.siteUrl}/auth/callback`}})}return <button className="button" onClick={signIn}>Continue with Discord</button>}
