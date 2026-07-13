"use client";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { siteConfig } from "@/config/site";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

export function Header() {
  const [open, setOpen] = useState(false);
  return <header className="site-header"><Logo/><button className="menu-button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="main-nav" aria-label="Toggle navigation">{open ? <X/> : <Menu/>}</button><nav id="main-nav" className={open ? "nav open" : "nav"} aria-label="Main navigation">{siteConfig.nav.map(item => <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>{item.label}</Link>)}<ThemeToggle/><a className="button button-small" href={siteConfig.discordInvite} target="_blank" rel="noopener noreferrer">Join Discord</a></nav></header>;
}
