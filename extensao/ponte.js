// Passa so numeros da extensao para a tela do Facilitador
const manda = d => { if (d) window.postMessage({ fac: 'monitor', m: d.m, b: d.b, st: d.st, at: d.at, v: d.v }, location.origin); };
const ver = () => chrome.runtime.sendMessage({ op: 'ver' }).then(manda).catch(() => {});
chrome.storage.onChanged.addListener((c, area) => { if (area === 'local' && c.mon) manda(c.mon.newValue); });
window.addEventListener('message', e => {
  if (e.source !== window || e.origin !== location.origin) return;
  if (e.data?.fac === 'oi') ver();
  if (e.data?.fac === 'abrir' && (e.data.alvo === 'm' || e.data.alvo === 'b')) chrome.runtime.sendMessage({ op: 'abrir', alvo: e.data.alvo }).catch(() => {});
});
