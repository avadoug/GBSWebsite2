import Link from "next/link";

export function Logo() {
  return <Link href="/" className="logo" aria-label="GBS home"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 3 55 16v32L32 61 9 48V16Z"/><path d="M19 24c8-10 25-7 27 5H34c-2-3-7-3-9 1-2 5 3 10 8 8l-4-4h17v13c-16 9-31-1-31-15 0-3 2-6 4-8Z"/></svg><span>GBS</span></Link>;
}
