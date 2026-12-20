// Roda dentro da página antes do jogo (page.addInitScript). Troca só o que fica FORA do jogo:
//  - o alto-falante: um analisador entre o AudioContext e a saída, para o teste saber se está saindo som;
//  - a visibilidade da aba: o sinal que o sistema manda ao trocar de aba ou bloquear a tela;
//  - a rede: um PeerJS falso que liga os celulares do teste por um canal local, sem servidor nem internet.
// Nada aqui conhece funções internas do jogo.
module.exports = function boundaries() {
  // ---------- política de autoplay do celular ----------
  // O Chrome de teste já abre a página como se o usuário tivesse interagido, então a regra é aplicada aqui, como no
  // iOS Safari e no Chrome Android: o áudio nasce parado e só liga com resume() chamado DENTRO de um gesto que libera
  // áudio (touchend, pointerup de toque, click, tecla). pointerdown e touchstart de toque não liberam (podem virar rolagem).
  let gesture = false;
  const opens = e => {
    if (!e.isTrusted) return;
    if (e.type === 'pointerup' && e.pointerType === 'mouse') return;
    gesture = true; setTimeout(() => { gesture = false; }, 0);      // vale só durante o despacho do evento
  };
  ['touchend', 'pointerup', 'click', 'keydown', 'mousedown'].forEach(t => window.addEventListener(t, opens, true));

  // ---------- alto-falante ----------
  const Real = window.AudioContext || window.webkitAudioContext;
  const contexts = [];
  if (Real) {
    class Tapped extends Real {
      constructor(opts) {
        super(opts);
        const out = super.destination;
        this.__meter = super.createAnalyser(); this.__meter.fftSize = 2048;
        this.__tap = super.createGain();
        this.__tap.connect(this.__meter); this.__meter.connect(out);
        if (!gesture) super.suspend();                              // criado fora de gesto: nasce parado
        contexts.push(this);
      }
      get destination() { return this.__tap; }
      // iOS e Chrome Android 136+: interrupção do sistema deixa o contexto em 'interrupted' (não 'suspended')
      get state() { return this.__interrupted && super.state === 'suspended' ? 'interrupted' : super.state; }
      resume() {
        if (!gesture) return new Promise(() => {});                    // fora de gesto o iOS nunca resolve
        this.__interrupted = false; return super.resume();
      }
    }
    window.AudioContext = Tapped;
    if (window.webkitAudioContext) window.webkitAudioContext = Tapped;
  }
  let peak = 0;                                                    // sons curtos (chute) somem entre duas leituras
  setInterval(() => { peak = Math.max(peak, window.__speaker.level()); }, 8);
  window.__speaker = {
    // volume que está saindo agora (RMS); contexto parado não toca nada
    level() {
      let max = 0;
      for (const c of contexts) {
        if (c.state !== 'running') continue;
        const a = new Float32Array(c.__meter.fftSize); c.__meter.getFloatTimeDomainData(a);
        let s = 0; for (const v of a) s += v * v; max = Math.max(max, Math.sqrt(s / a.length));
      }
      return max;
    },
    peak: () => peak,
    resetPeak() { peak = 0; },
    states: () => contexts.map(c => c.state),
    // o sistema tira o áudio da página (ligação, outro app tocando, iOS "interrupted")
    interrupt: () => Promise.all(contexts.map(c => { c.__interrupted = true; return Real.prototype.suspend.call(c); })),
  };

  // ---------- visibilidade da aba ----------
  let hidden = false;
  Object.defineProperty(Document.prototype, 'visibilityState', { get: () => (hidden ? 'hidden' : 'visible'), configurable: true });
  Object.defineProperty(Document.prototype, 'hidden', { get: () => hidden, configurable: true });
  window.__visibility = {
    set(h) {
      hidden = !!h;
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new PageTransitionEvent(h ? 'pagehide' : 'pageshow', { persisted: true }));
    },
  };

  // ---------- rede (PeerJS falso) ----------
  // Cada celular é uma janela separada; o teste repassa as mensagens entre elas (window.__fakeNetPost, ver phone.js).
  const bus = { postMessage: m => window.__fakeNetPost && window.__fakeNetPost(m), onmessage: null };
  window.__fakeNetDeliver = m => bus.onmessage && bus.onmessage({ data: m });
  const local = new Map();
  let seq = 0; const uid = () => Math.random().toString(36).slice(2) + '-' + (seq++);
  class Emitter {
    constructor() { this._h = {}; }
    on(e, f) { (this._h[e] = this._h[e] || []).push(f); return this; }
    off(e, f) { this._h[e] = (this._h[e] || []).filter(x => x !== f); return this; }
    emit(e, ...a) { (this._h[e] || []).slice().forEach(f => f(...a)); }
  }
  class FakeConnection extends Emitter {
    constructor(owner, remote, cid) { super(); this._owner = owner; this.peer = remote; this.cid = cid; this.open = false; this._closed = false; }
    send(d) { if (this.open) bus.postMessage({ k: 'data', to: this.peer, cid: this.cid, d }); }
    close() {
      if (this._closed) return;
      this._closed = true; this.open = false;
      bus.postMessage({ k: 'close', to: this.peer, cid: this.cid });
      setTimeout(() => this.emit('close'));
    }
  }
  class FakePeer extends Emitter {
    constructor(id) {
      super();
      this.id = typeof id === 'string' ? id : 'visitante-' + uid();
      this.conns = new Map(); this.destroyed = false;
      local.set(this.id, this);
      setTimeout(() => { if (!this.destroyed) this.emit('open', this.id); }, 10);
    }
    connect(remote) {
      const c = new FakeConnection(this, remote, uid());
      this.conns.set(c.cid, c);
      bus.postMessage({ k: 'connect', to: remote, from: this.id, cid: c.cid });
      c._timer = setTimeout(() => {
        if (!c.open) this.emit('error', Object.assign(new Error('Sala inexistente'), { type: 'peer-unavailable' }));
      }, 10_000);                                                   // folgado: com a máquina cheia, o repasse entre janelas atrasa e não pode virar 'sala inexistente'
      return c;
    }
    destroy() { this.destroyed = true; this.conns.forEach(c => c.close()); local.delete(this.id); }
  }
  bus.onmessage = ({ data: m }) => {
    const p = local.get(m.to); if (!p || p.destroyed) return;
    if (m.k === 'connect') {
      const c = new FakeConnection(p, m.from, m.cid); c.open = true; p.conns.set(m.cid, c);
      p.emit('connection', c);
      bus.postMessage({ k: 'accept', to: m.from, cid: m.cid });
      setTimeout(() => c.emit('open'));
      return;
    }
    const c = p.conns.get(m.cid); if (!c) return;
    if (m.k === 'accept') { clearTimeout(c._timer); c.open = true; c.emit('open'); }
    else if (m.k === 'data') c.emit('data', m.d);
    else if (m.k === 'close' && !c._closed) { c._closed = true; c.open = false; c.emit('close'); }
  };
  const lib = { Peer: FakePeer };
  Object.defineProperty(window, 'Peer', { get: () => FakePeer, set() {}, configurable: true });
  Object.defineProperty(window, 'peerjs', { get: () => lib, set() {}, configurable: true });
};
