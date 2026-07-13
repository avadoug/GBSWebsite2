import type { Metadata, Viewport } from "next";
import { Space_Grotesk, Syne, IBM_Plex_Mono } from "next/font/google";
import { AgeGate } from "@/components/age-gate";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { siteConfig } from "@/config/site";
import "./globals.css";

const body = Space_Grotesk({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const display = Syne({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const mono = IBM_Plex_Mono({ weight: ["400", "600"], subsets: ["latin"], variable: "--font-mono", display: "swap" });
export const metadata: Metadata = { metadataBase: new URL(siteConfig.siteUrl), title: { default: "GBS — Respect the plant", template: "%s | GBS" }, description: siteConfig.description, applicationName: "GBS", openGraph: { title: "GBS — The digital garden", description: siteConfig.description, images: ["/opengraph-image"] }, icons: { icon: "/icon.svg" }, manifest: "/manifest.webmanifest" };
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f4efdf" }, { media: "(prefers-color-scheme: dark)", color: "#11120d" }] };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en" suppressHydrationWarning><body className={`${body.variable} ${display.variable} ${mono.variable}`}><a className="skip-link" href="#main">Skip to content</a><Header/><main id="main">{children}</main><Footer/><AgeGate/></body></html>; }
