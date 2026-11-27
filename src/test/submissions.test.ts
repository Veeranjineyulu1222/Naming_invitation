import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  insert: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: mocks.from },
}));

import { saveNameGuess, saveWish } from "@/lib/submissions";

describe("guest submissions", () => {
  beforeEach(() => {
    mocks.from.mockReset();
    mocks.insert.mockReset();
    mocks.from.mockReturnValue({ insert: mocks.insert });
    mocks.insert.mockResolvedValue({ error: null });
  });

  it("writes name guesses to the name_guesses table", async () => {
    await saveNameGuess("Alex", "Mira");

    expect(mocks.from).toHaveBeenCalledWith("name_guesses");
    expect(mocks.insert).toHaveBeenCalledWith({
      guest_name: "Alex",
      baby_name_guess: "Mira",
    });
  });

  it("writes blessings to the wishes table", async () => {
    await saveWish("Sam", "Aunt", "Wishing you a lifetime of joy!");

    expect(mocks.from).toHaveBeenCalledWith("wishes");
    expect(mocks.insert).toHaveBeenCalledWith({
      relative_name: "Sam",
      relationship: "Aunt",
      wish_message: "Wishing you a lifetime of joy!",
    });
  });

  it("surfaces Supabase insert errors", async () => {
    const error = { message: "insert denied" };
    mocks.insert.mockResolvedValue({ error });

    await expect(saveNameGuess("Alex", "Mira")).rejects.toEqual(error);
  });
});
