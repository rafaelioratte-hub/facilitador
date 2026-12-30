// So le duas paginas do LeadMob, com o login que ja esta aberto neste Chrome.
// Os numeros ficam neste computador: nada do LeadMob vai para a internet.
const SITE = 'https://rafaelioratte-hub.github.io/facilitador/', LM = 'https://app.leadmob.com.br/modulos/';
const ALVO = { m: 'leads_dev/', b: 'distribuir_leads/auto' };
let rodando = false;
// Copia da tela dentro da extensao, usada quando o site nao abre
const LOCAL = chrome.runtime.getURL('tela/index.html');
const locais = () => chrome.runtime.getContexts({ contextTypes: ['TAB'], documentUrls: [LOCAL] });
const abas = async () => [...await chrome.tabs.query({ url: SITE + '*' }), ...await locais()];
async function pagina(path, marca) {
  const r = await fetch(LM + path, { credentials: 'include', cache: 'no-store' });
  const t = await r.text();
  if (!r.ok) throw new Error('erro');
  if (!t.includes(marca)) throw new Error('login');
  return t;
}
async function conferir() {
  if (rodando) return; rodando = true;
  try {
    // Facilitador fechado: nao consulta o LeadMob
    if (!(await abas()).length) return;
    const velho = (await chrome.storage.local.get('mon')).mon || {};
    const mon = { m: velho.m || 0, b: 0, st: 'ok', at: Date.now(), v: 1, lista: velho.lista || 0 };
    try {
      const b = await pagina(ALVO.b, 'Buscar Atendimento');
      for (const x of b.matchAll(/<div[^>]*class="[^"]*\balert\b[^"]*\bget\b[^"]*"[^>]*>\s*(\d+)/g)) mon.b += +x[1];
      // A lista de leads e mais pesada: uma vez por minuto
      if (velho.st !== 'ok' || Date.now() - mon.lista > 55000) {
        const l = await pagina(ALVO.m, 'tot-MC');
        mon.m = (l.match(/data-last-contact-type\s*=\s*["']C["']/g) || []).length; mon.lista = Date.now();
      }
    } catch (e) { mon.st = e.message === 'login' ? 'login' : 'erro'; }
    mon.at = Date.now();
    await chrome.storage.local.set({ mon });
    const n = mon.st === 'ok' ? mon.m + mon.b : 0;
    chrome.action.setBadgeText({ text: n ? String(Math.min(n, 999)) : '' }); chrome.action.setBadgeBackgroundColor({ color: '#c8291e' });
  } finally { rodando = false; }
}
const ligar = () => { chrome.alarms.create('ver', { periodInMinutes: 0.5 }); conferir(); };
chrome.runtime.onInstalled.addListener(ligar);
chrome.runtime.onStartup.addListener(ligar);
chrome.alarms.onAlarm.addListener(conferir);
async function focar(url, filtro) {
  const t = (await chrome.tabs.query({ url: filtro }))[0];
  if (!t) return chrome.tabs.create({ url, pinned: filtro.startsWith(SITE) });
  await chrome.tabs.update(t.id, filtro.startsWith(SITE) ? { active: true } : { active: true, url });
  await chrome.windows.update(t.windowId, { focused: true });
}
async function abrirTela() {
  if ((await chrome.tabs.query({ url: SITE + '*' }))[0]) return focar(SITE, SITE + '*');
  const no_ar = await fetch(SITE + 'config.js', { cache: 'no-store', signal: AbortSignal.timeout(4000) }).then(r => r.ok, () => false);
  if (no_ar) return focar(SITE, SITE + '*');
  const l = (await locais())[0];
  if (!l) return chrome.tabs.create({ url: LOCAL, pinned: true });
  await chrome.tabs.update(l.tabId, { active: true }); await chrome.windows.update(l.windowId, { focused: true });
}
chrome.action.onClicked.addListener(() => abrirTela().catch(console.error));
chrome.runtime.onMessage.addListener((m, quem, responde) => {
  if (quem.id !== chrome.runtime.id || !(quem.url?.startsWith(SITE) || quem.url?.split(/[?#]/)[0] === LOCAL)) return;
  if (m.op === 'ver') { chrome.storage.local.get('mon').then(x => { responde(x.mon || { m: 0, b: 0, st: 'oi', at: 0, v: 1 }); conferir(); }); return true; }
  if (m.op === 'abrir' && Object.hasOwn(ALVO, m.alvo)) { const u = LM + ALVO[m.alvo]; focar(u, u + '*'); }
});
