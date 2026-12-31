import { describe, expect, it, vi } from "vitest";
import { copyText } from "./clipboard";

describe("copyText", () => {
  it("writes the text to the clipboard", async () => {
    const clipboard = { writeText: vi.fn(async () => {}) };

    await expect(copyText("Se7en (1995)", clipboard)).resolves.toBe(true);
    expect(clipboard.writeText).toHaveBeenCalledWith("Se7en (1995)");
  });

  it("reports a refusal as a failure", async () => {
    const clipboard = {
      writeText: vi.fn(async () => {
        throw new DOMException("Write permission denied.", "NotAllowedError");
      }),
    };

    await expect(copyText("Se7en (1995)", clipboard)).resolves.toBe(false);
  });

  it("reports a missing clipboard as a failure", async () => {
    // Tests run in Node, which has no clipboard, like an insecure (http) page.
    await expect(copyText("Se7en (1995)")).resolves.toBe(false);
  });
});
