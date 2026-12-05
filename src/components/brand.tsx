import { Link } from "@tanstack/react-router";
import { Waves } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-display text-lg font-bold text-foreground">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-hero text-primary-foreground"><Waves className="h-4 w-4 animate-bob" /></span>
      <span>Ocean <span className="hidden text-xs font-medium text-muted-foreground sm:inline">by MinuteHire</span></span>
    </Link>
  );
}

export function SiteHeader({ onAuth = false }: { onAuth?: boolean }) {
  return (
    <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
      <Logo />
      <nav className="flex items-center gap-1 sm:gap-2">
        <Button asChild variant="ghost" size="sm"><Link to="/">Home</Link></Button>
        <Button asChild variant="ghost" size="sm"><Link to="/auth">Log in</Link></Button>
        <Button asChild size="sm"><Link to="/signup">{onAuth ? "Sign up" : "Get enrolled"}</Link></Button>
      </nav>
    </header>
  );
}

/** Layered animated ocean waves; sits at the bottom of its relative parent. */
export function OceanWaves({ className = "" }: { className?: string }) {
  const wave = "M0 60 C 150 100 350 20 600 60 S 1050 100 1200 60 V120 H0 Z";
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 bottom-0 h-40 overflow-hidden ${className}`}>
      {[{ o: "opacity-20", d: "animate-wave-slow", t: "translate-y-2" }, { o: "opacity-35", d: "animate-wave", t: "translate-y-6" }, { o: "opacity-60", d: "animate-wave-fast", t: "translate-y-10" }].map((l) => (
        <svg key={l.d} viewBox="0 0 1200 120" preserveAspectRatio="none" className={`absolute bottom-0 h-full w-[200%] text-primary ${l.o} ${l.d} ${l.t}`}>
          <path d={wave} fill="currentColor" /><path d={wave} transform="translate(1200 0)" fill="currentColor" />
        </svg>
      ))}
    </div>
  );
}
