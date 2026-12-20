// Fronteira C: os controles de toque durante a partida, observados no estado do jogo (?test=1) e na saída de áudio.
const { test, expect } = require('@playwright/test');
const { startOnlineMatch } = require('./support/match');
const { soundLevel, soundPeak, AUDIBLE, SILENT } = require('./support/phone');

const me = page => page.evaluate(() => window.__gol.snapshot().me);

test('arrastar o dedo na metade esquerda move o seu jogador para onde o dedo foi', async ({ browser }) => {
  const { host } = await startOnlineMatch(browser);
  const before = await me(host.page);

  await host.finger.down(200, 200);
  await host.finger.move(200, 320);                                // puxa o direcional para baixo
  await host.page.waitForTimeout(700);
  const after = await me(host.page);
  await host.finger.up();

  expect(after.y - before.y).toBeGreaterThan(25);                 // desceu
  expect(Math.abs(after.x - before.x)).toBeLessThan(15);         // sem andar de lado
});

test('quem cobra a saída leva a bola e chuta pelo toque: a bola sai andando e os dois celulares ouvem o chute', async ({ browser }) => {
  const { host, guest } = await startOnlineMatch(browser);
  const phones = [host, guest];
  const snap = p => p.page.evaluate(() => window.__gol.snapshot());
  const kicker = (await snap(host)).kickoffMine ? host : guest;
  for (const p of phones) {                                       // a música do menu termina de sumir: campo em silêncio antes do chute
    await expect.poll(() => soundLevel(p.page), { timeout: 6_000 }).toBeLessThan(SILENT);
    await p.page.evaluate(() => window.__speaker.resetPeak());
  }
  const { me, ball: ball0 } = await snap(kicker);
  const toBall = Math.sign(ball0.x - me.x);                       // a bola fica no meio; o jogador, no seu lado

  await kicker.finger.down(200, 200, 1); await kicker.finger.move(200 + 130 * toBall, 200, 1);   // polegar esquerdo: direcional rumo à bola
  await kicker.finger.down(820, 340, 2);                          // polegar direito: segura o chute

  await expect.poll(async () => { const b = (await snap(host)).ball; return Math.hypot(b.x - ball0.x, b.y - ball0.y); },
    { timeout: 8_000 }).toBeGreaterThan(40);
  await kicker.finger.up(2); await kicker.finger.up(1);
  for (const p of phones) await expect.poll(() => soundPeak(p.page), { timeout: 2_000 }).toBeGreaterThan(AUDIBLE);
});
