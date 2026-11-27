export type GuessSubmission = {
  guestName: string;
  babyNameGuess: string;
};

export type WishSubmission = {
  relativeName: string;
  relationship: string | null;
  wishMessage: string;
};

export type GuestSubmissionState = {
  guess: GuessSubmission | null;
  wish: WishSubmission | null;
};

export const GUEST_SUBMISSION_STORAGE_KEY = "our-little-one-guest-submissions";
export const EMPTY_GUEST_SUBMISSIONS: GuestSubmissionState = {
  guess: null,
  wish: null,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isGuessSubmission(value: unknown): value is GuessSubmission {
  return (
    isRecord(value) &&
    typeof value["guestName"] === "string" &&
    typeof value["babyNameGuess"] === "string"
  );
}

function isWishSubmission(value: unknown): value is WishSubmission {
  return (
    isRecord(value) &&
    typeof value["relativeName"] === "string" &&
    (typeof value["relationship"] === "string" || value["relationship"] === null) &&
    typeof value["wishMessage"] === "string"
  );
}

function isGuestSubmissionState(value: unknown): value is GuestSubmissionState {
  return (
    isRecord(value) &&
    (value["guess"] === null || isGuessSubmission(value["guess"])) &&
    (value["wish"] === null || isWishSubmission(value["wish"]))
  );
}

export function parseGuestSubmissionState(serialized: string | null): GuestSubmissionState {
  if (serialized === null) return EMPTY_GUEST_SUBMISSIONS;

  const parsed: unknown = JSON.parse(serialized);
  if (!isGuestSubmissionState(parsed)) {
    throw new Error("Saved submission data is invalid.");
  }
  return parsed;
}
