// Fronteira A: o som no celular, observado na saída de áudio.
const { test, expect } = require('@playwright/test');
const { openPhone, soundLevel, AUDIBLE, SILENT } = require('./support/phone');

test('o primeiro toque na tela libera a música do menu', async ({ browser }) => {
  const { page, finger } = await openPhone(browser);
  await page.waitForTimeout(1000);
  expect(await soundLevel(page)).toBe(0);                       // nada toca sozinho: sem autoplay

  await finger.tap(16, 420);                                     // toque numa área vazia da abertura

  await expect.poll(() => soundLevel(page), { timeout: 15_000 }).toBeGreaterThan(AUDIBLE);
});

test('trocar de aba ou bloquear a tela silencia o jogo', async ({ browser }) => {
  const { page, finger } = await openPhone(browser);
  await finger.tap(16, 420);
  await expect.poll(() => soundLevel(page), { timeout: 15_000 }).toBeGreaterThan(AUDIBLE);

  await page.evaluate(() => window.__visibility.set(true));      // o sistema esconde a página

  await expect.poll(() => soundLevel(page), { timeout: 3_000 }).toBeLessThan(SILENT);
});

test('ao voltar para o jogo, o próximo toque traz o som de volta', async ({ browser }) => {
  const { page, finger } = await openPhone(browser);
  await finger.tap(16, 420);
  await expect.poll(() => soundLevel(page), { timeout: 15_000 }).toBeGreaterThan(AUDIBLE);
  await page.evaluate(() => window.__visibility.set(true));
  await expect.poll(() => soundLevel(page), { timeout: 3_000 }).toBeLessThan(SILENT);

  await page.evaluate(() => window.__visibility.set(false));
  await finger.tap(16, 420);

  await expect.poll(() => soundLevel(page), { timeout: 5_000 }).toBeGreaterThan(AUDIBLE);
});

test('depois de uma interrupção do sistema (ligação, outro app), o próximo toque traz o som de volta', async ({ browser }) => {
  const { page, finger } = await openPhone(browser);
  await finger.tap(16, 420);
  await expect.poll(() => soundLevel(page), { timeout: 15_000 }).toBeGreaterThan(AUDIBLE);

  await page.evaluate(() => window.__speaker.interrupt());
  await expect.poll(() => soundLevel(page), { timeout: 3_000 }).toBeLessThan(SILENT);
  await finger.tap(16, 420);

  await expect.poll(() => soundLevel(page), { timeout: 5_000 }).toBeGreaterThan(AUDIBLE);
});
