import { Link } from "@tanstack/react-router";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-display text-lg font-bold text-foreground">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-hero text-sm text-primary-foreground">M</span>
      <span>Minotaur <span className="text-xs font-medium text-muted-foreground">by MinuteHire</span></span>
    </Link>
  );
}
