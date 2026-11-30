import { describe, expect, it } from "vitest";
import { helpText, ADMIN_COMMANDS } from "@/lib/admin-commands";

describe("admin help text (F06 criterion 5)", () => {
  it("lists every valid command", () => {
    const text = helpText();
    for (const c of ADMIN_COMMANDS) expect(text).toContain(c.command);
    expect(text).toContain("/help");
    expect(text).toContain("/start");
  });
});
