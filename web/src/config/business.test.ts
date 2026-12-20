import { expect, it } from "vitest";
import { business } from "./business";

it("uses the same US number for display, calls and SMS", () => {
  expect(business.phone).toMatch(/^\d{3}-\d{3}-\d{4}$/);
  const number = "+1" + business.phone.replaceAll("-", "");
  expect(business.tel).toBe("tel:" + number);
  expect(business.sms).toBe("sms:" + number);
});

it("exposes a valid public origin and Mountain Time zone", () => {
  const url = new URL(business.origin);
  expect(url.protocol).toBe("https:");
  expect(url.origin).toBe(business.origin);
  expect(new Intl.DateTimeFormat("en-US", { timeZone: business.hours.timeZone })
    .resolvedOptions().timeZone).toBe("America/Denver");
});
