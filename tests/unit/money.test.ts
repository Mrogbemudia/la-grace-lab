import { describe, expect, it } from "vitest";
import { formatNaira } from "@/lib/money";

describe("formatNaira", () => {
  it("formats whole naira with thousands separators", () => {
    expect(formatNaira(500)).toBe("₦500");
    expect(formatNaira(12500)).toBe("₦12,500");
    expect(formatNaira(1250000)).toBe("₦1,250,000");
    expect(formatNaira(0)).toBe("₦0");
  });
});
