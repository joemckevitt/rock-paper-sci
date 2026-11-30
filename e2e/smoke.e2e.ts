import { test, expect, type Page } from "@playwright/test";

// Smoke test for the deployed web page. The scoreboard is shared with real
// players, so this plays a single round and never confirms a reset.

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(`page error: ${err.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console error: ${msg.text()}`);
  });
  return errors;
}

const played = async (page: Page) => Number(await page.locator("#played").textContent());

test("the API is up", async ({ request }) => {
  const res = await request.get("/health");
  expect(res.ok()).toBe(true);
  expect(await res.json()).toEqual({ status: "ok" });
});

test("a player can play a round from their phone", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/");

  await expect(page).toHaveTitle("Rock, Paper, Scissors");
  for (const move of ["rock", "paper", "scissors"]) {
    await expect(page.getByRole("button", { name: `Play ${move}` })).toBeVisible();
  }

  // Score loads from GET /score (shows "–" until it does)
  await expect(page.locator("#played")).toHaveText(/^\d+$/);
  const before = await played(page);

  await page.getByRole("button", { name: "Play rock" }).click();
  await expect(page.locator("#message")).toHaveText(
    /^(You win! 🎉|You lose\.|It's a draw\.) The computer picked (rock|paper|scissors)\.$/,
  );
  await expect(page.locator("#player-emoji")).toHaveText("🪨");
  await expect(page.locator("#computer-emoji")).toHaveText(/🪨|📄|✂️/);
  // At least our round; other people may be playing at the same time
  expect(await played(page)).toBeGreaterThan(before);
  await expect(page.getByRole("button", { name: "Play rock" })).toBeEnabled();

  expect(errors).toEqual([]);
});

test("reset asks for confirmation and cancelling keeps the score", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/");
  await expect(page.locator("#played")).toHaveText(/^\d+$/);
  const before = await played(page);

  let dialogMessage = "";
  page.once("dialog", (dialog) => {
    dialogMessage = dialog.message();
    void dialog.dismiss();
  });
  await page.getByRole("button", { name: "Reset score" }).click();

  expect(dialogMessage).toBe("Reset the score for everyone?");
  // Cancelled, so no DELETE /score: the score can only have gone up
  expect(await played(page)).toBeGreaterThanOrEqual(before);
  await expect(page.locator("#message")).not.toHaveText("Score reset. Fresh start!");

  expect(errors).toEqual([]);
});
