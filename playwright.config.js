// Testes de ponta a ponta no celular: o jogo roda num Chrome de verdade emulando um telefone com toque.
// Rode com: npm test   (precisa do Google Chrome instalado; nenhum navegador é baixado)
const { defineConfig } = require('@playwright/test');

const PORT = 5599;

module.exports = defineConfig({
  testDir: 'tests',
  timeout: 60_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  workers: 2,                       // cada partida roda dois celulares a 60 fps; com mais processos a máquina satura e a suíte fica mais lenta e instável
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: 'chrome',
    launchOptions: {
      // Política de autoplay de celular: som só depois de um gesto real do usuário (o Playwright libera por padrão).
      ignoreDefaultArgs: ['--autoplay-policy=no-user-gesture-required'],
      args: ['--autoplay-policy=user-gesture-required'],
    },
  },
  webServer: {
    command: 'node tools/serve.js',
    env: { PORT: String(PORT) },
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
  },
});
