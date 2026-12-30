'use strict';
(() => {
const $ = i => root.ownerDocument.getElementById(i);
const el = (t, p = {}, ...k) => { const { cls, ...r } = p, e = Object.assign(document.createElement(t), r); if (cls) e.className = cls; e.append(...k.filter(x => x != null && x !== false)); return e; };
const root = document.getElementById('app'), CFG = window.FAC || {}, EXT_MIN = 1;
const win = () => root.ownerDocument.defaultView || window;
const S = { user: null, eu: null, cars: [], aviso: null, pessoas: [], view: 'lista', id: null, q: '', mon: null, seen: null, pip: null, mini: false, novo: false };
let sb, timer, carregado = '';
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const br = s => String(s).split('-').reverse().join('/');
const abs = p => new URL(p, location.href).href;
const https = u => /^https:\/\//i.test(u || '');
function toast(t) { clearTimeout(timer); $('toast')?.remove(); root.append(el('div', { id: 'toast', role: 'status', textContent: t })); timer = setTimeout(() => $('toast')?.remove(), 4000); }
const ok = r => { if (r.error) throw r.error; return r.data; };
const falha = e => { console.error(e); toast('Não deu certo. Confira a internet e tente de novo.'); };

// Arquivos guardados no banco abrem por um link que vence; os do site abrem direto
const links = new Map();
async function link(p) {
  if (!p.startsWith('arq:')) return https(p) ? p : abs(p);
  const c = links.get(p); if (c && c.ate > Date.now()) return c.url;
  const url = ok(await sb.storage.from('arquivos').createSignedUrl(p.slice(4), 3600)).signedUrl;
  links.set(p, { url, ate: Date.now() + 3e6 }); return url;
}
const foto = (p, alt) => { const i = el('img', { alt }); link(p).then(u => i.src = u).catch(console.error); return i; };
async function enviar(blob, nome) {
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' }[blob.type];
  if (!ext) throw new Error('tipo'); const p = `${nome}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.${ext}`;
  ok(await sb.storage.from('arquivos').upload(p, blob, { contentType: blob.type })); return 'arq:' + p;
}
const tirar = p => p?.startsWith('arq:') ? sb.storage.from('arquivos').remove([p.slice(4)]).catch(console.error) : null;
async function menor(f) { try { const b = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = el('canvas', { width: Math.round(b.width * k), height: Math.round(b.height * k) }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); return await new Promise(r => c.toBlob(o => r(o || f), 'image/jpeg', .88)); } catch { return f; } }
const escolher = (accept, multiple, fn) => { const i = el('input', { type: 'file', accept, multiple }); i.onchange = () => { if (i.files.length) fn([...i.files]); }; i.click(); };
async function copiar(t, m) { try { await win().navigator.clipboard.writeText(t); toast(m || 'Copiado. Agora é só colar na conversa.'); } catch { toast('Não deixou copiar. Selecione o texto e copie.'); } }
async function copiarFoto(p) {
  const png = async () => { const b = await createImageBitmap(await (await fetch(await link(p))).blob()), c = el('canvas', { width: b.width, height: b.height }); c.getContext('2d').drawImage(b, 0, 0); return new Promise((r, n) => c.toBlob(o => o ? r(o) : n(new Error('png')), 'image/png')); };
  try { const w = win(); await w.navigator.clipboard.write([new w.ClipboardItem({ 'image/png': png() })]); toast('Foto copiada. Cole na conversa.'); } catch (e) { console.error(e); toast('Não deu para copiar. Arraste a foto.'); }
}

// ---------- Login ----------
function login(criar) {
  const f = k => $('l-' + k).value.trim(), msg = el('p', { cls: 'old', hidden: true });
  const campo = (k, l, p) => el('label', {}, l, el('input', { id: 'l-' + k, required: true, ...p }));
  const b = el('button', { cls: 'go wide', textContent: criar ? 'Criar conta' : 'Entrar' });
  const form = el('form', { cls: 'login' }, el('h2', { textContent: criar ? 'Criar conta' : 'Facilitador Ioratte' }),
    criar && campo('nome', 'Seu nome', { maxLength: 80, autocomplete: 'name' }), campo('email', 'E-mail', { type: 'email', autocomplete: 'email' }),
    campo('senha', criar ? 'Senha (8 letras ou mais)' : 'Senha', { type: 'password', minLength: criar ? 8 : 1, autocomplete: criar ? 'new-password' : 'current-password' }), b, msg,
    el('button', { type: 'button', textContent: criar ? 'Já tenho conta' : 'Criar conta', onclick: () => login(!criar) }),
    criar && el('p', { cls: 'note', textContent: 'Use uma senha só para o Facilitador, diferente da do LeadMob.' }));
  form.onsubmit = async e => {
    e.preventDefault(); b.disabled = true; msg.hidden = true;
    try {
      const email = f('email'), password = $('l-senha').value;
      const r = criar ? await sb.auth.signUp({ email, password, options: { data: { nome: f('nome') } } }) : await sb.auth.signInWithPassword({ email, password });
      const d = ok(r); if (!d.session) { msg.textContent = 'Conta criada. Confirme pelo e-mail que você recebeu e depois entre.'; msg.hidden = false; } else await entrou(d.session.user);
    } catch (x) {
      console.error(x); const c = x.code || '';
      msg.textContent = c === 'invalid_credentials' ? 'E-mail ou senha errados.' : c === 'user_already_exists' ? 'Esse e-mail já tem conta. Clique em Já tenho conta.' : c === 'email_not_confirmed' ? 'Confirme sua conta pelo e-mail que você recebeu.' : c === 'weak_password' ? 'Senha fraca. Use letras e números, com 8 ou mais.' : /rate/.test(c) ? 'Muitas tentativas. Espere um pouco.' : 'Não consegui entrar. Tente de novo.'; msg.hidden = false;
    }
    b.disabled = false;
  };
  root.replaceChildren(form);
}
async function entrou(u) { S.user = u; await carregar(true); }
async function sair() { S.user = S.eu = null; S.cars = []; S.pessoas = []; S.aviso = null; S.view = 'lista'; carregado = ''; links.clear(); await sb.auth.signOut().catch(console.error); login(); }

async function carregar(forcar) {
  if (!S.user) return;
  const id = S.user.id, eu = ok(await sb.from('pessoas').select('*').eq('id', id).maybeSingle());
  if (S.user?.id !== id) return;
  if (!eu) return sair();
  let cars = [], aviso = null, pessoas = [];
  if (eu.situacao === 'ativo') {
    [cars, aviso, pessoas] = await Promise.all([sb.from('carros').select('*').order('ordem').then(ok), sb.from('avisos').select('*').eq('id', 'acao').maybeSingle().then(ok), eu.admin ? sb.from('pessoas').select('*').order('criado').then(ok) : []]);
    if (S.user?.id !== id) return;
  }
  const novo = JSON.stringify([eu, cars, aviso, pessoas]); if (!forcar && novo === carregado) return; carregado = novo;
  Object.assign(S, { eu, cars, aviso: aviso?.valor || null, pessoas });
  if (forcar || S.view !== 'editar') tela();
}

// ---------- Telas ----------
const ir = (v, id = null) => { S.view = v; S.id = id; tela(); $('corpo').scrollTop = 0; };
function tela() {
  if (!S.eu) return login();
  const velho = $('corpo')?.scrollTop || 0, foco = root.ownerDocument.activeElement?.id;
  root.classList.toggle('mini', !!S.pip && S.mini);
  const corpo = el('main', { id: 'corpo' });
  const pend = S.pessoas.filter(p => p.situacao === 'pendente').length;
  const head = el('header', {}, el('h1', { textContent: 'Facilitador' }),
    S.eu.admin && el('button', { textContent: pend ? `Pessoas (${pend})` : 'Pessoas', onclick: () => ir('pessoas') }),
    S.eu.admin && el('button', { textContent: 'Convidar amigo', onclick: () => ir('convidar') }),
    S.pip ? el('button', { textContent: 'Diminuir', onclick: () => tamanho(true) }) : 'documentPictureInPicture' in window && el('button', { cls: 'flut', textContent: 'Flutuar', title: 'Deixar por cima dos outros programas', onclick: flutuar }, el('i', { cls: 'dica', textContent: 'Clique aqui para deixar por cima de tudo' })),
    el('button', { textContent: 'Sair', onclick: sair }));
  if (S.eu.situacao !== 'ativo') corpo.append(el('h2', { textContent: S.eu.situacao === 'pendente' ? 'Conta criada' : 'Acesso bloqueado' }), el('p', { textContent: S.eu.situacao === 'pendente' ? 'Falta o administrador liberar seu acesso. Esta tela abre sozinha quando ele liberar.' : 'Fale com o administrador para voltar a usar.' }));
  else { corpo.append(monitor()); (S.view === 'pessoas' && S.eu.admin ? pessoas : S.view === 'convidar' && S.eu.admin ? convidar : S.view === 'editar' && S.eu.admin ? editar : S.view === 'carro' ? carro : lista)(corpo); }
  root.replaceChildren(head, corpo); corpo.scrollTop = velho; if (foco === 'q') { const q = $('q'); q?.focus(); q?.setSelectionRange(q.value.length, q.value.length); }
}
function monitor() {
  const m = S.mon, vivo = m && m.st === 'ok' && Date.now() - m.at < 100000;
  const chip = (k, l, n) => el('button', { cls: k + (vivo && n ? ' on' : ''), title: 'Abrir no LeadMob', onclick: () => window.postMessage({ fac: 'abrir', alvo: k }, location.origin) }, l, el('b', { textContent: vivo ? (n > 99 ? '99+' : String(n)) : '-' }));
  const d = el('div', { id: 'mon', cls: 'mon' }, el('button', { cls: 'abre', title: 'Abrir o Facilitador', ariaLabel: 'Abrir o Facilitador', onclick: () => tamanho(false) }, el('img', { src: abs('icone.png'), alt: '' })));
  if (!m) d.append(el('a', { cls: 'note', href: abs('instalar.html'), target: '_blank', rel: 'noopener', textContent: 'Monitor: instale a extensão no Chrome' }));
  else d.append(chip('m', 'Clientes', m.m), chip('b', 'Bolsão', m.b), el('small', { textContent: m.v < EXT_MIN ? 'Atualize a extensão' : vivo ? new Date(m.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : m.st === 'login' ? 'Entre no LeadMob' : 'Sem sinal' }));
  if (vivo) { if (S.seen && (m.m > S.seen[0] || m.b > S.seen[1])) d.classList.add('novo'); S.seen = [m.m, m.b]; }
  return d;
}
function lista(c) {
  const ul = el('ul', { cls: 'cars' }), pinta = () => { const q = norm(S.q); ul.replaceChildren(...S.cars.filter(x => norm(x.nome).includes(q)).map(x => el('li', {}, el('button', { onclick: () => ir('carro', x.id) }, x.fotos[0] ? foto(x.fotos[0], '') : el('i'), el('b', { textContent: x.nome }), el('span', { textContent: 'descritivo' }))))); };
  const q = el('input', { id: 'q', type: 'search', placeholder: 'Buscar carro', ariaLabel: 'Buscar carro', value: S.q }); q.oninput = () => { S.q = q.value; pinta(); }; pinta();
  c.append(q, ul, el('h3', { textContent: 'Ação comercial do mês' }), S.aviso ? el('div', { cls: 'lin' }, abrir(S.aviso.arquivo, 'Abrir PDF'), el('span', { cls: 'note', textContent: `${S.aviso.nome} (${new Date(S.aviso.em).toLocaleDateString('pt-BR')})` })) : el('p', { cls: 'note', textContent: 'Nenhum PDF guardado.' }));
  if (S.eu.admin) c.append(el('button', { cls: 'wide', textContent: 'Novo carro', onclick: () => { S.novo = true; ir('editar'); } }), el('button', { cls: 'wide', textContent: S.aviso ? 'Trocar PDF' : 'Enviar PDF do mês', onclick: () => escolher('application/pdf', false, async ([f]) => { toast('Enviando o PDF'); try { const v = S.aviso?.arquivo, arquivo = await enviar(f, 'acao'); ok(await sb.from('avisos').upsert({ id: 'acao', valor: { arquivo, nome: f.name.slice(0, 120), em: Date.now() } })); tirar(v); await carregar(true); toast('PDF guardado para todos.'); } catch (e) { falha(e); } }) }));
}
const abrir = (p, t) => { const a = el('a', { cls: 'bt', target: '_blank', rel: 'noopener noreferrer', textContent: t }); link(p).then(u => a.href = u).catch(console.error); return a; };
function carro(c) {
  const x = S.cars.find(k => k.id === S.id); if (!x) { S.view = 'lista'; return lista(c); }
  c.append(el('div', { cls: 'bar' }, el('button', { textContent: 'Voltar', onclick: () => ir('lista') }), S.eu.admin && el('button', { textContent: 'Editar', onclick: () => { S.novo = false; ir('editar', x.id); } })), el('h2', { textContent: x.nome }), el('div', { cls: 'txt', textContent: x.texto || 'Sem descritivo.' }));
  if (x.texto) c.append(el('button', { cls: 'go wide', textContent: 'Copiar descritivo', onclick: () => copiar(x.texto) }));
  c.append(el('h3', { textContent: 'Fotos' }), x.fotos.length ? el('div', { cls: 'shots' }, ...x.fotos.map((p, i) => el('figure', {}, foto(p, `Foto ${i + 1} do ${x.nome}`), el('div', {}, el('button', { textContent: 'Copiar', onclick: () => copiarFoto(p) }), S.eu.admin && el('button', { textContent: 'Tirar', onclick: () => mudaFotos(x, x.fotos.filter(y => y !== p), p) }))))) : el('p', { cls: 'note', textContent: 'Sem fotos.' }));
  if (S.eu.admin) c.append(el('button', { cls: 'wide', textContent: 'Adicionar fotos', onclick: () => escolher('image/*', true, async fs => { toast('Enviando as fotos'); try { const n = []; for (const f of fs) n.push(await enviar(await menor(f), x.id)); await mudaFotos(x, [...x.fotos, ...n]); } catch (e) { falha(e); } }) }));
  c.append(el('h3', { textContent: 'Ficha técnica' }), x.ficha ? abrir(x.ficha, 'Abrir PDF') : el('p', { cls: 'note', textContent: 'Sem ficha técnica.' }));
  if (S.eu.admin) c.append(el('button', { cls: 'wide', textContent: x.ficha ? 'Trocar ficha' : 'Adicionar ficha (PDF)', onclick: () => escolher('application/pdf', false, async ([f]) => { toast('Enviando a ficha'); try { const ficha = await enviar(f, x.id + '-ficha'); ok(await sb.from('carros').update({ ficha }).eq('id', x.id)); tirar(x.ficha); await carregar(true); toast('Ficha guardada.'); } catch (e) { falha(e); } }) }));
  const v = x.validade && x.validade < hoje();
  c.append(el('h3', { textContent: 'Só para o vendedor (não copia)' }), el('div', { cls: 'priv' }, x.oferta || 'Sem oferta anotada.', x.validade && el('br'), x.validade && el('span', { cls: v ? 'old' : 'note', textContent: v ? `Venceu em ${br(x.validade)}. Confirme antes de usar.` : `Vale até ${br(x.validade)}` })));
}
async function mudaFotos(x, fotos, fora) { try { ok(await sb.from('carros').update({ fotos }).eq('id', x.id)); tirar(fora); await carregar(true); toast('Fotos atualizadas.'); } catch (e) { falha(e); } }
function editar(c) {
  const x = S.novo ? null : S.cars.find(k => k.id === S.id), volta = () => ir(x ? 'carro' : 'lista', x?.id);
  const campo = (k, l, t, p = {}) => { const i = el(t, { id: 'f-' + k, ...p }); i.value = x?.[k] || ''; return el('label', {}, l, i); };
  let certeza = false; const f = el('form', {}, el('h2', { textContent: x ? 'Editar carro' : 'Novo carro' }), campo('nome', 'Nome', 'input', { required: true, maxLength: 60 }), campo('texto', 'Descritivo para o cliente', 'textarea', { rows: 8 }), campo('oferta', 'Oferta (só o vendedor vê)', 'textarea', { rows: 5 }), campo('validade', 'Oferta vale até', 'input', { type: 'date' }), el('button', { cls: 'go', textContent: 'Salvar para todos' }), el('button', { type: 'button', textContent: 'Cancelar', onclick: volta }),
    x && el('button', { type: 'button', textContent: 'Apagar carro', onclick: async e => { if (!certeza) { certeza = true; e.target.textContent = 'Clique de novo para apagar de todos'; return; } try { ok(await sb.from('carros').delete().eq('id', x.id)); x.fotos.forEach(tirar); tirar(x.ficha); S.view = 'lista'; await carregar(true); toast('Carro apagado.'); } catch (y) { falha(y); } } }));
  f.onsubmit = async e => { e.preventDefault(); const g = k => $('f-' + k).value, d = { nome: g('nome').trim(), texto: g('texto').trim(), oferta: g('oferta').trim(), validade: g('validade') || null }; if (!d.nome) return;
    try { const id = x?.id || 'c' + Date.now().toString(36); ok(x ? await sb.from('carros').update(d).eq('id', id) : await sb.from('carros').insert({ id, ordem: Date.now(), ...d })); S.view = 'carro'; S.id = id; S.novo = false; await carregar(true); toast('Salvo. Já vale para todos.'); } catch (y) { falha(y); } };
  c.append(f);
}
function pessoas(c) {
  const nome = { pendente: 'Esperando você liberar', ativo: 'Liberado', bloqueado: 'Bloqueado' };
  const muda = async (p, situacao) => { try { const r = ok(await sb.from('pessoas').update({ situacao }).eq('id', p.id).select()); if (!r.length) throw new Error('nada mudou'); await carregar(true); toast(situacao === 'ativo' ? 'Acesso liberado.' : 'Acesso bloqueado.'); } catch (e) { falha(e); } };
  c.append(el('div', { cls: 'bar' }, el('button', { textContent: 'Voltar', onclick: () => ir('lista') })), el('h2', { textContent: 'Quem pode usar' }), ...S.pessoas.map(p => el('div', { cls: 'pes' }, el('div', {}, el('b', { textContent: p.nome || p.email }), el('br'), el('span', { cls: 'note', textContent: `${p.email} · ${p.admin ? 'Administrador' : nome[p.situacao]}` })), p.id !== S.eu.id && (p.situacao === 'ativo' ? el('button', { textContent: 'Bloquear', onclick: () => muda(p, 'bloqueado') }) : el('button', { cls: 'go', textContent: 'Liberar', onclick: () => muda(p, 'ativo') })))));
}

// Pelo site o convite leva ao guia; pela copia da extensao, a pagina do projeto, que tem os mesmos passos
const GUIA = /^https:/.test(location.protocol) ? abs('instalar.html') : 'https://github.com/rafaelioratte-hub/facilitador#instalar';
function convidar(c) {
  const t = el('textarea', { id: 'convite', rows: 9, ariaLabel: 'Mensagem do convite', value: `Fala! Fiz um facilitador para nós vendedores: carros com foto e descritivo prontos para copiar, ficha técnica, ofertas do mês e um monitor do LeadMob que fica na tela.\n\nÉ de graça e usa no Chrome do computador. Para instalar:\n${GUIA}\n\nCrie sua conta e me avisa que eu libero seu acesso.` });
  c.append(el('div', { cls: 'bar' }, el('button', { textContent: 'Voltar', onclick: () => ir('lista') })), el('h2', { textContent: 'Convidar amigo' }), t,
    el('button', { cls: 'go wide', textContent: 'Copiar convite', onclick: () => copiar(t.value, 'Convite copiado. Cole na conversa com seu amigo.') }),
    el('button', { cls: 'wide', textContent: 'Mandar pelo WhatsApp', onclick: () => window.open('https://wa.me/?text=' + encodeURIComponent(t.value), '_blank', 'noopener') }),
    el('p', { cls: 'note', textContent: 'Quando ele criar a conta, vai aparecer em Pessoas para você liberar.' }));
}

// ---------- Janelinha por cima de tudo ----------
async function flutuar() {
  try {
    const w = await window.documentPictureInPicture.requestWindow({ width: 360, height: 600 });
    w.document.documentElement.lang = 'pt-BR'; w.document.title = 'Facilitador';
    w.document.head.append(el('link', { rel: 'stylesheet', href: abs('tela.css') })); w.document.body.append(root); S.pip = w; S.mini = false; document.getElementById('fora').hidden = false; tela();
    w.addEventListener('pagehide', () => { S.pip = null; S.mini = false; document.body.prepend(root); document.getElementById('fora').hidden = true; if (S.eu) { S.view = 'lista'; tela(); } });
  } catch (e) { console.error(e); toast('O Chrome não abriu a janelinha. Clique em Flutuar de novo.'); }
}
function tamanho(mini) { S.mini = mini; if (mini) { S.view = 'lista'; S.q = ''; } tela(); try { S.pip?.resizeTo(mini ? 200 : 360, mini ? 84 : 620); } catch (e) { console.error(e); } }

// ---------- Numeros do LeadMob, vindos da extensao ----------
window.addEventListener('message', e => {
  if (e.source !== window || e.origin !== location.origin || e.data?.fac !== 'monitor') return; const d = e.data;
  S.mon = { m: +d.m || 0, b: +d.b || 0, st: String(d.st || ''), at: +d.at || 0, v: +d.v || 0 };
  if (S.eu?.situacao === 'ativo') $('mon')?.replaceWith(monitor());
});
setInterval(() => { if (S.eu?.situacao === 'ativo') $('mon')?.replaceWith(monitor()); }, 20000);

(async () => {
  if (!CFG.url) { root.append(el('p', { cls: 'login', textContent: 'O Facilitador ainda está sendo preparado.' })); return; }
  sb = window.supabase.createClient(CFG.url, CFG.key);
  const s = (await sb.auth.getSession()).data.session;
  if (s) await entrou(s.user).catch(e => { console.error(e); login(); toast('Sem conexão. Tente de novo.'); }); else login();
  sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT' && S.user) { S.user = S.eu = null; S.cars = []; S.pessoas = []; setTimeout(login); } });
  setInterval(() => carregar(false).catch(console.error), 30000);
  window.postMessage({ fac: 'oi' }, location.origin);
})();
})();
