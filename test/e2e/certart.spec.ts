import { promises as fs } from 'node:fs';
import { expect, test } from '@playwright/test';

async function attachErrorTracking(page: import('@playwright/test').Page) {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('response', (res) => {
    const url = res.url();
    if (
      res.status() >= 400 &&
      !url.includes('/_vercel/insights/') &&
      !url.includes('fonts.googleapis.com') &&
      !url.includes('fonts.gstatic.com')
    ) {
      errors.push(`http ${res.status()}: ${url}`);
    }
  });
  return errors;
}

test.describe('CertArt E2E Suite', () => {
  test('home 3D gallery, layout modes, drawers, and viewer to studio deep link', async ({
    page,
  }) => {
    const errors = await attachErrorTracking(page);
    await page.goto('/');

    const enterBtn = page.getByRole('button', { name: 'Enter 3D certificate showcase' });
    if (await enterBtn.isVisible().catch(() => false)) {
      await enterBtn.click();
    }

    await expect(page.locator('[data-sgr-slot]')).toHaveCount(60);

    // Switch Spiral -> Orbit
    const orbitBtn = page.getByRole('button', { name: 'Orbit' });
    await orbitBtn.click();
    await expect(orbitBtn).toHaveAttribute('aria-pressed', 'true');

    // Open Menu drawer & close with Escape
    const menuBtn = page.getByRole('button', { name: 'Open CertArt menu' });
    await menuBtn.click();
    const menuPanel = page.locator('#sgr-menu-panel');
    await expect(menuPanel).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menuPanel).toBeHidden();

    // Open About drawer & verify content
    await page.getByRole('button', { name: 'About CertArt' }).click();
    const aboutPanel = page.locator('#sgr-about-panel');
    await expect(aboutPanel).toBeVisible();
    await page.getByRole('button', { name: 'Close about panel' }).click();
    await expect(aboutPanel).toBeHidden();

    // Click a currently visible front-layer card to open Viewer modal, then navigate to /studio?template=...
    const visibleCard = page.locator('[data-sgr-slot]:visible').first();
    await visibleCard.focus();
    await visibleCard.press('Enter');
    const viewer = page.locator('.sgr-viewer[role="dialog"]');
    await expect(viewer).toBeVisible();

    const makeBtn = viewer.getByRole('link', { name: 'MAKE ONE LIKE THIS' });
    await expect(makeBtn).toHaveAttribute('href', /\/studio\?template=/);
    await makeBtn.click();

    await page.waitForURL(/\/studio\?template=/);
    await expect(page.locator('canvas.sgr-cert-canvas')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('studio preset switch, industry filter, signature draw pad, CSV roster, PNG/ZIP/PDF downloads', async ({
    page,
  }) => {
    const errors = await attachErrorTracking(page);
    await page.goto('/studio?template=obsidian-noir');

    const loadedFontFamilies = await page.evaluate(async () => {
      await document.fonts.load('400 16px "Departure Mono"');
      await document.fonts.load('600 40px "General Sans"');
      await document.fonts.ready;
      return Array.from(document.fonts)
        .filter((f) => f.status === 'loaded')
        .map((f) => f.family.replace(/['"]/g, ''));
    });
    expect(loadedFontFamilies).toContain('General Sans');
    expect(loadedFontFamilies).toContain('Departure Mono');

    const canvas = page.locator('canvas.sgr-cert-canvas');
    await expect(canvas).toBeVisible();

    const tabs = page.locator('.sgr-tabs button[role="tab"]');
    const isMobileTabs = await tabs.first().isVisible().catch(() => false);

    // 0. Verify QRArt-exact desktop geometry (360px settings card, +26/+14 Preview offset) & hidden healthy status
    if (!isMobileTabs) {
      const metrics = await page.evaluate(() => {
        const controls = document.querySelector('.sgr-controls')?.getBoundingClientRect();
        const stage = document.querySelector('.sgr-stage')?.getBoundingClientRect();
        const preview = document.querySelector('.sgr-stagehead strong')?.getBoundingClientRect();
        return {
          controlsW: controls ? Math.round(controls.width) : 0,
          previewDx: stage && preview ? Math.round(preview.x - stage.x) : 0,
          previewDy: stage && preview ? Math.round(preview.y - stage.y) : 0,
        };
      });
      expect(metrics.controlsW).toBe(360);
      expect(metrics.previewDx).toBe(26);
      expect(metrics.previewDy).toBe(14);
    }
    await expect(page.locator('#sgr-status')).toBeHidden();

    // 1. Industry filter, multi-industry preset switch & custom Color Picker popover
    if (isMobileTabs) await tabs.nth(0).click();
    await page.getByRole('button', { name: 'Healthcare', exact: true }).click();
    await page.getByRole('button', { name: /Clinical Pearl/i }).click();
    await page.getByRole('button', { name: 'All', exact: true }).click();
    await page.getByRole('button', { name: /Summit Ivory/i }).click();
    await page.getByRole('button', { name: 'Pick global ink color' }).click();
    const hexInput = page.getByRole('textbox', { name: 'Hex color code' });
    await expect(hexInput).toBeVisible();
    const pickerBounds = await page.evaluate(() => {
      const pop = document.querySelector('.sgr-popover')?.getBoundingClientRect();
      const sv = document.querySelector('.sgr-cpick-sv')?.getBoundingClientRect();
      const presets = document.querySelector('.sgr-cpick-presets')?.getBoundingClientRect();
      return {
        fitsViewport: Boolean(pop && pop.left >= 0 && pop.right <= window.innerWidth),
        svFitsPop: Boolean(pop && sv && Math.round(sv.right) <= Math.round(pop.right)),
        presetsFitPop: Boolean(pop && presets && Math.round(presets.right) <= Math.round(pop.right)),
      };
    });
    expect(pickerBounds.fitsViewport).toBe(true);
    expect(pickerBounds.svFitsPop).toBe(true);
    expect(pickerBounds.presetsFitPop).toBe(true);
    await hexInput.fill('#17284A');
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(hexInput).toBeHidden();

    const [configDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Save JSON', exact: true }).click(),
    ]);
    expect(configDownload.suggestedFilename()).toBe('summit-ivory-layout.json');
    const configPath = await configDownload.path();
    const configJson = JSON.parse(await fs.readFile(configPath!, 'utf8')) as {
      version?: number;
      presetId?: string;
    };
    expect(configJson.version).toBe(1);
    expect(configJson.presetId).toBe('summit-ivory');

    // 2. Layers -> Built-in Serif typeface + Reset/Center X + keyboard canvas nudge & stepper
    if (isMobileTabs) await tabs.nth(1).click();
    await page.getByRole('button', { name: 'Serif', exact: true }).click();
    await page.getByRole('button', { name: 'Center X', exact: true }).click();
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await expect(page.locator('#sgr-status')).toBeHidden();

    await canvas.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press(']');
    await expect(page.locator('.sgr-stepper-name')).toContainText('2/12');
    await page.keyboard.press('[');
    await expect(page.locator('.sgr-stepper-name')).toContainText('1/12');

    // 3. Recipient stepper, custom Select & Calendar UI, CSV tokens & Longest name
    await page.getByRole('button', { name: 'Next recipient' }).click();
    await expect(page.locator('.sgr-stepper-name')).toContainText('2/12');

    if (isMobileTabs) await tabs.nth(3).click();
    // Test custom Calendar popover before switching to Custom Text
    const dateBtn = page.locator('#sgr-cert-date');
    await dateBtn.click();
    await page.getByRole('button', { name: 'Today', exact: true }).click();

    await page.locator('#sgr-date-format').click();
    await page.getByRole('option', { name: 'Custom Text / Time' }).click();
    await page.locator('#sgr-custom-date-text').fill('Dec 9, 2026 · 14:30 IST');

    const rosterArea = page.locator('#sgr-roster');
    await rosterArea.fill('');
    await expect(page.locator('#sgr-status')).toBeVisible();
    await expect(page.locator('#sgr-statusText')).toContainText('Empty roster');

    await rosterArea.fill('name,track,hours\nAlex Rivera,Systems,12h\nAlex Rivera,Systems,12h\nDr. Christopher-Alexander Montgomery III,Security,24h\nPriya Deshmukh,Design,16h');
    await expect(page.getByRole('button', { name: 'Clean dupes', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Clean dupes', exact: true }).click();
    await expect(page.locator('#sgr-status')).toBeHidden();
    await expect(page.locator('.sgr-stepper-name')).toContainText('/3');
    await expect(page.getByRole('button', { name: '{hours}' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Export CSV', exact: true })).toBeVisible();

    await page.getByRole('button', { name: /Longest name/i }).click();
    await expect(page.locator('.sgr-stepper-name')).toContainText('Montgomery');

    // 4. Draw pad interactive signature stroke -> Apply
    if (isMobileTabs) await tabs.nth(2).click();
    await page.getByRole('button', { name: 'Draw Signature' }).click();
    const sigCanvas = page.locator('canvas.sgr-signpad-canvas');
    await expect(sigCanvas).toBeVisible();
    const box = await sigCanvas.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      await page.mouse.move(box.x + 25, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width - 30, box.y + box.height / 3);
      await page.mouse.up();
    }
    await page.getByRole('button', { name: 'Apply Signature' }).click();
    await expect(sigCanvas).toBeHidden();

    // 5. Single PNG download
    const singleBtn = page.getByRole('button', { name: /^Single$/i });
    const [pngDownload] = await Promise.all([page.waitForEvent('download'), singleBtn.click()]);
    expect(pngDownload.suggestedFilename()).toMatch(/\.png$/i);
    const pngPath = await pngDownload.path();
    expect(pngPath).toBeTruthy();
    const pngBytes = await fs.readFile(pngPath!);
    expect(pngBytes.subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));

    // 6. Batch ZIP download (3 certificates)
    const zipBtn = page.getByRole('button', { name: /^ZIP \(3\)$/i });
    const [zipDownload] = await Promise.all([page.waitForEvent('download'), zipBtn.click()]);
    expect(zipDownload.suggestedFilename()).toMatch(/\.zip$/i);
    const zipPath = await zipDownload.path();
    const zipBytes = await fs.readFile(zipPath!);
    expect(zipBytes.subarray(0, 4)).toEqual(Buffer.from([0x50, 0x4b, 0x03, 0x04]));

    // 7. 4-format bar -> PDF batch exports combined Multi-Page PDF (3 pages)
    await page.getByRole('button', { name: 'PDF', exact: true }).click();
    const pdfBtn = page.getByRole('button', { name: /^PDF \(3\)$/i });
    const [pdfDownload] = await Promise.all([page.waitForEvent('download'), pdfBtn.click()]);
    expect(pdfDownload.suggestedFilename()).toMatch(/\.pdf$/i);
    const pdfPath = await pdfDownload.path();
    const pdfText = (await fs.readFile(pdfPath!)).toString('latin1');
    expect(pdfText.startsWith('%PDF-1.4')).toBe(true);
    expect(pdfText).toContain('/Count 3');

    expect(errors).toEqual([]);
  });

  test('editorial routes, FAQ accordion, analytics hook, sitemap, robots, and 404', async ({
    page,
    request,
  }) => {
    // Check FAQs accordion
    await page.goto('/faq');
    await expect(page.getByRole('heading', { level: 1, name: 'FAQs' })).toBeVisible();
    const secondQ = page.locator('#sgr-faq-q-1');
    await secondQ.click();
    await expect(secondQ).toHaveAttribute('aria-expanded', 'true');

    // Check Contact & About & Privacy & Terms
    await page.goto('/contact');
    await expect(page.locator('a[href="mailto:certart@sagarithm.me"]')).toBeVisible();
    await expect(page.locator('a[href="https://sagarithm.me/contact"]')).toBeVisible();

    for (const route of ['/about', '/privacy', '/terms']) {
      const resp = await page.goto(route);
      expect(resp?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    }

    // Check Vercel Web Analytics injection present in DOM
    await expect(page.locator('script[src*="insights/script.js"]')).toHaveCount(1);

    // Check 404 handling
    const notFoundResp = await page.goto('/non-existent-certificate-route');
    expect(notFoundResp?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Page not found');

    // Check technical endpoints
    const smResp = await request.get('/sitemap.xml');
    expect(smResp.status()).toBe(200);
    expect(await smResp.text()).toContain('https://certart.sagarithm.me/studio');

    const rbResp = await request.get('/robots.txt');
    expect(rbResp.status()).toBe(200);
    expect(await rbResp.text()).toContain('/_next/data/');
  });
});
