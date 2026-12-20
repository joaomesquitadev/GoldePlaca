// Prévia de links (WhatsApp, LinkedIn, Facebook, Discord, Telegram, X, Slack...).
// O index.html tem ~2,6 MB porque o jogo inteiro vai dentro dele; alguns robôs de prévia (o do WhatsApp roda no celular de quem envia)
// desistem de páginas grandes e mostram só o domínio. Para eles a raiz responde com share.html: as mesmas tags, em ~3 KB.
// Pessoas e buscadores (Google, Bing) continuam recebendo o jogo normal.
export const PREVIEW_BOTS = /WhatsApp|facebookexternalhit|Facebot|meta-externalagent|LinkedInBot|Twitterbot|Discordbot|TelegramBot|Slackbot|SkypeUriPreview|Pinterest|redditbot|Embedly|vkShare|Iframely|Mastodon|Bluesky/i;

export default async (request) => {
  const ua = request.headers.get('user-agent') || '';
  if (PREVIEW_BOTS.test(ua)) return new URL('/share.html', request.url);    // reescreve (mesmo endereço, conteúdo da página leve)
};

// onError "bypass": se a função falhar por qualquer motivo, a Netlify entrega o site normal.
export const config = { path: '/', onError: 'bypass' };
