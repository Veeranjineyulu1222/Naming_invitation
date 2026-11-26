import { describe, expect, it } from "vitest";

import { storageBucketForRecord } from "@/lib/media";

describe("legacy media storage names", () => {
  it("maps baby photos to their Cloud bucket", () => {
    expect(storageBucketForRecord("baby_photos")).toBe("baby-photos");
  });

  it("maps parents photos to their Cloud bucket", () => {
    expect(storageBucketForRecord("parents_photo")).toBe("parents-photo");
  });

  it("maps the intro video to its Cloud bucket", () => {
    expect(storageBucketForRecord("intro_video")).toBe("intro-video");
  });

  it("rejects unknown bucket names", () => {
    expect(storageBucketForRecord("unexpected_bucket")).toBeNull();
  });
});