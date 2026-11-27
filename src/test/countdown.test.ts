import { describe, expect, it } from "vitest";

import { NAME_REVEAL_AT } from "@/lib/baby-name";
import { getCountdownParts } from "@/lib/countdown";

describe("name reveal countdown", () => {
  it("uses December 3, 2026 at 11:59 AM IST", () => {
    expect(NAME_REVEAL_AT.toISOString()).toBe("2026-12-03T06:29:00.000Z");
  });

  it("counts down in days, hours, minutes, and seconds", () => {
    const revealAt = NAME_REVEAL_AT.getTime();
    const currentTime = revealAt - 90_061_000;

    expect(getCountdownParts(revealAt, currentTime)).toEqual({
      days: 1,
      hours: 1,
      minutes: 1,
      seconds: 1,
    });
  });

  it("does not produce negative time after the reveal", () => {
    const revealAt = NAME_REVEAL_AT.getTime();

    expect(getCountdownParts(revealAt, revealAt + 1_000)).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
  });
});
