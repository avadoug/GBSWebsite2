"use client";
import { useEffect, useState } from "react";
import { siteConfig } from "@/config/site";

export function AgeGate() {
  const [open, setOpen] = useState(true);
  const [checks, setChecks] = useState([false, false, false]);
  useEffect(() => { if (localStorage.getItem("gbs-age-ack") !== "accepted") return; const id = window.setTimeout(() => setOpen(false), 0); return () => clearTimeout(id); }, []);
  if (!open) return null;
  const accept = () => { if (!checks.every(Boolean)) return; localStorage.setItem("gbs-age-ack", "accepted"); document.cookie = "gbs_age_ack=1; Max-Age=15552000; Path=/; SameSite=Lax"; setOpen(false); };
  const labels = [`I am at least ${siteConfig.minAge}, or the applicable legal medical age in my jurisdiction.`, "I understand laws differ by location and I will participate only where lawful.", "I understand GBS does not provide legal or medical advice."];
  return <div className="gate-backdrop" role="presentation"><section className="age-gate" role="dialog" aria-modal="true" aria-labelledby="age-title"><p className="eyebrow">Adults-only community</p><h2 id="age-title">Know your ground.</h2><p>Before entering the digital garden, confirm each statement. We do not collect your birth date or identification.</p><fieldset><legend className="sr-only">Required acknowledgments</legend>{labels.map((label, i) => <label key={label}><input type="checkbox" checked={checks[i]} onChange={e => setChecks(c => c.map((v, x) => x === i ? e.target.checked : v))}/><span>{label}</span></label>)}</fieldset><button className="button" disabled={!checks.every(Boolean)} onClick={accept}>I understand — enter GBS</button><a href="https://www.google.com" className="text-link">Leave this site</a></section></div>;
}
