import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ThankYou } from "@/components/thank-you";

describe("submission thank-you screen", () => {
  it("shows both submitted values and their relationship without the forms", () => {
    render(
      <ThankYou
        guess={{ guestName: "Alex", babyNameGuess: "Mira" }}
        wish={{
          relativeName: "Alex",
          relationship: "Aunt",
          wishMessage: "Wishing you a lifetime of joy!",
        }}
        sessionNotice={null}
      />,
    );

    expect(screen.getByRole("heading", { name: "Thank you for sharing your love!" })).toBeVisible();
    expect(screen.getByText("Mira")).toBeVisible();
    expect(screen.getByText(/Alex · Aunt/)).toBeVisible();
    expect(screen.getByText("Wishing you a lifetime of joy!")).toBeVisible();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});
