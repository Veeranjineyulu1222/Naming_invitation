import { useEffect, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";

import { babyNameQueryOptions, NAME_REVEAL_AT } from "@/lib/baby-name";
import { getCountdownParts } from "@/lib/countdown";

const COUNTDOWN_UNITS = [
  ["days", "Days"],
  ["hours", "Hours"],
  ["minutes", "Minutes"],
  ["seconds", "Seconds"],
] as const;

export function NameReveal() {
  const { data: babyName } = useSuspenseQuery(babyNameQueryOptions);
  const [currentTime, setCurrentTime] = useState<number | null>(null);

  useEffect(() => {
    const updateTime = () => setCurrentTime(Date.now());
    updateTime();
    const intervalId = window.setInterval(updateTime, 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  const hasReachedReveal =
    babyName !== null || (currentTime !== null && currentTime >= NAME_REVEAL_AT.getTime());
  const countdown =
    currentTime === null ? null : getCountdownParts(NAME_REVEAL_AT.getTime(), currentTime);

  return (
    <div className="reveal-name-card mx-auto flex min-h-40 max-w-lg flex-col items-center justify-center gap-3 p-8">
      <Sparkles className="h-6 w-6 text-primary-foreground/75" />
      {hasReachedReveal ? (
        <p className="font-display text-3xl italic text-primary-foreground">
          {babyName ?? "The name reveal is here — check back shortly."}
        </p>
      ) : (
        <>
          <p className="font-display text-2xl italic text-primary-foreground">
            The name will be revealed in
          </p>
          <div
            role="timer"
            aria-label="Time until the name reveal"
            aria-live="off"
            className="flex flex-wrap justify-center gap-3"
          >
            {COUNTDOWN_UNITS.map(([unit, label]) => (
              <div key={unit} className="min-w-16 rounded-md bg-primary-foreground/10 px-3 py-2">
                <p className="font-display text-2xl tabular-nums text-primary-foreground">
                  {countdown ? String(countdown[unit]).padStart(2, "0") : "--"}
                </p>
                <p className="text-[0.65rem] uppercase tracking-[0.16em] text-primary-foreground/70">
                  {label}
                </p>
              </div>
            ))}
          </div>
          <p className="text-sm text-primary-foreground/70">December 3, 2026 · 11:59 AM IST</p>
        </>
      )}
    </div>
  );
}
