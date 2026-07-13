import Link from "next/link";
import { siteConfig } from "@/config/site";
export function Footer() { return <footer><div><strong>GBS</strong><p>{siteConfig.promise}</p><p className="micro">For adults {siteConfig.minAge}+ or the applicable legal medical age. Participate only where lawful.</p></div><nav aria-label="Footer navigation"><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link><Link href="/disclaimer">Disclaimer</Link><Link href="/copyright">Copyright</Link><Link href="/community">Community Code</Link></nav></footer>; }
