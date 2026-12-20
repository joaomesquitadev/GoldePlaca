// Partida online 1x1 entre dois celulares, montada só pela tela, como as pessoas fazem:
// o anfitrião cria a sala de pé, o visitante entra pelo código, o anfitrião começa e os dois deitam o celular.
const { expect } = require('@playwright/test');
const { openPhone, createNetwork } = require('./phone');

async function startOnlineMatch(browser, { phone = 'Pixel 7' } = {}) {
  const network = createNetwork();                                // dois celulares de verdade: cada um na sua janela
  const host = await openPhone(browser, { phone, query: '?test=1', network });
  const guest = await openPhone(browser, { phone, query: '?test=1', network });

  await host.finger.tapOn(host.page.getByRole('button', { name: 'Jogar' }).first());
  await host.page.locator('#hNick').fill('Anfitrião');
  await host.finger.tapOn(host.page.getByRole('button', { name: 'Criar Sala' }));
  const code = host.page.locator('#lobbyCode');
  await expect(code).toHaveText(/^[A-Z2-9]{5}$/);
  await host.finger.tapOn(host.page.locator('#roomCfg').getByRole('button', { name: '1x1' }));

  await guest.finger.tapOn(guest.page.getByRole('button', { name: 'Jogar' }).first());
  await guest.finger.tapOn(guest.page.getByRole('tab', { name: 'Entrar' }));
  await guest.page.locator('#jNick').fill('Visitante');
  await guest.page.locator('#fCode').fill(await code.textContent());
  await guest.finger.tapOn(guest.page.getByRole('button', { name: 'Entrar na Sala' }));

  const start = host.page.getByRole('button', { name: 'Começar Partida' });
  await expect(start).toBeEnabled({ timeout: 10_000 });
  await host.finger.tapOn(start);
  const { width, height } = host.page.viewportSize();
  for (const p of [host.page, guest.page]) {
    await p.setViewportSize({ width: height, height: width });           // deita o celular
    await expect(p.locator('#board')).toBeVisible();
  }
  // a bola só rola depois do apito: espera sair da contagem inicial
  await expect.poll(() => host.page.evaluate(() => window.__gol.snapshot().state), { timeout: 10_000 }).not.toBe('ready');
  return { host, guest };
}

module.exports = { startOnlineMatch };
