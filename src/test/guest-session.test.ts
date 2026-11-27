import { describe, expect, it } from "vitest";

import {
  EMPTY_GUEST_SUBMISSIONS,
  parseGuestSubmissionState,
  type GuestSubmissionState,
} from "@/lib/guest-session";

describe("guest submission session state", () => {
  it("restores partial submissions after a refresh", () => {
    const saved: GuestSubmissionState = {
      guess: { guestName: "Alex", babyNameGuess: "Mira" },
      wish: null,
    };

    expect(parseGuestSubmissionState(JSON.stringify(saved))).toEqual(saved);
  });

  it("restores both submissions so the thank-you can survive a refresh", () => {
    const saved: GuestSubmissionState = {
      guess: { guestName: "Alex", babyNameGuess: "Mira" },
      wish: {
        relativeName: "Alex",
        relationship: "Aunt",
        wishMessage: "Wishing you a lifetime of joy!",
      },
    };

    expect(parseGuestSubmissionState(JSON.stringify(saved))).toEqual(saved);
  });

  it("starts empty when this tab has no saved submissions", () => {
    expect(parseGuestSubmissionState(null)).toEqual(EMPTY_GUEST_SUBMISSIONS);
  });

  it("rejects malformed saved data", () => {
    expect(() => parseGuestSubmissionState('{"guess":true,"wish":null}')).toThrow(
      "Saved submission data is invalid.",
    );
  });
});
