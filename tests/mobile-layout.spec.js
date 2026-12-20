// Fronteira D: o layout em telas pequenas, observado na geometria do que está visível na tela.
const { test, expect } = require('@playwright/test');
const { openPhone } = require('./support/phone');
const { startOnlineMatch } = require('./support/match');

const PHONES = ['iPhone SE', 'iPhone 14', 'Pixel 7'];

// Tudo que se toca e está visível: dentro da largura da tela e com pelo menos 44x44 px (alvo de toque mínimo).
async function layoutProblems(page) {
  // mede com a tela parada: espera as animações de entrada (as que têm fim) terminarem
  await page.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running' || a.effect.getComputedTiming().iterations === Infinity));
  return page.evaluate(() => {
    const out = [], W = innerWidth;
    if (document.documentElement.scrollWidth > W) out.push(`rolagem lateral: ${document.documentElement.scrollWidth}px numa tela de ${W}px`);
    const name = el => (el.id ? '#' + el.id : el.tagName.toLowerCase()) + ' "' + (el.getAttribute('aria-label') || el.textContent || el.value || '').trim().slice(0, 24) + '"';
    for (const el of document.querySelectorAll('button, input:not([type=hidden]), select, [role=tab], .seg label')) {
      const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      if (!r.width || !r.height || cs.visibility === 'hidden' || el.closest('[hidden]')) continue;
      if (el.matches('.seg input, input[type=radio]')) continue;             // o alvo do rádio é o rótulo (.seg label)
      if (r.left < -1 || r.right > W + 1) out.push(`${name(el)} sai da tela (${Math.round(r.left)}..${Math.round(r.right)} de ${W})`);
      const small = el.matches('input[type=checkbox]') ? (el.closest('label').getBoundingClientRect()) : r;
      if (Math.round(small.height) < 44 || Math.round(small.width) < 44) out.push(`${name(el)} pequeno demais para o dedo (${Math.round(small.width)}x${Math.round(small.height)})`);
    }
    return out;
  });
}

for (const phone of PHONES) {
  test.describe(phone, () => {
    test('de pé, as telas do menu cabem na largura e todo toque tem alvo de dedo', async ({ browser }) => {
      const { page, finger } = await openPhone(browser, { phone });
      expect(await layoutProblems(page), 'abertura').toEqual([]);
      // o logo cabe numa linha só e não fica embaixo do botão de volume
      const logo = await page.locator('.logo').boundingBox(), vol = await page.locator('#audioBtn').boundingBox();
      const logoSize = await page.locator('.logo').evaluate(el => parseFloat(getComputedStyle(el).fontSize));
      expect(logo.height, 'logo numa linha').toBeLessThan(logoSize * 1.5);
      expect(logo.y >= vol.y + vol.height || logo.x + logo.width <= vol.x, 'logo longe do botão de volume').toBe(true);

      await finger.tapOn(page.getByRole('button', { name: 'Jogar' }).first());
      await expect(page.locator('#hostBox')).toBeVisible();
      expect(await layoutProblems(page), 'criar sala').toEqual([]);

      await finger.tapOn(page.getByRole('tab', { name: 'Entrar' }));
      expect(await layoutProblems(page), 'entrar').toEqual([]);

      await finger.tapOn(page.getByRole('button', { name: 'Volume' }).first());
      expect(await layoutProblems(page), 'volume').toEqual([]);
      await finger.tap(10, 10);

      await finger.tapOn(page.getByRole('tab', { name: 'Criar Sala' }));
      await page.locator('#hNick').fill('Teste');
      await finger.tapOn(page.getByRole('button', { name: 'Criar Sala' }));
      await expect(page.locator('#lobbyCode')).toHaveText(/^[A-Z2-9]{5}$/);
      expect(await layoutProblems(page), 'sala').toEqual([]);
    });

    test('na partida, deitado, placar, botões e controles de toque cabem na tela; de pé, pede para girar', async ({ browser }) => {
      const { host: { page } } = await startOnlineMatch(browser, { phone });
      for (const id of ['#board', '#tools', '#stick', '#kickBtn']) await expect(page.locator(id), id).toBeInViewport({ ratio: 1 });
      expect(await layoutProblems(page), 'partida deitado').toEqual([]);
      const board = await page.locator('#board').boundingBox(), tools = await page.locator('#tools').boundingBox();
      expect(board.x + board.width, 'placar não fica embaixo dos botões').toBeLessThanOrEqual(tools.x);

      const { width, height } = page.viewportSize();
      await page.setViewportSize({ width: height, height: width });   // levanta o celular no meio da partida
      await expect(page.getByRole('alert').filter({ hasText: 'Gire o Celular' })).toBeVisible();
      await expect(page.locator('#kickBtn')).toBeHidden();
    });
  });
}

test('menu com o celular deitado: um aviso só, pedindo para ficar em pé', async ({ browser }) => {
  const { page } = await openPhone(browser, { phone: 'Pixel 7', landscape: true });
  const alert = page.getByRole('alert').filter({ hasText: 'Gire o Celular' });
  await expect(alert).toBeVisible();
  await expect(alert.getByText('O menu e a sala ficam com o celular em pé.')).toBeVisible();
  await expect(alert.getByText('A partida é jogada com a tela deitada.')).toBeHidden();
  await expect(page.getByRole('alert').filter({ visible: true })).toHaveCount(1);
});
