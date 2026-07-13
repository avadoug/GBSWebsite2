"use client";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [theme, setTheme] = useState("garden");
  useEffect(() => { const id = window.setTimeout(() => { const saved = localStorage.getItem("gbs-theme") || "garden"; setTheme(saved); document.documentElement.dataset.theme = saved; }, 0); return () => clearTimeout(id); }, []);
  const toggle = () => { const next = theme === "garden" ? "midnight" : "garden"; setTheme(next); localStorage.setItem("gbs-theme", next); document.documentElement.dataset.theme = next; };
  return <button className="icon-button" onClick={toggle} aria-label={`Switch to ${theme === "garden" ? "Midnight Grow" : "Day-Glo Garden"} theme`}>{theme === "garden" ? <Moon/> : <Sun/>}</button>;
}
