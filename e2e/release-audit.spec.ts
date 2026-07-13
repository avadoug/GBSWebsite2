import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function acceptGate(page: import("@playwright/test").Page) {
  const gate = page.getByRole("dialog");
  if (await gate.isVisible()) {
    for (const checkbox of await gate.getByRole("checkbox").all()) await checkbox.check();
    await gate.getByRole("button", { name: /enter GBS/i }).click();
  }
}

test("major routes have no runtime errors or horizontal overflow", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  const runtimeErrors: string[] = [];
  page.on("pageerror", error => runtimeErrors.push(`pageerror: ${error.message}`));
  page.on("console", message => { if (message.type() === "error") runtimeErrors.push(`console: ${message.text()}`); });
  for (const route of ["/", "/community", "/learn", "/chat", "/wall", "/terms", "/privacy", "/admin", "/settings", "/profile/auditor"]) {
    await page.goto(route, { waitUntil: "load" });
    await acceptGate(page);
    const layout = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      offenders: [...document.querySelectorAll<HTMLElement>("body *")].filter(element => {
        const rect = element.getBoundingClientRect();
        return rect.right > document.documentElement.clientWidth + 1 || rect.left < -1;
      }).slice(0, 8).map(element => `${element.tagName.toLowerCase()}.${element.className}:${Math.round(element.getBoundingClientRect().left)}..${Math.round(element.getBoundingClientRect().right)}`),
    }));
    expect(layout.overflow, `${route} horizontal overflow; ${layout.offenders.join(" | ")}`).toBeLessThanOrEqual(1);
  }
  await page.goto("/");
  await page.screenshot({ path: testInfo.outputPath("home.png"), fullPage: true });
  expect(runtimeErrors).toEqual([]);
});

test("home, chat, and wall pass automated accessibility smoke checks", async ({ page }) => {
  for (const route of ["/", "/chat", "/wall"]) {
    await page.goto(route);
    await acceptGate(page);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations, `${route}: ${results.violations.map(v => v.id).join(", ")}`).toEqual([]);
  }
});
