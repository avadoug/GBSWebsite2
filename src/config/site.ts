const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const siteHostname = new URL(siteUrl).hostname;
const requestedDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const siteConfig = {
  name: process.env.NEXT_PUBLIC_SITE_NAME ?? "GBS",
  headline: "Growers who really grow. Breeders who really breed. Smokers who respect the plant.",
  description: "An adults-only educational community for people who document the work, exchange knowledge, make art, and appreciate the cannabis plant responsibly wherever participation is lawful.",
  promise: "Share knowledge. Share progress. Share art. Respect the plant.",
  siteUrl,
  discordInvite: process.env.NEXT_PUBLIC_DISCORD_INVITE_URL ?? "https://discord.gg/YxJYnnKWHf",
  discordServerId: process.env.NEXT_PUBLIC_DISCORD_SERVER_ID ?? "",
  minAge: Number(process.env.NEXT_PUBLIC_MIN_AGE ?? "21"),
  contact: "community@example.com",
  themes: { garden: "Day-Glo Garden", midnight: "Midnight Grow" },
  features: {
    demo: requestedDemoMode && (process.env.NODE_ENV !== "production" || siteHostname === "localhost" || siteHostname === "127.0.0.1"),
    emailAuth: process.env.NEXT_PUBLIC_ENABLE_EMAIL_AUTH === "true",
    analytics: process.env.NEXT_PUBLIC_ENABLE_ANALYTICS === "true",
  },
  nav: [
    { href: "/community", label: "Community" },
    { href: "/learn", label: "Learn" },
    { href: "/chat", label: "Chat" },
    { href: "/wall", label: "Art Wall" },
    { href: "/about", label: "About" },
    { href: "/login", label: "Sign in" },
  ],
  rooms: ["garden", "breeding", "plant-appreciation", "art-and-off-topic", "announcements"],
  board: { slug: "community-wall", name: "The Living Wall", width: 4096, height: 4096 },
  ruleSummaries: [
    "Adults only. Participate only where lawful.",
    "No buying, selling, sourcing, shipping, gifting, or trading regulated products.",
    "Respect people, privacy, original work, and the plant.",
    "Education and lived experience are welcome; dangerous or deceptive claims are not.",
  ],
} as const;

export type SiteConfig = typeof siteConfig;
