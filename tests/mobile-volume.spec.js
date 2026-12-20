// Fronteira B: o controle de som no celular (mute e volume), observado na saída de áudio e na tela.
const { test, expect } = require('@playwright/test');
const { openPhone, soundLevel, AUDIBLE, SILENT } = require('./support/phone');

test('no celular, o botão de volume abre o controle e "Sem Som" silencia de verdade', async ({ browser }) => {
  const { page, finger } = await openPhone(browser);
  await finger.tap(16, 420);
  await expect.poll(() => soundLevel(page), { timeout: 15_000 }).toBeGreaterThan(AUDIBLE);

  await finger.tapOn(page.getByRole('button', { name: 'Volume' }).first());
  await finger.tapOn(page.getByText('Sem Som'));

  await expect.poll(() => soundLevel(page), { timeout: 3_000 }).toBeLessThan(SILENT);
});

test('o volume escolhido no celular continua o mesmo depois de recarregar', async ({ browser }) => {
  const { page, finger } = await openPhone(browser);
  await finger.tap(16, 420);
  await finger.tapOn(page.getByRole('button', { name: 'Volume' }).first());
  await page.getByLabel('Música do Menu').fill('35');

  await page.reload();
  await finger.tap(16, 420);
  await finger.tapOn(page.getByRole('button', { name: 'Volume' }).first());

  await expect(page.getByLabel('Música do Menu')).toHaveValue('35');
  await expect(page.locator('#volMusicO')).toHaveText('35%');
});
