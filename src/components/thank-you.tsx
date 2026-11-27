import { Heart, Sparkles } from "lucide-react";

import type { GuessSubmission, WishSubmission } from "@/lib/guest-session";

export function ThankYou({
  guess,
  wish,
  sessionNotice,
}: {
  guess: GuessSubmission;
  wish: WishSubmission;
  sessionNotice: string | null;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-secondary/25 px-6 py-12">
      <section className="invitation-form-card animate-soft-in w-full max-w-3xl p-8 text-center sm:p-12">
        <div className="relative mx-auto mb-6 flex h-16 w-16 items-center justify-center text-primary motion-safe:animate-pulse">
          <Heart className="h-12 w-12 fill-current" />
          <Sparkles className="absolute -right-2 -top-1 h-6 w-6" />
        </div>
        <p className="text-xs font-medium uppercase tracking-[0.28em] text-primary">
          With all our love
        </p>
        <h1 className="mt-3 font-display text-4xl text-foreground sm:text-5xl">
          Thank you for sharing your love!
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
          Your name guess and blessing have both been sent to the family.
        </p>

        <div className="mt-8 grid gap-4 text-left sm:grid-cols-2">
          <article className="rounded-md border border-border bg-background/70 p-5">
            <h2 className="font-display text-xl text-foreground">Your name guess</h2>
            <p className="mt-2 text-sm text-muted-foreground">From {guess.guestName}</p>
            <p className="mt-1 font-display text-2xl italic text-primary">{guess.babyNameGuess}</p>
          </article>
          <article className="rounded-md border border-border bg-background/70 p-5">
            <h2 className="font-display text-xl text-foreground">Your blessing</h2>
            <p className="mt-2 text-sm font-medium text-foreground">
              {wish.relativeName}
              {wish.relationship ? ` · ${wish.relationship}` : ""}
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
              {wish.wishMessage}
            </p>
          </article>
        </div>

        <p className="mt-8 font-display text-xl italic text-primary">
          Thank you for being part of our little one’s story.
        </p>
        {sessionNotice ? (
          <p role="alert" className="mt-5 text-sm text-destructive">
            {sessionNotice}
          </p>
        ) : null}
      </section>
    </main>
  );
}
