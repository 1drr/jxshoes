import { expect, it } from "vitest";

it("disables new account signup while retaining email sign-in", async () => {
  const response = await fetch(`${import.meta.env['VITE_SUPABASE_URL']}/auth/v1/settings`, {
    headers: { apikey: import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'] },
  });
  expect(response.ok).toBe(true);
  const settings = await response.json();
  expect(settings.disable_signup).toBe(true);
  expect(settings.external.email).toBe(true);
}, 15000);