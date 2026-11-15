# Gol de Placa

Jogo de futebol de navegador, visto de cima e inspirado na mecânica do HaxBall, com 13 clubes brasileiros. Escolha seu clube, jogue contra bots ou crie uma sala online e chame os amigos pelo código, em partidas de 1x1 a 5x5, no computador ou no celular.

> Projeto independente, sem vínculo com o HaxBall. A física e todo o código foram escritos do zero.

## Recursos

- 13 clubes, cada um com seu estádio desenhado em canvas
- Partida rápida contra bots, com formato (1x1, 2x2, 3x3 ou 5x5), duração e dificuldade configuráveis
- Salas online: apelido, nome da sala, senha opcional, até 10 pessoas e código de 5 caracteres para entrar (quem passa do formato da partida assiste)
- Multiplayer ponto a ponto via WebRTC (PeerJS): o anfitrião roda a simulação e cada convidado controla um jogador
- Anfitrião e administradores configuram a sala: clube, estádio, formato, bots, duração, dificuldade e troca de lados
- Regras de saída de bola, gol de ouro no empate, pausa, revanche, assistências, gols contra e Golaço
- Placar de transmissão com relógio simulado de 90 minutos
- Chat na sala e durante a partida
- Funciona em celular: analógico flutuante na metade esquerda da tela, chute em qualquer ponto da direita, imagem nítida na densidade real da tela e desenho leve para aparelhos fracos
- Campo maior em 3x3 e 5x5; 1x1 e 2x2 usam o campo original
- Interface em português do Brasil

## Controles

| Ação | Teclado |
|---|---|
| Mover | WASD ou setas |
| Chutar | X, Espaço ou Shift |
| Pausar | P (só contra bots; online a partida segue) |
| Menu da partida | M ou Esc |
| Dicas na tela | C |
| Chat (online) | Enter |

No celular, vire o aparelho na horizontal: toque e arraste na metade esquerda para mover (o analógico aparece sob o dedo) e toque na parte de baixo da direita para chutar.

## Tecnologias

HTML, CSS e JavaScript puros em um único arquivo (`index.html`), sem framework. A biblioteca PeerJS, o áudio e os escudos já vão embutidos no arquivo.

## Estrutura

```
index.html      jogo completo (código, PeerJS, áudio e escudos embutidos)
assets/         ícones, manifest, robots, headers e imagem de compartilhamento
audio/          sons de gol e música do menu (fontes)
tools/          scripts auxiliares (embed-audio, prepare-deploy, og-source)
netlify.toml    configuração do site
.github/        workflows do GitHub
CREDITS.md      créditos e licenças dos escudos e áudios
```

## Créditos

Veja [CREDITS.md](CREDITS.md). As marcas dos clubes pertencem aos respectivos clubes.
