// దిక్సూచి: గడియారం పక్కన బటన్, ఫోన్ sensor (నకిలీ) తో దిక్కు, తూర్పు గుర్తు, WhatsApp చిత్రం
import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route(/googletagmanager|_vercel\/insights|fonts\.googleapis|nominatim/, (r) => r.abort());
});

test("దిక్కు చూపుతుంది, తూర్పు వైపు ఆకుపచ్చ", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /దిక్సూచి/ }).first().click();
  const dlg = page.getByRole("dialog", { name: /దిక్సూచి/ });
  await expect(dlg).toBeVisible();
  await expect(dlg.locator(".rb-diks__time")).toContainText(/ఉదయం|మధ్యాహ్నం|సాయంత్రం|రాత్రి/);
  await dlg.getByRole("button", { name: "దిక్సూచి ప్రారంభించండి" }).click();
  // Android: deviceorientationabsolute, alpha = 270 → heading 90° = తూర్పు
  await page.evaluate(() => {
    for (let i = 0; i < 30; i++) {
      const e = new Event("deviceorientationabsolute") as Event & { alpha: number; absolute: boolean };
      Object.assign(e, { alpha: 270, absolute: true });
      window.dispatchEvent(e);
    }
  });
  await expect(dlg.locator(".rb-diks__facing b")).toHaveText("తూర్పు");
  await expect(dlg.getByText("దిక్పాలకుడు: ఇంద్రుడు")).toBeVisible();
  await expect(dlg.locator(".rb-diks__east")).toBeVisible();
  // ఈశాన్యం: alpha 315 → 45°
  await page.evaluate(() => {
    for (let i = 0; i < 60; i++) {
      const e = new Event("deviceorientationabsolute") as Event & { alpha: number };
      Object.assign(e, { alpha: 315 });
      window.dispatchEvent(e);
    }
  });
  await expect(dlg.locator(".rb-diks__facing b")).toHaveText("ఈశాన్యం");
  await expect(dlg.locator(".rb-diks__east")).toHaveCount(0);
});

test("sensor లేకపోతే తెలుగు సందేశం", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /దిక్సూచి/ }).first().click();
  await page.getByRole("button", { name: "దిక్సూచి ప్రారంభించండి" }).click();
  await expect(page.locator(".rb-diks__err")).toContainText("compass sensor", { timeout: 8000 });
});

test("WhatsApp: చిత్రం తయారై share / download అవుతుంది", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /దిక్సూచి/ }).first().click();
  await page.evaluate(() => {
    (window as unknown as { __shared: number }).__shared = 0;
    Object.defineProperty(navigator, "canShare", { value: () => true, configurable: true });
    Object.defineProperty(navigator, "share", {
      value: async (d: { files?: File[]; text?: string }) => {
        const w = window as unknown as { __shared: number; __text: string; __size: number };
        w.__shared = d.files?.length ?? 0;
        w.__text = d.text ?? "";
        w.__size = d.files?.[0]?.size ?? 0;
      },
      configurable: true,
    });
  });
  await page.getByRole("dialog", { name: /దిక్సూచి/ }).getByRole("button", { name: "WhatsApp లో పంపండి" }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __shared: number }).__shared), { timeout: 15000 }).toBe(1);
  const { text, size } = await page.evaluate(() => ({ text: (window as unknown as { __text: string }).__text, size: (window as unknown as { __size: number }).__size }));
  expect(text).toContain("ratnalabala.vercel.app");
  expect(text).toMatch(/ఇప్పుడు (ఉదయం|మధ్యాహ్నం|సాయంత్రం|రాత్రి)/);
  expect(size).toBeGreaterThan(20000);
});

test("English అంకెలు: దిక్సూచిలో మార్చితే గడియారం కూడా వెంటనే మారుతుంది", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /దిక్సూచి/ }).first().click();
  const dlg = page.getByRole("dialog", { name: /దిక్సూచి/ });
  await expect(dlg.locator(".rb-diks__time")).toHaveText(/[౦-౯]/);
  await dlg.getByRole("button", { name: /English అంకెలు/ }).click();
  await expect(dlg.locator(".rb-diks__time")).toHaveText(/^\d{1,2}:\d{2}:\d{2}/);
  await expect(dlg.locator(".rb-diks__time")).not.toHaveText(/[౦-౯]/);
  await dlg.getByRole("button", { name: "దిక్సూచి ప్రారంభించండి" }).click();
  await page.evaluate(() => { for (let i = 0; i < 30; i++) { const e = new Event("deviceorientationabsolute"); Object.assign(e, { alpha: 270 }); window.dispatchEvent(e); } });
  await expect(dlg.locator(".rb-diks__facing")).toContainText("90°");
  await dlg.getByRole("button", { name: "మూసివేయండి" }).click();
  await expect(page.locator(".rb-tclock__time").first()).toHaveText(/^\d{1,2}:\d{2}/);
  await page.reload();
  await expect(page.locator(".rb-tclock__time").first()).toHaveText(/^\d{1,2}:\d{2}/);
  // మళ్ళీ తెలుగు
  await page.getByRole("button", { name: /దిక్సూచి/ }).first().click();
  await page.getByRole("dialog", { name: /దిక్సూచి/ }).getByRole("button", { name: /తెలుగు అంకెలు/ }).click();
  await expect(page.locator(".rb-diks__time")).toHaveText(/[౦-౯]/);
});
