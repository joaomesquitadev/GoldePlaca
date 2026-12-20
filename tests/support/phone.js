// Abre o jogo num telefone emulado (tela, toque e user agent de celular) com as fronteiras externas trocadas.
const { devices } = require('@playwright/test');
const boundaries = require('./boundaries');

async function openPhone(browser, { phone = 'Pixel 7', landscape = false, query = '', network = createNetwork() } = {}) {
  const { defaultBrowserType, ...device } = devices[landscape ? phone + ' landscape' : phone];
  // densidade 1x: o layout em px de CSS é o mesmo do aparelho, mas desenhar o campo custa ~7x menos (testes mais rápidos e estáveis)
  const context = await browser.newContext({ ...device, deviceScaleFactor: 1 });
  await network.join(context);
  await context.addInitScript(boundaries);
  const page = await context.newPage();
  await page.goto('/' + query);
  network.pages.add(page);
  return { context, page, finger: await fingerOf(page) };
}

// A rede entre os celulares de um teste: o que uma janela envia chega às outras (o papel do servidor do PeerJS).
function createNetwork() {
  const pages = new Set();
  return {
    pages,
    join: context => context.exposeBinding('__fakeNetPost', ({ page: from }, m) => {
      for (const p of pages) if (p !== from) p.evaluate(x => window.__fakeNetDeliver(x), m).catch(() => {});
    }),
  };
}

// Dedos na tela: toques de verdade (eventos de toque confiáveis do navegador), com arrastar, segurar e multitoque.
async function fingerOf(page) {
  const cdp = await page.context().newCDPSession(page);
  const down = new Map();                                   // dedos encostados agora (id -> posição)
  const send = type => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...down].map(([id, p]) => ({ id, x: p.x, y: p.y, radiusX: 4, radiusY: 4, force: 1 })) });
  return {
    tap: (x, y) => page.touchscreen.tap(x, y),
    tapOn: async locator => {                            // toca quando a tela assenta: animações de entrada (com fim) terminadas e o elemento parado
      await page.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running' || a.effect.getComputedTiming().iterations === Infinity));
      await locator.tap();
    },
    down: (x, y, id = 1) => { down.set(id, { x, y }); return send('touchStart'); },
    move: (x, y, id = 1) => { down.set(id, { x, y }); return send('touchMove'); },
    up: (id = 1) => { down.delete(id); return send('touchEnd'); },
  };
}

const soundLevel = page => page.evaluate(() => window.__speaker.level());
const soundPeak = page => page.evaluate(() => window.__speaker.peak());           // maior volume desde o último resetPeak
const AUDIBLE = 0.001;      // acima disso está saindo som de verdade
const SILENT = 0.0002;      // abaixo disso é silêncio

module.exports = { openPhone, fingerOf, createNetwork, soundLevel, soundPeak, AUDIBLE, SILENT };
