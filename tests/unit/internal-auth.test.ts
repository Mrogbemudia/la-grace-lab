import { describe, expect, it } from "vitest";
import { isAuthorized } from "@/lib/internal-auth";

const SECRET = "a-very-long-test-secret-0123456789";

describe("isAuthorized (F06 criterion 6)", () => {
  it("accepts the correct bearer secret", () => {
    expect(isAuthorized(`Bearer ${SECRET}`, SECRET)).toBe(true);
  });
  it("refuses a wrong secret, a missing header and a wrong scheme", () => {
    expect(isAuthorized("Bearer wrong-wrong-wrong-wrong", SECRET)).toBe(false);
    expect(isAuthorized(null, SECRET)).toBe(false);
    expect(isAuthorized(SECRET, SECRET)).toBe(false);
    expect(isAuthorized(`Basic ${SECRET}`, SECRET)).toBe(false);
  });
  it("fails closed when the server secret is missing or too short", () => {
    expect(isAuthorized("Bearer anything", undefined)).toBe(false);
    expect(isAuthorized("Bearer short", "short")).toBe(false);
    expect(isAuthorized("Bearer ", "")).toBe(false);
  });
});
