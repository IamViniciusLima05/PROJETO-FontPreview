/* FontPreview — carrega as fontes do Google Fonts só quando aparecem na tela */

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const banco = {
  ler(k, padrao) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? padrao; } catch { return padrao; } },
  salvar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem storage */ } }
};
const escapar = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const faixa = (a, b) => Array.from({ length: (b - a) / 100 + 1 }, (_, i) => a + i * 100);

const CATS = { 'sans-serif': 'Sem serifa', serif: 'Serifada', display: 'Display', handwriting: 'Manuscrita', monospace: 'Monoespaçada' };
const F = (nome, cat, pesos) => ({ nome, cat, pesos });
const FONTES = [
  F('Inter', 'sans-serif', faixa(100, 900)), F('Roboto', 'sans-serif', [100, 300, 400, 500, 700, 900]), F('Open Sans', 'sans-serif', faixa(300, 800)),
  F('Montserrat', 'sans-serif', faixa(100, 900)), F('Poppins', 'sans-serif', faixa(100, 900)), F('Lato', 'sans-serif', [100, 300, 400, 700, 900]),
  F('Nunito', 'sans-serif', faixa(200, 900)), F('Raleway', 'sans-serif', faixa(100, 900)), F('Work Sans', 'sans-serif', faixa(100, 900)),
  F('DM Sans', 'sans-serif', faixa(100, 900)), F('Manrope', 'sans-serif', faixa(200, 800)), F('Outfit', 'sans-serif', faixa(100, 900)),
  F('Space Grotesk', 'sans-serif', faixa(300, 700)), F('Sora', 'sans-serif', faixa(100, 800)), F('Plus Jakarta Sans', 'sans-serif', faixa(200, 800)),
  F('Rubik', 'sans-serif', faixa(300, 900)), F('Fira Sans', 'sans-serif', faixa(100, 900)), F('Source Sans 3', 'sans-serif', faixa(200, 900)), F('Archivo', 'sans-serif', faixa(100, 900)), F('Figtree', 'sans-serif', faixa(300, 900)),
  F('Playfair Display', 'serif', faixa(400, 900)), F('Merriweather', 'serif', [300, 400, 700, 900]), F('Lora', 'serif', faixa(400, 700)),
  F('Libre Baskerville', 'serif', [400, 700]), F('Bitter', 'serif', faixa(100, 900)), F('Crimson Text', 'serif', [400, 600, 700]), F('Gelasio', 'serif', faixa(400, 700)), F('Cardo', 'serif', [400, 700]), F('DM Serif Display', 'serif', [400]), F('Cormorant Garamond', 'serif', faixa(300, 700)),
  F('EB Garamond', 'serif', faixa(400, 800)), F('Crimson Pro', 'serif', faixa(200, 900)), F('Fraunces', 'serif', faixa(100, 900)), F('Source Serif 4', 'serif', faixa(200, 900)),
  F('Bebas Neue', 'display', [400]), F('Archivo Black', 'display', [400]), F('Anton', 'display', [400]), F('Abril Fatface', 'display', [400]), F('Righteous', 'display', [400]),
  F('Bricolage Grotesque', 'display', faixa(200, 800)), F('Lobster', 'display', [400]), F('Bungee', 'display', [400]), F('Alfa Slab One', 'display', [400]),
  F('Pacifico', 'handwriting', [400]), F('Dancing Script', 'handwriting', faixa(400, 700)), F('Caveat', 'handwriting', faixa(400, 700)),
  F('Satisfy', 'handwriting', [400]), F('Great Vibes', 'handwriting', [400]), F('Shadows Into Light', 'handwriting', [400]), F('Kalam', 'handwriting', [300, 400, 700]),
  F('JetBrains Mono', 'monospace', faixa(100, 800)), F('Fira Code', 'monospace', faixa(300, 700)), F('Space Mono', 'monospace', [400, 700]), F('Anonymous Pro', 'monospace', [400, 700]),
  F('IBM Plex Mono', 'monospace', faixa(100, 700)), F('Source Code Pro', 'monospace', faixa(200, 900)), F('DM Mono', 'monospace', [300, 400, 500])
];
const fallback = (cat) => (cat === 'handwriting' ? 'cursive' : cat === 'display' ? 'sans-serif' : cat);
const urlFonte = (fs) => 'https://fonts.googleapis.com/css2?' + fs.map((f) => `family=${f.nome.replace(/ /g, '+')}${f.pesos.length > 1 ? ':wght@' + f.pesos.join(';') : ''}`).join('&') + '&display=swap';
const pesoMaisPerto = (f, p) => f.pesos.reduce((a, b) => (Math.abs(b - p) < Math.abs(a - p) ? b : a));

let est = { texto: '', tam: 40, peso: 400, italico: false, tema: 'claro', cat: 'todas', ...banco.ler('fp_prefs', {}) };
let favs = banco.ler('fp_favs', []), busca = '', parA = null, escolhendo = false;
const carregadas = new Set();
const PADRAO = 'O sol nasce para todos';
const salvarPrefs = () => { const { texto, tam, peso, italico, tema, cat } = est; banco.salvar('fp_prefs', { texto, tam, peso, italico, tema, cat }); };

/* ---------- Carregamento sob demanda ---------- */
function carregar(f) {
  if (carregadas.has(f.nome)) return Promise.resolve();
  carregadas.add(f.nome);
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = urlFonte([f]); document.head.append(l);
  return new Promise((ok) => { l.onload = () => document.fonts.load(`400 20px "${f.nome}"`).then(ok, ok); l.onerror = ok; setTimeout(ok, 5000); });
}
const obs = new IntersectionObserver((itens) => itens.forEach((it) => {
  if (!it.isIntersecting) return;
  obs.unobserve(it.target);
  const f = FONTES.find((x) => x.nome === it.target.dataset.nome);
  carregar(f).then(() => it.target.classList.remove('carregando'));
}), { rootMargin: '300px' });

/* ---------- Render ---------- */
function visiveis() {
  const b = busca.toLowerCase();
  return FONTES.filter((f) => (est.cat === 'todas' || (est.cat === 'favoritas' ? favs.includes(f.nome) : f.cat === est.cat)) && (!b || f.nome.toLowerCase().includes(b)));
}
function estiloPrev(f) { const p = pesoMaisPerto(f, est.peso); return `font-family:'${f.nome}',${fallback(f.cat)};font-size:${est.tam}px;font-weight:${p};font-style:${est.italico ? 'italic' : 'normal'}`; }
function render() {
  const lista = visiveis(), txt = escapar(est.texto || PADRAO);
  $('#lista').innerHTML = lista.map((f) => {
    const p = pesoMaisPerto(f, est.peso);
    return `<li class="fonte${carregadas.has(f.nome) ? '' : ' carregando'}" data-nome="${escapar(f.nome)}">
      <div class="fonte__topo"><div><span class="fonte__nome">${escapar(f.nome)}</span> <span class="fonte__cat">· ${CATS[f.cat]} · ${f.pesos.length} ${f.pesos.length === 1 ? 'peso' : 'pesos'}${p !== est.peso ? ` · mostrando ${p}` : ''}</span></div>
      <div class="fonte__acoes"><button class="fav" data-fav aria-pressed="${favs.includes(f.nome)}" aria-label="Favoritar ${escapar(f.nome)}">${favs.includes(f.nome) ? '♥' : '♡'}</button><button data-abrir>Detalhes</button></div></div>
      <div class="fonte__prev" style="${estiloPrev(f)}">${txt}</div>
    </li>`;
  }).join('');
  $('#nada').hidden = lista.length > 0;
  $$('.fonte.carregando').forEach((el) => obs.observe(el));
  const cont = { todas: FONTES.length, favoritas: favs.length };
  Object.keys(CATS).forEach((c) => { cont[c] = FONTES.filter((f) => f.cat === c).length; });
  $('#cats').innerHTML = [['todas', 'Todas'], ...Object.entries(CATS), ['favoritas', '♥ Favoritas']].map(([k, n]) => `<button class="cat" data-cat="${k}" aria-pressed="${est.cat === k}">${n}<small>${cont[k]}</small></button>`).join('');
  document.body.classList.toggle('escuro', est.tema === 'escuro');
  $$('[data-tema]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tema === est.tema));
  document.body.classList.toggle('escolhendo', escolhendo);
}
// atualiza só o texto/estilo sem recriar a lista (digitação fluida)
function atualizarPrevs() {
  const txt = est.texto || PADRAO;
  $$('.fonte').forEach((li) => { const f = FONTES.find((x) => x.nome === li.dataset.nome); const p = $('.fonte__prev', li); p.textContent = txt; p.style.cssText = estiloPrev(f); });
  if (parA && parB) renderPar();
}

/* ---------- Detalhes ---------- */
const dlg = $('#dlg');
let atual = null, parB = null;
function abrir(nome) {
  atual = FONTES.find((f) => f.nome === nome);
  const fam = `'${atual.nome}', ${fallback(atual.cat)}`;
  $('#dlg-nome').textContent = atual.nome; $('#dlg-nome').style.fontFamily = fam;
  $('#dlg-cat').textContent = `${CATS[atual.cat]} · pesos ${atual.pesos.join(', ')}`;
  $('#dlg-amostra').style.fontFamily = fam; $('#dlg-amostra').textContent = est.texto || 'Aa Bb Cc Dd Ee Ff Gg 0123456789 ?!&@';
  $('#dlg-pesos').innerHTML = atual.pesos.map((p) => `<div style="font-family:${escapar(fam)};font-weight:${p}"><small>${p}</small>${escapar(est.texto || PADRAO)}</div>`).join('');
  $('#dlg-html').textContent = `<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="${urlFonte([atual])}" rel="stylesheet">`;
  $('#dlg-css').textContent = `font-family: '${atual.nome}', ${fallback(atual.cat)};`;
  dlg.returnValue = ''; dlg.showModal();
}
async function copiar(txt, msg) { try { await navigator.clipboard.writeText(txt); toast(msg); } catch { toast('Não foi possível copiar'); } }
$('#copiar-html').addEventListener('click', () => copiar($('#dlg-html').textContent, '<link> copiado!'));
$('#copiar-css').addEventListener('click', () => copiar($('#dlg-css').textContent, 'CSS copiado!'));
$('#usar-par').addEventListener('click', () => { parA = atual; escolhendo = true; dlg.close(); render(); toast(`Escolha a fonte do texto para combinar com ${parA.nome}`); });

/* ---------- Combinação ---------- */
function renderPar() {
  $('#par').hidden = false;
  const fa = `'${parA.nome}', ${fallback(parA.cat)}`, fb = `'${parB.nome}', ${fallback(parB.cat)}`;
  $('#par-prev').innerHTML = `<h3 style="font-family:${escapar(fa)};font-weight:${pesoMaisPerto(parA, 700)}">${escapar(est.texto || 'Um título que chama atenção')}</h3>
    <p style="font-family:${escapar(fb)}">Este é um parágrafo de exemplo para ver como as duas fontes conversam. Um bom par tem contraste no título e conforto de leitura no texto corrido, mesmo em telas pequenas.</p>
    <small>Título: ${escapar(parA.nome)} · Texto: ${escapar(parB.nome)}</small>`;
  const fs = parA === parB ? [parA] : [parA, parB];
  $('#par-css').textContent = `<link href="${urlFonte(fs)}" rel="stylesheet">\n\nh1, h2, h3 { font-family: ${fa}; }\nbody { font-family: ${fb}; }`;
}
$('#copiar-par').addEventListener('click', () => copiar($('#par-css').textContent, 'Código copiado!'));
$('#fechar-par').addEventListener('click', () => { $('#par').hidden = true; parA = parB = null; });

/* ---------- Eventos ---------- */
$('#lista').addEventListener('click', (e) => {
  const li = e.target.closest('.fonte'); if (!li) return;
  const nome = li.dataset.nome;
  if (e.target.closest('[data-fav]')) {
    favs = favs.includes(nome) ? favs.filter((n) => n !== nome) : [...favs, nome]; banco.salvar('fp_favs', favs); render(); return;
  }
  if (escolhendo) { parB = FONTES.find((f) => f.nome === nome); escolhendo = false; render(); carregar(parA); carregar(parB).then(renderPar); renderPar(); scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (e.target.closest('[data-abrir]')) abrir(nome);
});
$('#cats').addEventListener('click', (e) => { const b = e.target.closest('.cat'); if (!b) return; est.cat = b.dataset.cat; salvarPrefs(); render(); });
$('#texto').addEventListener('input', (e) => { est.texto = e.target.value; salvarPrefs(); atualizarPrevs(); });
$('#tam').addEventListener('input', (e) => { est.tam = +e.target.value; $('#tam-v').textContent = est.tam + 'px'; salvarPrefs(); atualizarPrevs(); });
$('#peso').addEventListener('change', (e) => { est.peso = +e.target.value; salvarPrefs(); render(); });
$('#italico').addEventListener('change', (e) => { est.italico = e.target.checked; salvarPrefs(); atualizarPrevs(); });
$$('[data-tema]').forEach((b) => b.addEventListener('click', () => { est.tema = b.dataset.tema; salvarPrefs(); render(); }));
$('#busca').addEventListener('input', (e) => { busca = e.target.value.trim(); render(); });
$('#amostra').addEventListener('change', (e) => { if (!e.target.value) return; est.texto = e.target.value; $('#texto').value = est.texto; e.target.value = ''; salvarPrefs(); atualizarPrevs(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && escolhendo) { escolhendo = false; parA = null; render(); } });

let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; if (dlg.open) dlg.append(t); else document.body.append(t); clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600); }

$('#texto').value = est.texto; $('#tam').value = est.tam; $('#tam-v').textContent = est.tam + 'px'; $('#peso').value = est.peso; $('#italico').checked = est.italico;
render();
