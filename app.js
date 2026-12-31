// Tela do painel, usada na máquina e no site público. A lógica (filtros e contagens) fica em logic.js.
// LOCAL = painel da máquina: tem também descartadas, situação, motivo e observação. O publicar-painel.py não leva esses dados ao site.
(function () {
  'use strict';
  const L = window.VagasLogic, $ = (id) => document.getElementById(id), C = $('conteudo');
  if (!window.VAGAS) { C.textContent = 'Não foi possível carregar os dados. Verifique a internet e recarregue a página.'; return; }

  const LOCAL = window.PUBLICO !== true;

  // ---------- dados ----------
  const REF = (() => { const g = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(window.GERADO_EM); if (!g) return new Date().toISOString().slice(0, 10); return g[3] + '-' + g[2] + '-' + g[1]; })();
  const VAGAS = window.VAGAS.filter((v) => !v.duplicata_de);
  L.configurarVocab(window.NIVEIS, window.TIPOS_CARGO);
  const COMP = L.compilar(window.CONCEITOS);
  L.marcar(VAGAS, COMP);
  VAGAS.forEach((v) => { v._idade = L.idadeDe(v, REF); v._ia = new Set(v.ia || []); });
  const FREQ = new Map(); VAGAS.forEach((v) => (v.tecs || []).forEach((t) => FREQ.set(t, (FREQ.get(t) || 0) + 1)));
  const PAIS = L.paisFilhos([...FREQ.keys()]);
  const GRUPO_TEC = new Map([...FREQ.keys()].map((t) => [t, L.grupoDaTec(t, COMP)]));

  const SITUACAO = new Map(L.ETAPAS), situacao = (v) => SITUACAO.get(v.status) || v.status;
  const NAO = 'Não informado', MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const regiao = (v) => ({ Nacional: 'Brasil', Internacional: 'Exterior' })[L.abrangenciaDe(v)] || 'A classificar';
  const nivel = (v) => { const n = L.nivelDe(v); return n === 'Pleno/Sênior' ? 'Pleno ou sênior' : n; };
  const mesNome = (m) => { const [a, n] = m.split('-'); return n ? MESES[n - 1] + (a === REF.slice(0, 4) ? '' : ' de ' + a) : m; };
  // Uso de IA que a vaga descreve. As marcas vêm prontas no data.js (regra_ia.py).
  const USOS = ['Só para programar', 'Programar e construir', 'Só para construir', 'Cita sem detalhar', 'Não cita IA'];
  const usoIA = (v) => { const u = v._ia.has('usar'), c = v._ia.has('construir'); return USOS[u && c ? 1 : u ? 0 : c ? 2 : v._ia.has('cita') ? 3 : 4]; };
  const br = (n) => Number(n).toLocaleString('pt-BR');
  const pct = (n, t) => (t ? Math.round((100 * n) / t) : 0);
  const vagasTxt = (n) => br(n) + (n === 1 ? ' vaga' : ' vagas');
  const dBR = (s) => String(s || '').split('-').reverse().join('/');
  const soma = (iso, d) => { const x = new Date(iso + 'T00:00Z'); x.setUTCDate(x.getUTCDate() + d); return x.toISOString().slice(0, 10); };
  // nomes das etiquetas de tecnologia que já aparecem em português no resto do painel
  const TEC = { REST: 'APIs REST', Microservices: 'Microsserviços' };
  const tecNome = (t) => TEC[t] || L.rotuloTec(t, PAIS);
  const GRUPOS = [['Arquitetura e padrões', 'Arquitetura'], ['Infraestrutura e entrega', 'Infraestrutura e entrega'], ['Dados', 'Dados'], ['Mensageria', 'Mensageria'], ['Nuvem', 'Nuvem'], ['Front-end e IA', 'Front-end e IA'],
    ['Qualidade e operação', 'Qualidade'], ['APIs e integração', 'APIs'], ['Versões do .NET', 'Versões do .NET'], ['Bibliotecas e estilo de API (.NET)', 'Bibliotecas .NET']];
  // Verde e lilás são só de Brasil e Exterior. Cada outro assunto tem a sua cor, e o cinza é sempre "não informado".
  const COR = { Brasil: 'verde', Exterior: 'lilas', 'Sênior': 'ceu', Pleno: 'amar', 'Pleno ou sênior': 'rosa', 'Júnior': 'oliva', Desenvolvimento: 'indigo', 'Liderança': 'laranja', Arquitetura: 'rosa',
    LinkedIn: 'ceu', Indeed: 'laranja', Programathor: 'rosa', Remoto: 'turq', 'Híbrido': 'indigo', Presencial: 'coral', [NAO]: 'cinza', 'Não classificado': 'cinza', 'A classificar': 'cinza',
    'Até 14 dias': 'turq', '15 a 30 dias': 'amar', 'Mais de 30 dias': 'coral', Desconhecida: 'cinza', 'Só para programar': 'ceu', 'Programar e construir': 'rosa', 'Só para construir': 'amar', 'Cita sem detalhar': 'acento', 'Não cita IA': 'cinza', USD: 'turq', GBP: 'rosa', EUR: 'ceu', CAD: 'coral' };
  const COR_GRUPO = { 'Arquitetura e padrões': 'indigo', 'Infraestrutura e entrega': 'laranja', Dados: 'turq', Mensageria: 'rosa', Nuvem: 'ceu', 'Front-end e IA': 'amar', 'Qualidade e operação': 'oliva', 'APIs e integração': 'coral',
    'Versões do .NET': 'orq', 'Bibliotecas e estilo de API (.NET)': 'areia', [L.GRUPO_BASE]: 'acento' };
  const corGrupo = (g) => 'var(--' + (COR_GRUPO[g] || 'cinza') + ')';
  const cor = (k) => 'var(--' + (COR[k] || 'acento') + ')';

  // ---------- elementos ----------
  function el(tag, a, filhos) {
    const e = document.createElement(tag); a = a || {};
    Object.keys(a).forEach((k) => { if (a[k] == null) return; if (k.slice(0, 5) === 'aria-') { e.setAttribute(k, String(a[k])); return; } if (a[k] === false) return; if (k === 'text') e.textContent = a[k]; else if (k === 'class') e.className = a[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), a[k]); else e.setAttribute(k, a[k] === true ? '' : a[k]); });
    [].concat(filhos || []).forEach((c) => { if (c != null && c !== false) e.append(c); });
    return e;
  }
  const SVG = 'http://www.w3.org/2000/svg';
  function sv(tag, a, texto) { const e = document.createElementNS(SVG, tag); Object.keys(a).forEach((k) => e.setAttribute(k, a[k])); if (texto != null) e.textContent = texto; return e; }
  const ICONES = { visao: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', exigido: 'M4 6l2 2 3-4M4 14l2 2 3-4M13 7h7M13 15h7', ia: 'M12 3l1.900 5.100L19 10l-5.100 1.900L12 17l-1.900-5.100L5 10l5.100-1.900zM19 16v4M17 18h4', mercado: 'M5 20V11M12 20V4M19 20v-6', perfil: 'M12 3a9 9 0 1 0 9 9h-9zM15 3.5A9 9 0 0 1 20.5 9H15z', regioes: 'M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
    salarios: 'M12 3v18M16.5 7.5C15.5 6 14 5.500 12 5.500c-2.500 0-4.500 1.200-4.500 3.200 0 4.300 9.500 2.300 9.500 6.600 0 2-2 3.200-5 3.200-2.300 0-4-.8-5-2.500', tendencias: 'M3 17l6-6 4 4 8-9M15 6h6v6', vagas: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16', sobre: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.500v.1',
    recolher: 'M4 4h16v16H4zM9 4v16M16 9l-3 3 3 3', seta: 'M6 9l6 6 6-6', x: 'M6 6l12 12M18 6L6 18', volta: 'M15 5l-7 7 7 7', menu: 'M4 7h16M4 12h16M4 17h16', filtro: 'M4 6h16M7 12h10M10 18h4' };
  function icone(n, cls) { const s = sv('svg', { viewBox: '0 0 24 24', class: 'i ' + (cls || ''), 'aria-hidden': 'true' }); s.append(sv('path', { d: ICONES[n] })); return s; }
  const memoria = { ler(k) { try { return localStorage.getItem('mercado-' + k); } catch (e) { return null; } }, gravar(k, v) { try { localStorage.setItem('mercado-' + k, v); } catch (e) { /* sem armazenamento, segue sem lembrar */ } } };
  const botao = (cls, a, filhos) => el('button', Object.assign({ type: 'button', class: cls }, a), filhos);

  // ---------- estado ----------
  const VAZIO = { q: '', regiao: '', nivel: '', modelo: '', periodo: '', tipo: '', plataforma: '', salario: '', idade: '', candidatura: '', qualidade: '', origem: '', ia: '', situacao: '', obs: '' };
  const F = Object.assign({}, VAZIO);
  const E = { fonteIA: 'vagas', rota: '', cita: null, painel: null, vaga: null, sel: '', abertos: new Set(), ordem: 'recente', dir: 1, mostra: 30, listaMostra: 30, pes: { grupo: '', col: 'e', dir: -1, todas: false, mais: false }, locais: false, fechouVaga: false };
  let base = [];
  function filtrar() {
    let l = L.filtrar(VAGAS, { status: LOCAL ? F.situacao || 'ativas' : '', q: F.q, abrangencia: { Brasil: 'Nacional', Exterior: 'Internacional' }[F.regiao] || '', modelo: F.modelo === 'Não remoto' ? '' : F.modelo, remoto: F.modelo === 'Não remoto' ? F.modelo : '',
      tipo: F.tipo, plataforma: F.plataforma, salario: F.salario, idade: F.idade, candidatura: F.candidatura, qualidade: F.qualidade, origem: F.origem });
    if (F.ia === 'Cita IA') l = l.filter((v) => v._ia.size); else if (F.ia === 'Não cita IA') l = l.filter((v) => !v._ia.size);
    else if (F.ia) l = l.filter((v) => v._ia.has(F.ia));
    if (F.obs) l = l.filter((v) => L.temObs(v) === (F.obs === 'Com observação'));
    if (F.nivel) l = l.filter((v) => nivel(v) === F.nivel);
    if (/^\d{4}-/.test(F.periodo)) l = l.filter((v) => L.mesDe(v) === F.periodo);
    else if (F.periodo) { const d = soma(REF, 1 - F.periodo); l = l.filter((v) => (v.data_vista || '') >= d); }
    return l;
  }
  const citadas = () => (E.cita ? base.filter(E.cita.fn) : base);

  // ---------- filtros ----------
  const unicos = (fn) => [...new Set(VAGAS.map(fn))].sort((a, b) => (a === NAO) - (b === NAO) || a.localeCompare(b, 'pt'));
  const tem = (lista, fn) => { const u = new Set(VAGAS.map(fn)); return lista.filter((x) => u.has(x)); };
  const CAMPOS = [
    ['nivel', 'Nível', tem(['Sênior', 'Pleno ou sênior', 'Pleno', 'Júnior', NAO], nivel)],
    ['modelo', 'Modelo', ['Remoto', 'Híbrido', 'Presencial', ['Não remoto', 'Híbrido ou presencial'], NAO]],
    ['periodo', 'Período', [['7', 'Últimos 7 dias'], ['14', 'Últimos 14 dias'], ['30', 'Últimos 30 dias']].concat([...new Set(VAGAS.map(L.mesDe))].sort().reverse().map((m) => [m, mesNome(m)])), 'todo'],
    ['tipo', 'Tipo de cargo', unicos(L.tipoDe)], ['plataforma', 'Plataforma', unicos(L.plataformaDe), 'todas'], ['salario', 'Salário', tem(L.FAIXAS, L.faixaSalarioDe)],
    ['idade', 'Idade da vaga', L.IDADES, 'todas'], ['candidatura', 'Candidatura', L.CANDIDATURAS, 'todas'], ['qualidade', 'Nota da descrição', tem(['A', 'B', 'C', 'Sem nota'], L.qualidadeDe), 'todas'], ['origem', 'Registro', unicos((v) => v.origem || '?').map((o) => [o, o.charAt(0).toUpperCase() + o.slice(1)])],
    ['ia', 'IA', ['Cita IA', ['usar', 'IA para programar'], ['construir', 'Construir com IA'], 'Não cita IA'], 'todas']];
  if (LOCAL) CAMPOS.push(['situacao', 'Situação', L.ETAPAS.filter((e) => VAGAS.some((v) => v.status === e[0])).concat([['todas', 'Todas, com as descartadas']]), 'sem as descartadas'], ['obs', 'Observação', ['Com observação', 'Sem observação'], 'todas']);
  CAMPOS.forEach(([k, nome, ops, todos], i) => {
    const s = el('select', { id: 'f-' + k, 'aria-label': nome, title: k === 'qualidade' ? 'A: seção de requisitos, peso e data. B: tem seção, falta peso ou data. C: sem seção de requisitos ou sem tecnologia.' : k === 'periodo' ? 'Pela data em que a vaga foi vista' : null, oninput: () => { F[k] = s.value; mudou(); } },
      [el('option', { value: '', text: nome + ': ' + (todos || 'todos') })].concat(ops.map((o) => (Array.isArray(o) ? el('option', { value: o[0], text: o[1] }) : el('option', { value: o, text: k === 'qualidade' && o.length === 1 ? 'Nota ' + o : o })))));
    $(i < 3 ? 'principais' : 'extras').append(s);
  });
  ['', 'Brasil', 'Exterior'].forEach((r) => $('regiao').append(botao('', { 'data-r': r, text: r || 'Todas', onclick: () => { F.regiao = r; mudou(); } })));
  function abreFiltros(sim) { $('extras').hidden = !sim; $('principais').classList.toggle('aberto', sim); document.body.classList.toggle('filtros-abertos', sim); $('mais-filtros').setAttribute('aria-expanded', sim); }
  $('mais-filtros').onclick = () => abreFiltros($('extras').hidden);
  $('limpar').onclick = () => { Object.assign(F, VAZIO); E.cita = null; mudou(); };
  const etiqueta = (t, fn) => botao('etq', { 'aria-label': 'Remover ' + t, onclick: fn }, [t, icone('x')]);
  function desenhaFiltros() {
    [...$('regiao').children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.r === F.regiao));
    CAMPOS.forEach(([k]) => { const s = $('f-' + k); s.value = F[k]; s.classList.toggle('usado', !!F[k]); });
    const naTela = E.rota === 'vagas' ? citadas() : base, extras = CAMPOS.slice(3).filter(([k]) => F[k]).length;
    const cel = matchMedia('(max-width:720px)').matches, qt = cel ? CAMPOS.filter(([k]) => F[k]).length : extras;
    $('mais-filtros').replaceChildren(icone('filtro'), (cel ? 'Filtros' : 'Mais filtros') + (qt ? ' (' + qt + ')' : ''));
    $('total').textContent = vagasTxt(naTela.length) + ' no filtro';
    $('limpar').hidden = !Object.keys(F).some((k) => F[k]) && !E.cita;
    $('etiquetas').replaceChildren();
    if (F.q) $('etiquetas').append(etiqueta('Busca: ' + F.q, () => { F.q = ''; mudou(); }));
    if (E.cita && E.rota === 'vagas') $('etiquetas').append(etiqueta(E.cita.rotulo, () => { E.cita = null; mudou(); }));
  }
  function mudou() { base = filtrar(); E.mostra = 30; E.listaMostra = 30; if (E.rota === 'vagas') E.vaga = null; desenha(); }

  // ---------- peças dos gráficos ----------
  // Todo item clicável abre a lista de vagas dele. "chave" marca a linha aberta e devolve o foco ao fechar.
  function clica(e, chave, titulo, rotulo, fn, dica) {
    e.dataset.k = chave; if (E.sel === chave) e.classList.add('sel');
    if (e.namespaceURI !== SVG) e.classList.add('clicavel');
    if (e.tagName !== 'BUTTON') { e.setAttribute('role', 'button'); e.setAttribute('tabindex', '0'); e.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); e.dispatchEvent(new MouseEvent('click', { bubbles: true })); } }); }
    e.addEventListener('click', () => { if (E.sel === chave && !$('painel').hidden) return fecharPainel(); E.painel = { titulo, rotulo, fn, dica }; E.vaga = null; E.sel = chave; E.listaMostra = 30; marca(); desenhaPainel(true); });
    return e;
  }
  const marca = () => C.querySelectorAll('[data-k]').forEach((e) => e.classList.toggle('sel', e.dataset.k === E.sel));
  const cab = (titulo, sub, caminho) => el('div', { class: 'cab' }, [caminho && el('p', { class: 'caminho', text: caminho }), el('h1', { text: titulo }), sub && el('p', { class: 'sub', text: sub })]);
  const card = (titulo, filhos, cls) => el('section', { class: 'card ' + (cls || '') }, [titulo && el('h2', { text: titulo })].concat(filhos));
  const legenda = (itens) => el('div', { class: 'leg' }, itens.map((k) => el('span', Array.isArray(k) ? { style: '--c:' + k[1], text: k[0] } : { style: '--c:' + cor(k), text: k })));
  const vazio = () => el('p', { class: 'vazio', text: 'Nenhuma vaga com estes filtros.' });
  function barras(dados) {
    const max = Math.max(1, ...dados.map((d) => d.n));
    return dados.map((d) => clica(el('div', { class: 'bar', title: d.dica }, [el('span', { text: d.nome }), el('span', { class: 'tr' }, el('i', { style: 'width:' + (100 * d.n) / max + '%;background:' + (d.cor || 'var(--acento)') })), el('span', { class: 'vl' }, [br(d.n), d.p != null && el('small', { text: d.p + '%' })])]), d.k, d.titulo, d.rotulo || d.nome, d.fn, d.dica));
  }
  const ordenaNao = (l) => l.sort((a, b) => (COR[a.k] === 'cinza') - (COR[b.k] === 'cinza') || (b.k === 'Brasil') - (a.k === 'Brasil') || b.n - a.n);
  function rosca(id, titulo, fn, frase) {
    const dados = ordenaNao(L.contar(base, fn)), t = base.length, R = 80, P = 2 * Math.PI * R, s = sv('svg', { viewBox: '0 0 204 204', role: 'group', 'aria-label': titulo });
    let ini = 0;
    dados.forEach((d) => {
      const a = (P * d.n) / t, vao = dados.length > 1 ? 3 : 0, c = sv('circle', { cx: 102, cy: 102, r: R, style: 'stroke:' + cor(d.k), 'stroke-dasharray': Math.max(a - vao, 1) + ' ' + P, 'stroke-dashoffset': -ini, transform: 'rotate(-90 102 102)' });
      c.append(sv('title', {}, d.k + ': ' + vagasTxt(d.n) + ' (' + pct(d.n, t) + '%)')); c.addEventListener('click', () => s.parentNode.querySelector('[data-k="' + id + d.k + '"]').click()); s.append(c); ini += a;
    });
    s.append(sv('text', { x: 102, y: 106 }, br(t)), sv('text', { x: 102, y: 126 }, t === 1 ? 'vaga' : 'vagas'));
    return card(titulo, el('div', { class: 'rosca' }, [s, el('div', { class: 'rosca-l' }, dados.map((d) => clica(el('div', { title: vagasTxt(d.n) }, [el('span', { class: 'nome-cor', style: '--c:' + cor(d.k), text: d.k }), el('b', { text: (pct(d.n, t) || '<1') + '%' })]), id + d.k, frase(d.k), titulo + ': ' + d.k, (v) => fn(v) === d.k)))]));
  }
  function empilhada(id, titulo, fn, assunto, ordem) {
    const todos = ordenaNao(L.contar(base, fn)).map((d) => d.k);
    if (ordem) todos.sort((a, b) => ordem.indexOf(a) - ordem.indexOf(b));
    return card(null, [el('div', { class: 'tit' }, [el('h2', { text: titulo }), legenda(todos)])].concat(['Brasil', 'Exterior'].map((r) => {
      const l = base.filter((v) => regiao(v) === r); if (!l.length) return null;
      const m = todos.map((k) => ({ k, n: l.filter((v) => fn(v) === k).length })).filter((d) => d.n);
      return el('div', { class: 'emp' }, [el('span', { text: r }), el('div', { class: 'emp-b' }, m.map((d) => { const p = pct(d.n, l.length); return clica(botao((p < 11 ? 'pq ' : '') + (COR[d.k] === 'cinza' ? 'cz' : ''), { style: '--c:' + cor(d.k) + ';width:' + (100 * d.n) / l.length + '%', title: d.k + ': ' + vagasTxt(d.n) + ' (' + p + '%)', 'aria-label': r + ', ' + d.k + ', ' + p + '%', text: p >= 3 ? p + '%' : '' }), id + r + d.k, d.k + ', ' + r, assunto + ': ' + d.k + ', ' + r, (v) => regiao(v) === r && fn(v) === d.k); })),
        el('p', { class: 'emp-t', text: m.map((d) => d.k + ' ' + pct(d.n, l.length) + '%').join(' · ') })]);
    })), 'larga');
  }
  function colunas(id, dados) {
    const max = Math.max(1, ...dados.map((d) => d.n));
    return el('div', { class: 'cols' }, dados.map((d) => clica(el('div', { title: vagasTxt(d.n) }, [el('b', { text: br(d.n) }), el('small', { style: 'min-height:0', text: pct(d.n, base.length) + '%' }), el('i', { style: '--c:' + (d.cor || 'var(--ceu)') + ';height:' + (155 * d.n) / max + 'px' }), el('small', { text: d.nome })]), id + d.nome, d.titulo, d.titulo, d.fn)));
  }

  // ---------- telas ----------
  const T = {};
  T.visao = () => {
    const n = base.length, brL = base.filter((v) => regiao(v) === 'Brasil'), exL = base.filter((v) => regiao(v) === 'Exterior');
    const tem = (l, k) => (l.length ? pct(l.filter((v) => v._c.has(k)).length, l.length) + '%' : '-');
    const g = new Map(L.contarConceitos(base, COMP).map((x) => [x.grupo, x.itens]));
    const lista = GRUPOS.filter((x) => g.has(x[0])).concat([...g.keys()].filter((k) => !GRUPOS.some((x) => x[0] === k)).map((k) => [k, k]));
    const num = (b, t, k, tit, fn) => clica(botao('faixa-b', {}, [el('b', { text: b }), t]), k, tit, tit, fn);
    return [cab('O que as vagas pedem', 'Clique em um item para ver as vagas que o citam. Citar um item não significa que ele seja obrigatório.'),
      el('div', { class: 'card faixa' }, [el('div', {}, [el('b', { text: br(n) }), 'vagas analisadas']), num(pct(base.filter((v) => L.remotoDe(v) === 'Remoto').length, n) + '%', 'são remotas', 'k-rem', 'Vagas remotas', (v) => L.remotoDe(v) === 'Remoto'), num(pct(base.filter((v) => v._ia.has('usar')).length, n) + '%', 'citam IA para programar', 'k-ia', 'Vagas que citam IA para programar', (v) => v._ia.has('usar'))]),
      !n ? vazio() : el('div', { class: 'g2' }, lista.map(([k, nome]) => {
        const it = g.get(k), ab = E.abertos.has(k);
        return el('section', { class: 'card' }, [el('div', { class: 'it cabeca' }, [el('h2', { text: nome }), el('span', { text: 'Total' }), el('span', { text: 'Brasil' }), el('span', { text: 'Exterior' })])].concat(
          (ab ? it : it.slice(0, 5)).map((i) => clica(el('div', { class: 'it', title: vagasTxt(i.n) }, [el('span', { class: 'nm', text: i.nome }), el('span', { class: 'tr' }, el('i', { style: 'width:' + (100 * i.n) / n + '%;background:' + corGrupo(k) })), el('b', { text: i.pct + '%' }), el('span', { text: tem(brL, i.nome) }), el('span', { text: tem(exL, i.nome) })]), 'c-' + i.nome, 'Vagas que citam ' + i.nome, 'Cita: ' + i.nome, (v) => v._c.has(i.nome))),
          it.length > 5 && botao('texto mostrar', { 'aria-expanded': ab, text: ab ? 'Mostrar menos' : 'Mostrar todos (' + it.length + ')', onclick: (ev) => { ab ? E.abertos.delete(k) : E.abertos.add(k); const i = [...C.querySelectorAll('.mostrar')].indexOf(ev.target); desenhaTela(); C.querySelectorAll('.mostrar')[i].focus(); } })));
      }))];
  };

  const FORA = ['C#', '.NET', 'ASP.NET', 'ASP.NET Core', '.NET Core', 'SQL'];   // base do cargo: ficam só na tabela
  T.exigido = () => {
    const r = L.contarPesos(base), P = E.pes, grupo = (x) => GRUPO_TEC.get(x.nome) || L.GRUPO_OUTRAS;
    const topo = cab('O que é exigido e o que é só desejável', 'Nas ' + vagasTxt(r.base) + ' com lista de requisitos.');
    if (!r.linhas.length) return [topo, vazio()];
    const vv = (x) => (v) => v.est && (v.tecs || []).includes(x.nome);
    const dica = (x) => {
      let t = x.sem ? br(x.sem) + ' delas não dizem se é exigido ou desejável.' : '';
      const par = PAIS.has(x.nome) ? PAIS.get(x.nome) : [...PAIS].filter((p) => p[1].includes(x.nome)).map((p) => p[0]);
      const f = par.map((k) => [k, L.sobreposicao(x.vagas, x.nome, k)]).filter((k) => k[1]).sort((a, b) => b[1] - a[1]).slice(0, 3);
      if (PAIS.has(x.nome)) t += '\nSão as vagas que citam "' + x.nome + '" de forma genérica, sem dizer o produto ou a versão.';
      if (f.length) t += '\nA mesma vaga pode citar também: ' + f.map((k) => k[0] + ' (' + k[1] + ')').join(', ') + '.';
      return t.trim();
    };
    const top = r.linhas.filter((x) => !FORA.includes(x.nome)).slice(0, 10), p0 = (x) => Math.round(x) + '%';
    const abre = (e, x) => clica(e, 'p-' + x.nome, 'Vagas que citam ' + (TEC[x.nome] || x.nome), 'Cita: ' + (TEC[x.nome] || x.nome) + ' (com requisitos)', vv(x), dica(x));
    const cont = {}; r.linhas.forEach((x) => { cont[grupo(x)] = (cont[grupo(x)] || 0) + 1; });
    if (!cont[P.grupo]) P.grupo = '';
    const nomeG = (k) => (GRUPOS.find((x) => x[0] === k) || [k, k])[1];
    const ou = (x) => (L.OU_TAGS.includes(x.nome) && x.e ? x.ou / x.e : -1);
    let lin = r.linhas.filter((x) => !P.grupo || grupo(x) === P.grupo);
    if (P.col !== 'e' || P.dir !== -1) lin = lin.slice().sort((a, b) => (P.col === 'nome' ? tecNome(a.nome).localeCompare(tecNome(b.nome), 'pt') : P.col === 'ou' ? ou(a) - ou(b) : a[P.col] - b[P.col]) * P.dir || b.e - a.e);
    const cols = [['nome', 'Tecnologia'], ['n', 'Vagas que citam'], ['e', 'Exigido'], ['d', 'Desejável']].concat(P.mais ? [['m', 'Mencionado'], ['ts', 'Só no título'], ['ou', 'Com "ou"']] : []);
    const cel = (x, k) => (k === 'nome' ? tecNome(x.nome) : k === 'n' ? br(x.n) : k === 'ts' ? (x.ts ? br(x.ts) : '') : k === 'ou' ? (ou(x) < 0 ? '' : Math.round(100 * ou(x)) + '% (' + x.ou + ')') : p0(x['p' + k]) + ' (' + br(x[k]) + ')');
    const re = (fn, foco) => () => { fn(); desenhaTela(); const f = foco && C.querySelector(foco); if (f) f.focus(); };
    return [topo,
      card(null, [el('div', { class: 'tit' }, [el('h2', { text: 'Tecnologias mais exigidas' }), legenda([['Exigido', 'var(--ceu)'], ['Desejável', 'var(--laranja)']])])].concat(top.map((x) => abre(el('div', { class: 'bar' }, [el('span', { text: TEC[x.nome] || x.nome }), el('span', { class: 'tr' }, [el('i', { style: 'width:' + x.pe * 1.8 + '%;background:var(--ceu)' }), el('i', { style: 'width:' + x.pd * 1.8 + '%;background:var(--laranja)' })]), el('span', { class: 'vl' }, [p0(x.pe), el('small', { text: 'e ' + p0(x.pd) })])]), x)),
        el('p', { class: 'nota', text: 'C#, .NET, ASP.NET e a citação genérica de SQL ficam só na tabela.' })), 'larga'),
      card(null, [el('div', { class: 'tit' }, [el('h2', { text: 'Todas as tecnologias' }), botao('texto', { id: 'mais-col', 'aria-pressed': P.mais, text: P.mais ? 'Menos colunas' : 'Mais colunas', onclick: re(() => { P.mais = !P.mais; if (!P.mais && ['m', 'ts', 'ou'].includes(P.col)) { P.col = 'e'; P.dir = -1; } }, '#mais-col') })]),
        el('div', { class: 'pilulas' }, [['', 'Todas']].concat(GRUPOS.map((x) => x[0]).concat(L.GRUPO_BASE, L.GRUPO_OUTRAS).filter((k) => cont[k]).map((k) => [k, nomeG(k)])).map(([k, t]) => botao('', { 'aria-pressed': P.grupo === k, 'data-g': k, onclick: re(() => { P.grupo = k; }, '[data-g="' + k + '"]') }, k ? el('span', { class: 'nome-cor', style: '--c:' + corGrupo(k), text: t }) : t))),
        el('div', { class: 'rola' }, el('table', {}, [el('thead', {}, el('tr', {}, cols.map(([k, t]) => el('th', { scope: 'col', 'aria-sort': P.col === k ? (P.dir > 0 ? 'ascending' : 'descending') : 'none' }, botao('', { 'data-c': k, text: t + (P.col === k ? (P.dir > 0 ? ' ▲' : ' ▼') : ''), onclick: re(() => { if (P.col === k) P.dir = -P.dir; else { P.col = k; P.dir = k === 'nome' ? 1 : -1; } }, '[data-c="' + k + '"]') }))))),
          el('tbody', {}, (P.todas ? lin : lin.slice(0, 25)).map((x) => abre(el('tr', { class: x.n < 10 ? 'pouco' : '' }, cols.map(([k]) => el('td', {}, k === 'nome' ? el('span', { class: 'nome-cor', style: '--c:' + corGrupo(grupo(x)), text: cel(x, k) }) : cel(x, k)))), x)))])),
        lin.length > 25 && botao('texto mostrar', { id: 'mais-lin', text: P.todas ? 'Mostrar só as 25 primeiras' : 'Mostrar todas (' + lin.length + ')', onclick: re(() => { P.todas = !P.todas; }, '#mais-lin') }),
        el('p', { class: 'nota', text: 'O número entre parênteses é a quantidade de vagas. Linhas apagadas têm menos de 10 vagas e servem só como indicação.' })], 'larga'),
      card(null, el('details', {}, [el('summary', { text: 'Como ler esta tabela' }), el('ul', {}, [
        br(r.base) + ' das ' + vagasTxt(r.total) + ' do filtro têm uma parte de requisitos ou diferenciais. As que são só texto corrido ficam de fora. O percentual é sobre essas ' + br(r.base) + ' vagas.',
        'Para ordenar, clique no título de uma coluna. Clique de novo para inverter.',
        '"Só no título": o nome do cargo traz a tecnologia, mas a descrição não a exige. Fica fora do "Exigido".',
        '"Mencionado": aparece só nas responsabilidades ou na apresentação da vaga. É a leitura menos conferida.',
        '"Com ou": parte das vagas que exigem a tecnologia com alternativa, como "Kafka ou RabbitMQ". É um mínimo, porque nem toda lista de alternativas é reconhecida.',
        'Linhas do mesmo assunto, como SQL e SQL Server, são contadas em separado. Não some os números.',
        'A separação entre exigido e desejável é automática. Em uma amostra de 30 vagas, acertou 99%.'].map((t) => el('li', { text: t })))]), 'larga')];
  };

  // Pesquisas de fora (pesquisas.js). Nunca somadas às vagas: "Minha stack" põe lado a lado, "Mundo inteiro" não usa vaga nenhuma.
  const PESQ = window.PESQUISAS, FONTES_IA = [['vagas', 'Nas vagas'], ['net', 'Minha stack (.NET)'], ['mundo', 'Mundo inteiro']];
  const abasIA = () => (PESQ ? el('div', { class: 'segmentos abas-ia', role: 'group', 'aria-label': 'De onde vêm os dados' }, FONTES_IA.filter(([k]) => k === 'vagas' || PESQ[k]).map(([k, t]) => botao('', { 'data-ia': k, 'aria-pressed': E.fonteIA === k, text: t, onclick: () => { E.fonteIA = k; fecharPainel(); desenhaTela(); C.querySelector('[data-ia="' + k + '"]').focus(); } }))) : null);
  const p1 = (x) => (x == null ? '-' : (x > 0 && x < 1 ? '<1' : Math.round(x)) + '%');
  const fontePesq = (extra) => el('p', { class: 'nota fonte' }, ['Fonte: ', el('a', { href: PESQ.link, target: '_blank', rel: 'noopener', text: PESQ.fonte }), ', com respostas de junho e julho de 2026' + (PESQ.evol ? ', e as edições de 2024 e 2025 na comparação entre anos' : '') + '. Resumo próprio, sob a licença ', el('a', { href: PESQ.licencaLink, target: '_blank', rel: 'noopener', text: PESQ.licenca }), '. ' + extra]);
  const blocoPesq = (titulo, b, cr, nota) => card(null, [el('div', { class: 'tit' }, el('h2', { text: titulo }))].concat(
    b.itens.slice().sort((x, y) => y[1] - x[1]).map(([nome, p]) => el('div', { class: 'pq-l' }, [el('span', { text: nome }), el('span', { class: 'tr' }, el('i', { style: 'width:' + p + '%;background:' + cr })), el('b', { text: p1(p) })])),
    el('p', { class: 'nota', text: (nota ? nota + ' ' : '') + br(b.n) + ' respostas.' })));
  // 2024 a 2026: só as perguntas que dão para comparar. Cada quadro mostra uma ou duas medidas por ano.
  function evolucaoPesq(l, quem) {
    const quadro = (titulo, series, nota) => el('div', {}, [el('h3', { text: titulo }), series.length > 1 ? legenda(series.map((s) => [s[1], s[2]])) : null].concat(l.map((d) => el('div', { class: 'par ev', title: d.ano + ': ' + series.map((s) => s[1] + ' ' + p1(d[s[0]])).join(', ') }, [el('span', { text: d.ano }), el('span', { class: 'par-b' }, series.map((s) => el('i', { style: 'width:' + d[s[0]] + '%;background:' + s[2] }))), el('span', { class: 'par-v' }, series.map((s) => el('b', { text: p1(d[s[0]]) })))])), el('p', { class: 'nota', text: nota })));
    const ns = (k) => 'Respostas por ano: ' + l.map((d) => br(d[k])).join(', ').replace(/, ([^,]*)$/, ' e $1') + '.';
    return card(null, [el('div', { class: 'tit' }, el('h2', { text: 'O que mudou de 2024 a 2026' })), el('div', { class: 'evol' }, [
      quadro('Usam IA', [['usa', 'Usam IA', 'var(--ceu)']], ns('n')),
      quadro('Opinião de quem usa', [['fav', 'A favor', 'var(--ceu)'], ['contra', 'Contra', 'var(--laranja)']], 'O resto é neutro ou não sabe. ' + ns('nOp')),
      quadro('Como a IA vai em tarefas complexas', [['bem', 'Bem', 'var(--ceu)'], ['mal', 'Mal', 'var(--laranja)']], 'Segundo quem usa. O resto diz "nem bem nem mal". ' + ns('nCx'))]),
      el('p', { class: 'nota', text: quem + ' A pesquisa de 2026 perguntou sobre o uso no trabalho, e as de 2024 e 2025, sobre o uso ao desenvolver. O público também muda a cada ano, então diferenças pequenas podem não ser mudança real. Ferramentas e confiança ficam fora porque as perguntas mudaram.' })], 'larga');
  }
  const usaIA = (r) => 100 - r.uso.itens.find((x) => x[0] === 'Não usa IA no trabalho')[1];
  const valorDe = (b, nome) => (b.itens.find((x) => x[0] === nome) || [])[1];
  function pesquisaMundo() {
    const m = PESQ.mundo, faixa = (v, t) => el('div', {}, [el('b', { text: p1(v) }), t]);
    return [cab('IA no trabalho: o mundo inteiro', 'O que dizem desenvolvedores de todos os países e linguagens. As vagas do painel não entram aqui, e os filtros do topo não mudam estes números.'), abasIA(),
      el('div', { class: 'card faixa' }, [faixa(usaIA(m), 'usam IA no trabalho'), faixa(valorDe(m.uso, 'Assistentes ou agentes de programação'), 'usam assistente ou agente de programação'), faixa(valorDe(m.uso, 'Agentes ou fluxos automatizados'), 'usam agentes ou fluxos automatizados')]),
      PESQ.evol && evolucaoPesq(PESQ.evol.mundo, 'Todos os países e linguagens.'),
      el('div', { class: 'g2' }, [el('div', { class: 'pilha' }, [blocoPesq('Ferramentas para programar', m.ferr, 'var(--ceu)', 'Usadas no último ano. Cada pessoa pode marcar mais de uma.'), blocoPesq('Quanto confiam na resposta da IA', m.conf, 'var(--rosa)', 'Uma resposta por pessoa.'), blocoPesq('O que fazem antes de usar a resposta', m.antes, 'var(--turq)', '')]),
        el('div', { class: 'pilha' }, [blocoPesq('Em que tarefas usam IA', m.tarefas, 'var(--laranja)', 'As principais tarefas da pesquisa.'), blocoPesq('Ferramentas de quem constrói agentes', m.constr, 'var(--amar)', 'Só quem respondeu a esta pergunta, que é um grupo menor.')])]),
      fontePesq('A participação é voluntária, então os números mostram quem respondeu, e não todos os desenvolvedores.')];
  }
  function pesquisaNet() {
    const d = PESQ.net, n = base.length, usar = base.filter((v) => v._ia.has('usar'));
    const pares = [['Claude Code', 'Claude'], ['GitHub Copilot', 'GitHub Copilot'], ['Codex', 'Codex'], ['Cursor', 'Cursor'], ['Gemini Code Assist', 'Gemini'], ['Windsurf', 'Windsurf']];
    const com = base.filter((v) => pares.some((x) => v._ia.has(x[1])));
    const linhas = pares.map(([q, v]) => [v, com.length ? (100 * com.filter((x) => x._ia.has(v)).length) / com.length : 0, valorDe(d.ferr, q), v]).sort((x, y) => y[1] - x[1]);
    return [cab('IA na minha stack: vagas e desenvolvedores .NET', 'De um lado, as vagas do painel. Do outro, só quem respondeu à pesquisa e trabalhou com C# no último ano. Os filtros do topo mudam apenas as vagas.'), abasIA(),
      el('div', { class: 'card faixa' }, [el('div', {}, [el('b', { text: n ? pct(usar.length, n) + '%' : '-' }), 'das vagas citam IA para programar']), el('div', {}, [el('b', { text: p1(usaIA(d)) }), 'dos desenvolvedores .NET usam IA no trabalho']), el('div', {}, [el('b', { text: p1(valorDe(d.uso, 'Assistentes ou agentes de programação')) }), 'deles usam assistente ou agente de programação'])]),
      PESQ.evol && evolucaoPesq(PESQ.evol.net, 'Só quem marcou C# em cada ano.'),
      card(null, [el('div', { class: 'tit' }, [el('h2', { text: 'Ferramentas: o que as vagas citam e o que se usa' }), legenda([['Vagas', 'var(--acento)'], ['Desenvolvedores .NET', 'var(--ceu)']])])].concat(com.length < 30 ? el('p', { class: 'vazio', text: 'O filtro tem poucas vagas para esta comparação.' }) : linhas.map(([nome, a, c, k]) => clica(el('div', { class: 'par', title: br(com.filter((v) => v._ia.has(k)).length) + ' de ' + vagasTxt(com.length) }, [el('span', { text: nome }), el('span', { class: 'par-b' }, [el('i', { style: 'width:' + a + '%;background:var(--acento)' }), el('i', { style: 'width:' + c + '%;background:var(--ceu)' })]), el('span', { class: 'par-v' }, [el('b', { text: p1(a) }), el('b', { text: p1(c) })])]), 'iae-' + k, 'Vagas que citam ' + nome, 'IA: ' + nome, (v) => v._ia.has(k))),
        el('p', { class: 'nota', text: 'Vagas: entre as ' + br(com.length) + ' que citam pelo menos uma destas ferramentas. Desenvolvedores: entre os ' + br(d.ferr.n) + ' que responderam à pergunta. Nas vagas, Claude e Gemini contam qualquer citação. Na pesquisa, são o Claude Code e o Gemini Code Assist.' })), 'larga'),
      el('div', { class: 'g2' }, [el('div', { class: 'pilha' }, [blocoPesq('Em que tarefas usam IA', d.tarefas, 'var(--laranja)', 'As principais tarefas da pesquisa.'), blocoPesq('Ferramentas de quem constrói agentes', d.constr, 'var(--amar)', 'Só quem respondeu a esta pergunta, que é um grupo menor.')]),
        el('div', { class: 'pilha' }, [blocoPesq('Que tipo de IA usam', d.uso, 'var(--indigo)', 'Cada pessoa pode marcar mais de uma opção.'), blocoPesq('Quanto confiam na resposta da IA', d.conf, 'var(--rosa)', 'Uma resposta por pessoa.'), blocoPesq('O que fazem antes de usar a resposta', d.antes, 'var(--turq)', '')])]),
      fontePesq('"Desenvolvedores .NET" são as pessoas que marcaram C#. A vaga diz o que a empresa pede, e a pesquisa diz o que a pessoa usa. São medidas diferentes, e por isso aparecem lado a lado e nunca somadas. Não há recorte do Brasil porque só 70 pessoas daqui marcaram C#.')];
  }

  T.ia = () => {
    if (PESQ && E.fonteIA !== 'vagas') return E.fonteIA === 'net' ? pesquisaNet() : pesquisaMundo();
    const n = base.length, sub = 'Leitura por palavras-chave no texto das vagas. "Construir" é criar software que usa IA, como integrar um modelo ou um agente.';
    const topo = cab('O que as vagas pedem sobre IA', sub), abas = abasIA(); if (!n) return [topo, abas, vazio()];
    const m = (k) => (v) => v._ia.has(k), p = (l, f) => (l.length ? pct(l.filter(f).length, l.length) + '%' : '-');
    const brL = base.filter((v) => regiao(v) === 'Brasil'), exL = base.filter((v) => regiao(v) === 'Exterior');
    const num = (k, t, tit) => clica(botao('faixa-b', {}, [el('b', { text: p(base, m(k)) }), t]), 'ia-' + k, tit, 'IA: ' + tit.replace('Vagas que ', ''), m(k));
    const cabeca = (t, c) => el('div', { class: 'it cabeca' + (c[0] === 'Total' ? '' : ' folga') }, [el('h2', { text: t })].concat(c.map((x) => el('span', { text: x }))));
    const linha = (nome, chave, cr, larg, v3, titulo, fn) => clica(el('div', { class: 'it' + (/^ia[qmj]-/.test(chave) ? ' folga' : ''), title: vagasTxt(base.filter(fn).length) }, [el('span', { class: 'nm', text: nome }), el('span', { class: 'tr' }, el('i', { style: 'width:' + larg + '%;background:' + cr })), el('b', { text: v3[0] }), el('span', { text: v3[1] }), el('span', { text: v3[2] })]), chave, titulo, 'IA: ' + nome, fn);
    const nomes = (titulo, lista, cr, nota) => {
      const l = lista.map((k) => [k, base.filter(m(k)).length]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]), max = l.length ? l[0][1] : 1;
      return el('section', { class: 'card' }, [cabeca(titulo, ['Total', 'Brasil', 'Exterior'])].concat(l.map(([k, q]) => linha(k, 'ia-' + k, cr, (80 * q) / max, [p(base, m(k)), p(brL, m(k)), p(exL, m(k))], 'Vagas que citam ' + k, m(k))), el('p', { class: 'nota', text: l.length ? nota : 'Nenhuma citação neste filtro.' })));
    };
    // exigido ou desejável, só com as etiquetas de IA
    const r = L.contarPesos(base), TAGS = ['GitHub Copilot', 'Claude Code', 'LLM', 'RAG', 'Cursor', 'MCP', 'Agentes de IA', 'Azure OpenAI', 'IA Generativa', 'Semantic Kernel'];
    const pes = r.linhas.filter((x) => TAGS.includes(x.nome) && x.e + x.d > 0), mp = Math.max(1, ...pes.map((x) => x.e + x.d));
    // perfis: onde o assunto aparece mais (só grupos com 30 vagas ou mais)
    const perfis = [['Sênior', nivel], ['Pleno', nivel], ['Desenvolvimento', L.tipoDe], ['Liderança', L.tipoDe], ['Arquitetura', L.tipoDe], ['Remoto', L.modeloDe], ['Híbrido', L.modeloDe], ['Presencial', L.modeloDe]].map(([k, f]) => [k, f, base.filter((v) => f(v) === k)]).filter((x) => x[2].length >= 30);
    // o que mais aparece junto: diferença, em pontos, entre as vagas que constroem com IA e as outras
    const con = base.filter(m('construir')), out = base.filter((v) => !v._ia.has('construir')), junto = [];
    if (con.length >= 30 && out.length >= 30) COMP.forEach((g) => g.itens.forEach((i) => { if (i.nome === 'IA / LLM') return; const a = pct(con.filter((v) => v._c.has(i.nome)).length, con.length), b = pct(out.filter((v) => v._c.has(i.nome)).length, out.length); if (a >= 15) junto.push([i.nome, a, b, g.grupo]); }));
    junto.sort((a, b) => (b[1] - b[2]) - (a[1] - a[2]));
    const meses = [...new Set(base.map(L.mesDe))].sort();
    return [topo, abas,
      el('div', { class: 'card faixa' }, [num('cita', 'citam IA', 'Vagas que citam IA'), num('usar', 'citam IA para programar', 'Vagas que citam IA para programar'), num('construir', 'falam em construir com IA', 'Vagas que falam em construir com IA')]),
      empilhada('u-', 'Para que a IA é citada', usoIA, 'IA', USOS),
      el('div', { class: 'g2' }, [el('div', { class: 'pilha' }, [
        nomes('Ferramentas para programar', ['GitHub Copilot', 'Claude', 'Cursor', 'Codex', 'ChatGPT', 'Gemini', 'Windsurf'], 'var(--ceu)', 'Uma vaga pode citar mais de uma. Claude inclui o Claude Code.'),
        card(null, [el('div', { class: 'tit' }, [el('h2', { text: 'IA exigida ou desejável' }), legenda([['Exigido', 'var(--ceu)'], ['Desejável', 'var(--laranja)']])])].concat(pes.map((x) => clica(el('div', { class: 'bar' }, [el('span', { text: x.nome }), el('span', { class: 'tr' }, [el('i', { style: 'width:' + (97 * x.e) / mp + '%;background:var(--ceu)' }), el('i', { style: 'width:' + (97 * x.d) / mp + '%;background:var(--laranja)' })]), el('span', { class: 'vl' }, [br(x.e), el('small', { text: 'e ' + br(x.d) })])]), 'iap-' + x.nome, 'Vagas que citam ' + x.nome, 'Cita: ' + x.nome + ' (com requisitos)', (v) => v.est && (v.tecs || []).includes(x.nome))),
          el('p', { class: 'nota', text: pes.length ? 'Quantidade de vagas, entre as ' + br(r.base) + ' com lista de requisitos.' : 'Nenhuma vaga do filtro separa IA em exigido e desejável.' }))),
        el('section', { class: 'card' }, [cabeca('Citado junto com construir IA', ['Com IA', 'Outras', 'Diferença'])].concat(junto.slice(0, 8).filter((x) => x[1] > x[2]).map(([k, a, b, g]) => linha(k, 'iaj-' + k, corGrupo(g), a, [a + '%', b + '%', '+' + (a - b)], 'Vagas para construir com IA que citam ' + k, (v) => v._ia.has('construir') && v._c.has(k))), el('p', { class: 'nota', text: junto.length ? 'Compara as ' + vagasTxt(con.length) + ' que falam em construir com IA com as outras, em pontos percentuais. Parte da diferença vem de anúncios mais detalhados, que citam mais itens.' : 'O filtro tem poucas vagas para esta comparação.' })))]), el('div', { class: 'pilha' }, [
        nomes('Termos de quem constrói com IA', ['Agentes de IA', 'LLM', 'RAG', 'OpenAI e Azure OpenAI', 'Prompts', 'MCP', 'Busca vetorial', 'Semantic Kernel', 'LangChain', 'Azure AI (Search, Foundry)', 'Machine learning'], 'var(--amar)', 'A conta é sobre todas as vagas do filtro. Alguns termos, como agentes e prompts, também aparecem em vagas que só usam IA para programar.'),
        el('section', { class: 'card' }, [cabeca('Onde a IA aparece mais', ['Citam', 'Programar', 'Construir'])].concat(perfis.map(([k, f, l]) => linha(k, 'iaq-' + k, cor(k), pct(l.filter(m('cita')).length, l.length), [p(l, m('cita')), p(l, m('usar')), p(l, m('construir'))], 'Vagas que citam IA: ' + k, (v) => f(v) === k && v._ia.has('cita'))), el('p', { class: 'nota', text: perfis.length ? 'Percentual dentro de cada grupo. Grupos com menos de 30 vagas não aparecem.' : 'O filtro tem poucas vagas para comparar grupos.' }))),
        el('section', { class: 'card' }, [cabeca('IA mês a mês', ['Citam', 'Programar', 'Construir'])].concat(meses.map((k) => { const l = base.filter((v) => L.mesDe(v) === k); return linha(mesNome(k), 'iam-' + k, 'var(--turq)', pct(l.filter(m('cita')).length, l.length), [p(l, m('cita')), p(l, m('usar')), p(l, m('construir'))], 'Vagas que citam IA, vistas em ' + mesNome(k).toLowerCase(), (v) => L.mesDe(v) === k && v._ia.has('cita')); }), el('p', { class: 'nota', text: 'Ainda são poucos meses para falar em tendência. Diferenças pequenas entre um mês e outro podem ser acaso.' })))])])];
  };

  T.perfil = () => [cab('Como são as vagas', null, 'Mercado / Perfil das vagas')].concat(!base.length ? vazio() : [
    el('div', { class: 'g3' }, [rosca('n-', 'Nível', nivel, (k) => 'Nível: ' + k), rosca('t-', 'Tipo de cargo', L.tipoDe, (k) => 'Tipo de cargo: ' + k), rosca('f-', 'Plataforma', L.plataformaDe, (k) => 'Vagas do ' + k)]),
    empilhada('m-', 'Modelo de trabalho no Brasil e no exterior', L.modeloDe, 'Modelo'), empilhada('x-', 'Nível no Brasil e no exterior', nivel, 'Nível')]);

  T.regioes = () => {
    const topo = cab('Onde estão as vagas', null, 'Mercado / Regiões e empresas'); if (!base.length) return [topo, vazio()];
    const locais = L.contar(base, L.localDe), nome = (k) => (k === 'BR-?' ? 'Brasil sem estado informado' : L.localLegenda(k).nome.replace(/ \([A-Z]{2}\)/g, ''));
    const emp = base.filter(L.empresaDe), semE = base.length - emp.length;
    return [topo,
      card(null, [el('div', { class: 'tit' }, [el('h2', { text: 'Locais com mais vagas' }), legenda(['Brasil', 'Exterior'])])].concat(barras((E.locais ? locais : locais.slice(0, 8)).map((d) => {
        const vs = base.filter((v) => L.localDe(v) === d.k), c = (f) => vs.filter(f).length;
        return { k: 'l-' + d.k, nome: nome(d.k), n: d.n, p: pct(d.n, base.length), cor: cor(regiao(vs[0])), titulo: 'Vagas: ' + nome(d.k), rotulo: 'Local: ' + nome(d.k), fn: (v) => L.localDe(v) === d.k,
          dica: c((v) => L.remotoDe(v) === 'Remoto') + ' remotas, ' + c((v) => L.remotoDe(v) === 'Não remoto') + ' híbridas ou presenciais, ' + c((v) => L.remotoDe(v) === NAO) + ' sem modelo informado. ' + c((v) => L.faixaSalarioDe(v) !== NAO) + ' com salário.' };
      })), locais.length > 8 && botao('texto mostrar', { id: 'mais-loc', text: E.locais ? 'Mostrar só os 8 primeiros' : 'Mostrar todos (' + locais.length + ')', onclick: () => { E.locais = !E.locais; desenhaTela(); $('mais-loc').focus(); } })), 'larga'),
      el('div', { class: 'g2' }, [rosca('r-', 'Brasil e exterior', regiao, (k) => 'Vagas: ' + k),
        card(null, [el('div', { class: 'tit' }, [el('h2', { text: 'Empresas que mais publicam' }), legenda([['Direta', 'var(--indigo)'], ['Intermediária', 'var(--laranja)']])])].concat(barras(L.contar(emp, L.empresaDe).slice(0, 10).map((d) => ({ k: 'e-' + d.k, nome: d.k + (L.ehIntermediaria(d.k) ? ' (intermediária)' : ''), n: d.n, cor: L.ehIntermediaria(d.k) ? 'var(--laranja)' : 'var(--indigo)', titulo: 'Vagas de ' + d.k, rotulo: 'Empresa: ' + d.k, fn: (v) => L.empresaDe(v) === d.k })))).concat(
          el('p', { class: 'nota', text: 'Intermediária: a empresa final da vaga pode ser outra.' + (semE ? ' ' + vagasTxt(semE) + ' sem empresa informada ' + (semE === 1 ? 'fica' : 'ficam') + ' fora desta lista.' : '') })))])];
  };

  const MOEDA = { USD: ['Dólar americano', 'US$ '], GBP: ['Libra', '£ '], EUR: ['Euro', '€ '], CAD: ['Dólar canadense', 'C$ '], BRL: ['Real', 'R$ '] };
  const PER = { anual: 'por ano', mensal: 'por mês', hora: 'por hora' };
  T.salarios = () => {
    const l = L.salarioPorMoeda(base), n = l.reduce((a, r) => a + r.n, 0), nomeM = (m) => (MOEDA[m] || [((s) => s.charAt(0).toUpperCase() + s.slice(1))(L.MOEDAS_NOME[m] || m)])[0], per = (r) => PER[r.periodo] || r.periodo;
    const topo = cab('Quanto as vagas dizem pagar', (n ? 'Só ' + br(n) + ' das ' + vagasTxt(base.length) + ' informam salário.' : 'Nenhuma vaga do filtro informa salário.') + ' Os valores não são convertidos entre moedas.', 'Mercado / Salários');
    if (!n) return [topo, vazio()];
    const val = (x, r) => ((MOEDA[r.moeda] || [0, r.moeda + ' '])[1]) + (r.periodo === 'anual' ? (x / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : x.toLocaleString('pt-BR', { maximumFractionDigits: 2 }));
    const abre = (e, r) => clica(e, 's-' + r.moeda + r.periodo, 'Salário em ' + nomeM(r.moeda).toLowerCase() + ', ' + per(r), 'Salário: ' + nomeM(r.moeda) + ' ' + per(r), (v) => (v.salario_min != null || v.salario_max != null) && String(v.salario_moeda || '?').toUpperCase() === r.moeda && (L.sem(v.salario_periodo) || '?') === r.periodo);
    const cards = l.filter((r) => r.periodo === 'anual' && r.moeda !== 'BRL' && r.n >= 10).slice(0, 4), real = l.find((r) => r.moeda === 'BRL' && r.periodo === 'mensal'), resto = l.filter((r) => !cards.includes(r));
    const num = (x) => x.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
    return [topo, cards.length > 0 && el('div', { class: 'g4' }, cards.map((r) => abre(card(nomeM(r.moeda), [el('p', { text: per(r) }), el('b', { class: 'num', text: val(r.mediana, r) }), el('p', { text: 'mediana de ' + vagasTxt(r.n) }), el('div', { class: 'fx' }, [el('i', { style: 'left:' + (100 * r.min) / r.max + '%;background:' + cor(r.moeda) }), el('u', { style: 'left:' + (100 * r.mediana) / r.max + '%' })]), el('div', { class: 'pontas' }, [el('span', { text: 'mínimo\n' + val(r.min, r) }), el('span', { text: 'máximo\n' + val(r.max, r) })])], 'sal'), r))),
      real && abre(card('Brasil', [el('b', { class: 'num', text: val(real.mediana, real) + ' por mês' }), el('p', { text: 'Mediana de ' + vagasTxt(real.n) + '.' + (real.n < 30 ? ' É pouco para uma média confiável.' : '') })], 'sal larga'), real),
      resto.length > 0 && card(cards.length ? 'Outros períodos' : 'Por moeda e período', [el('div', { class: 'rola' }, el('table', {}, [el('thead', {}, el('tr', {}, ['Moeda e período', 'Vagas', 'Mínimo', 'Mediana', 'Máximo'].map((t) => el('th', { scope: 'col', text: t })))), el('tbody', {}, resto.map((r) => { const tr = el('tr', { class: r.n < 10 ? 'pouco' : '' }, [nomeM(r.moeda) + ' ' + per(r), br(r.n), num(r.min), num(r.mediana), num(r.max)].map((t) => el('td', { text: t }))); return r === real ? tr : abre(tr, r); }))])),
        el('p', { class: 'nota', text: 'Linhas apagadas têm menos de 10 vagas e servem só como indicação. A mediana usa o meio de cada faixa informada.' })], 'larga')];
  };

  T.tendencias = () => [cab('Quando as vagas apareceram')].concat(!base.length ? vazio() : el('div', { class: 'g2' }, [
    card('Vagas por mês', [colunas('d-', L.contar(base, L.mesDe).sort((a, b) => (a.k < b.k ? -1 : 1)).map((d) => ({ nome: mesNome(d.k), n: d.n, titulo: 'Vagas vistas em ' + mesNome(d.k).toLowerCase(), fn: (v) => L.mesDe(v) === d.k }))), el('p', { class: 'nota', text: 'A coleta começou em 14/11. O número também depende de quantas buscas foram feitas.' })]),
    card('Idade das vagas', [colunas('i-', L.IDADES.map((k) => ({ nome: k, n: base.filter((v) => v._idade.faixa === k).length, cor: cor(k), titulo: 'Idade: ' + k.toLowerCase(), fn: (v) => v._idade.faixa === k }))), el('p', { class: 'nota', text: 'De 150 vagas reabertas em 25/12, já estavam fechadas 22% até 14 dias, 48% de 15 a 30 e 68% acima de 30.' })])]));

  // ---------- vagas ----------
  const ORDENS = [['recente', 'Mais recentes'], ['idade', 'Idade da vaga'], ['titulo', 'Título'], ['empresa', 'Empresa'], ['local', 'Local'], ['salario', 'Salário em reais'], ['nivel', 'Nível'], ['modelo', 'Modelo'], ['tipo', 'Tipo de cargo'], ['plataforma', 'Plataforma'], ['nota', 'Nota da descrição']];
  const VAL = { recente: (v) => v.data_vista, idade: (v) => v._idade.d, titulo: (v) => L.sem(v.titulo), empresa: (v) => L.sem(L.empresaDe(v)) || null, local: (v) => L.sem(regiao(v) + local(v)), salario: L.salarioMensalBRL, nivel, modelo: L.modeloDe, tipo: L.tipoDe, plataforma: L.plataformaDe, nota: (v) => v.q };
  const NATURAL = { recente: -1, salario: -1 };
  function ordenar(l) {
    const f = VAL[E.ordem], d = (NATURAL[E.ordem] || 1) * E.dir;
    return l.map((v) => [f(v), v]).sort((a, b) => { if (a[0] == null || b[0] == null) return (a[0] == null) - (b[0] == null); return (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0) * d || b[1].id - a[1].id; }).map((x) => x[1]);
  }
  const local = (v) => { const k = L.localDe(v); return v.cidade && regiao(v) === 'Brasil' ? v.cidade : k === 'BR-?' ? 'Brasil' : L.localLegenda(k).nome.replace(/ \([A-Z]{2}\)/g, ''); };
  const haDias = (v) => { const i = v._idade; return i.d == null ? 'sem data' : i.d === 0 && i.tipo === 'dia' ? 'hoje' : 'há ' + (i.tipo === 'min' ? 'pelo menos ' : i.tipo === 'aprox' ? 'cerca de ' : '') + i.d + (i.d === 1 ? ' dia' : ' dias'); };
  const tecsDe = (v) => (v.tecs || []).filter((t) => t !== '.NET').sort((a, b) => ((v.pw || {})[b] === 'e') - ((v.pw || {})[a] === 'e') || FREQ.get(b) - FREQ.get(a)).slice(0, 4).map((t) => TEC[t] || t);
  const linkDe = (v) => { const u = v.link || (v.linkedin_id ? 'https://www.linkedin.com/jobs/view/' + v.linkedin_id + '/' : ''); return /^https?:\/\//.test(u) ? u : ''; };
  const cartaoVaga = (v, cls, abrir) => botao('vaga ' + cls + (E.vaga === v ? ' sel' : ''), { 'data-v': v.id, onclick: abrir }, [el('div', { class: 't' }, [el('h3', { text: v.titulo }), el('span', { text: haDias(v) })]),
    el('p', {}, [[L.empresaDe(v) || 'Empresa não informada', local(v), L.modeloDe(v) !== NAO && L.modeloDe(v), nivel(v) !== NAO && nivel(v)].filter(Boolean).join(', '), L.fechadaDe(v) && el('span', { class: 'fechada', text: ' · Fechada' }), LOCAL && v.status !== 'triada' && ' · ' + situacao(v)]), cls === 'card' && el('div', { class: 'tags' }, tecsDe(v).map((t) => el('span', { text: t })))]);
  const LARGA = matchMedia('(min-width:1200px)');
  T.vagas = () => {
    const l = ordenar(citadas()); let t;
    if (LARGA.matches && !E.vaga && !E.fechouVaga) E.vaga = l[0] || null;
    const busca = el('input', { id: 'busca', type: 'search', placeholder: 'Cargo, empresa ou descrição', 'aria-label': 'Buscar vagas', value: F.q, oninput: () => { clearTimeout(t); t = setTimeout(() => { if (F.q === busca.value) return; F.q = busca.value; const p = busca.selectionStart; mudou(); const b = $('busca'); if (b) { b.focus(); b.setSelectionRange(p, p); } }, 250); } });
    const ord = el('select', { 'aria-label': 'Ordenar por', id: 'ordem', oninput: () => { E.ordem = ord.value; E.dir = 1; E.mostra = 30; desenhaTela(); $('ordem').focus(); } }, ORDENS.map((o) => el('option', { value: o[0], text: 'Ordenar por: ' + o[1] }))); ord.value = E.ordem;
    return [el('h1', { text: 'Encontrar uma vaga' }), el('div', { class: 'busca' }, [busca, ord, botao('botao', { id: 'inverte', text: 'Inverter ordem', 'aria-pressed': E.dir < 0, onclick: () => { E.dir = -E.dir; desenhaTela(); $('inverte').focus(); } }), botao('botao', { text: 'Exportar CSV', onclick: () => exportar(l) })]),
      !l.length ? vazio() : el('div', {}, l.slice(0, E.mostra).map((v) => cartaoVaga(v, 'card', () => { E.vaga = v; E.fechouVaga = false; marcaVaga(); desenhaPainel(true); }))),
      l.length > E.mostra && botao('botao', { text: 'Mostrar mais (' + br(l.length - E.mostra) + ')', onclick: () => { const i = E.mostra; E.mostra += 30; desenhaTela(); C.querySelectorAll('.vaga')[i].focus(); } })];
  };
  const marcaVaga = () => C.querySelectorAll('.vaga').forEach((e) => e.classList.toggle('sel', !!E.vaga && +e.dataset.v === E.vaga.id));
  function exportar(l) {
    const a = el('a', { href: URL.createObjectURL(new Blob(['\ufeff' + L.csv(l, !LOCAL)], { type: 'text/csv;charset=utf-8' })), download: 'vagas-filtradas.csv' });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  T.sobre = () => {
    const c = (f) => base.filter(f).length, dias = base.map((v) => L.diasAbertas(v, REF)).filter((d) => d != null), t = base.length, mes = REF.slice(0, 7);
    const linhas = [[br(t), 'vagas no filtro atual, de ' + br(VAGAS.length) + ' no painel'], [br(c((v) => L.mesDe(v) === mes)), 'vistas em ' + mesNome(mes).toLowerCase()], [br(c((v) => L.faixaSalarioDe(v) !== NAO)), 'com salário informado'],
      [br(c((v) => v._idade.faixa === L.IDADES[0] && !L.fechadaDe(v))), 'com até 14 dias e sem aviso de fechada'], [br(dias.length), 'com data de publicação']].concat(dias.length >= 10 ? [[Math.round(L.mediana(dias)) + ' dias', 'é a mediana de tempo no ar, entre as que têm data de publicação']] : [],
      [[['A', 'B', 'C'].map((q) => q + ' ' + br(c((v) => L.qualidadeDe(v) === q))).join(', '), 'na nota da descrição'], [br(window.VAGAS.length - VAGAS.length), 'repetidas em outra plataforma, fora de todas as contas']], LOCAL ? L.ETAPAS.map((e) => [br(VAGAS.filter((v) => v.status === e[0]).length), 'com a situação ' + e[1].toLowerCase() + ', em todo o banco']) : []);
    return [cab('Sobre os dados', 'Dados atualizados em ' + window.GERADO_EM + '.'),
      card('Números de controle', el('div', { class: 'rola' }, el('table', {}, el('tbody', {}, linhas.map((x) => el('tr', {}, [el('td', { style: 'text-align:left', text: x[1] }), el('td', {}, el('b', { text: x[0] }))]))))), 'larga'),
      card('O que é bom saber', el('ul', { class: 'sub', style: 'padding-left:20px' }, ['O painel só tem vagas .NET, escolhidas pelo título.', 'O texto de cada vaga é lido por palavras-chave. Citar um item não significa que ele seja obrigatório.', 'Poucas vagas informam salário, e em moedas diferentes.',
        'A idade é exata quando a vaga tem data de publicação. "Cerca de" é aproximada e "pelo menos" é o mínimo conhecido.', '"Fechada" é o que a página mostrava na última leitura. Sem esse aviso, a vaga ainda pode ter fechado depois.',
        'Nota da descrição: A tem requisitos, peso e data. B tem requisitos, mas falta peso ou data. C não tem parte de requisitos ou não cita tecnologia.', '"IA para programar" conta as vagas que citam ferramentas como Copilot, Cursor e Claude Code. O item "IA / LLM" é mais amplo e conta qualquer citação de IA.'].map((x) => el('li', { style: 'margin-bottom:8px', text: x }))), 'larga')];
  };

  // ---------- painel da direita ----------
  function detalhe(v) {
    const fech = L.fechadaDe(v), i = v._idade, outras = window.VAGAS.filter((d) => d.duplicata_de === v.id).map(L.plataformaDe), sal = L.salarioTxt(v);
    const cand = !v.ca ? 'Sem aviso de fechada' : (v.ca === 'aberta' ? 'Aberta' : v.ca === 'nao_aceita_agora' ? 'Não aceitava candidaturas' : 'Fechada') + ' em ' + dBR(v.cd);
    const pares = [['Nível', nivel(v)], ['Modelo', L.modeloDe(v)], ['Tipo de cargo', L.tipoDe(v)], ['Plataforma', L.plataformaDe(v) + (outras.length ? ' e ' + outras.join(', ') : '')], ['Salário', sal || NAO], [i.tipo === 'min' ? 'No ar' : 'Publicada', haDias(v)], ['Vista por último', dBR(v.uv || v.data_vista)], ['Candidatura', el('span', { class: fech ? 'fechada' : '', text: cand })], ['Nota da descrição', v.q || 'Sem nota']].concat(LOCAL ? [['Situação', situacao(v)]] : []);
    const nota = (t, x) => LOCAL && x && String(x).trim() && [el('h3', { text: t }), el('p', { class: 'anotacao', text: x })];
    const cit = [...v._c], u = linkDe(v);
    return [el('dl', {}, pares.flatMap(([a, b]) => [el('dt', { text: a }), el('dd', {}, b)])), u && el('a', { class: 'botao forte', href: u, target: '_blank', rel: 'noopener noreferrer', text: 'Ver vaga original' }), ...(nota('Motivo', v.motivo) || []), ...(nota('Observação', v.obs) || []),
      cit.length > 0 && el('h3', { text: 'O que ela cita' }), cit.length > 0 && el('div', { class: 'tags' }, cit.map((t) => el('span', { text: t }))), el('h3', { text: 'Descrição da vaga' }), el('div', { class: 'desc', text: v.descricao || 'Sem descrição.' })].filter(Boolean);
  }
  let rolagem = 0;
  function desenhaPainel(foco) {
    const P = $('painel'), p = E.painel, v = E.vaga, aberto = !!(v || p);
    P.hidden = !aberto; document.body.classList.toggle('com-painel', aberto);
    if (!aberto) return;
    $('painel-voltar').hidden = !(v && p); $('painel-pe').replaceChildren();
    if (v) {
      $('painel-titulo').textContent = v.titulo; $('painel-sub').textContent = [L.empresaDe(v) || 'Empresa não informada', local(v)].join(', ');
      $('painel-corpo').replaceChildren(...detalhe(v)); $('painel-corpo').scrollTop = 0;
    } else {
      const l = base.filter(p.fn).sort((a, b) => (b.data_vista || '').localeCompare(a.data_vista || '') || b.id - a.id);
      $('painel-titulo').textContent = p.titulo; $('painel-sub').textContent = vagasTxt(l.length);
      $('painel-corpo').replaceChildren(...[p.dica && el('p', { class: 'dica', text: p.dica })].filter(Boolean), ...l.slice(0, E.listaMostra).map((x) => cartaoVaga(x, '', () => { rolagem = $('painel-corpo').scrollTop; E.vaga = x; desenhaPainel(true); })),
        ...(l.length > E.listaMostra ? [botao('texto mostrar', { text: 'Mostrar mais (' + br(l.length - E.listaMostra) + ')', onclick: () => { const i = E.listaMostra, y = $('painel-corpo').scrollTop; E.listaMostra += 30; desenhaPainel(); $('painel-corpo').scrollTop = y; $('painel-corpo').querySelectorAll('.vaga')[i].focus({ preventScroll: true }); } })] : []));
      $('painel-corpo').scrollTop = 0;
      $('painel-pe').append(botao('botao forte', { text: 'Ver todas em Vagas', onclick: () => { E.cita = { rotulo: p.rotulo, fn: p.fn }; E.fechouVaga = false; ir('vagas'); } }));
    }
    if (foco) $(v && p ? 'painel-voltar' : 'painel-fechar').focus({ preventScroll: true });
  }
  function fecharPainel() {
    const k = E.sel, v = E.vaga, lista = E.painel; E.painel = null; E.vaga = null; E.sel = ''; if (E.rota === 'vagas') E.fechouVaga = true;
    marca(); marcaVaga(); desenhaPainel();
    const alvo = lista ? [...C.querySelectorAll('[data-k]')].find((e) => e.dataset.k === k) : v && C.querySelector('[data-v="' + v.id + '"]'); if (alvo) alvo.focus({ preventScroll: true });
  }
  $('painel-fechar').append(icone('x')); $('painel-voltar').append(icone('volta'));
  $('painel-fechar').onclick = fecharPainel;
  $('painel-voltar').onclick = () => { E.vaga = null; desenhaPainel(true); $('painel-corpo').scrollTop = rolagem; };

  // ---------- menu e rotas ----------
  const ROTAS = { visao: 'Visão geral', exigido: 'Exigido ou desejável', ia: 'Inteligência artificial', perfil: 'Perfil das vagas', regioes: 'Regiões e empresas', salarios: 'Salários', tendencias: 'Tendências', vagas: 'Vagas', sobre: 'Sobre os dados' };
  const item = (r, cls) => el('a', { class: 'm ' + (cls || ''), href: '#' + r, 'data-r': r, title: ROTAS[r] }, [icone(r), el('span', { text: ROTAS[r] })]);
  const filhos = el('div', { class: 'filhos' }, ['perfil', 'regioes', 'salarios'].map((r) => item(r, 'filho')));
  const grupo = botao('m grupo', { 'aria-expanded': true, onclick: () => { filhos.hidden = !filhos.hidden; grupo.setAttribute('aria-expanded', !filhos.hidden); } }, [icone('mercado'), el('span', { text: 'Mercado' }), icone('seta', 'seta')]);
  $('menu-itens').append(item('visao'), item('exigido'), item('ia'), grupo, filhos, item('tendencias'), item('vagas'));
  const bRec = $('recolher'); bRec.append(icone('recolher'));
  bRec.onclick = () => { const s = !document.body.classList.contains('recolhido'); recolher(s); memoria.gravar('menu', s ? 'recolhido' : 'aberto'); };
  if (window.__demo) $('menu-pe').append(el('p', { class: 'demo', text: 'Dados de exemplo' }));
  $('menu-pe').append(item('sobre'));
  function recolher(s) { document.body.classList.toggle('recolhido', s); bRec.title = s ? 'Abrir menu' : 'Recolher menu'; bRec.setAttribute('aria-label', bRec.title); bRec.setAttribute('aria-expanded', !s); }
  // Sem escolha guardada: aberto em tela larga, recolhido em janela estreita. A escolha da pessoa vale em qualquer largura.
  const ESTREITA = matchMedia('(max-width:1100px)'), inicial = () => { const m = memoria.ler('menu'); recolher(m ? m === 'recolhido' : ESTREITA.matches); };
  inicial(); ESTREITA.addEventListener('change', inicial);
  $('abre-menu').append(icone('menu'));
  const menuCel = (s) => { document.body.classList.toggle('menu-aberto', s); $('fundo-menu').hidden = !s; $('abre-menu').setAttribute('aria-expanded', s); };
  $('abre-menu').onclick = () => { menuCel(true); $('menu').querySelector('a').focus(); }; $('fundo-menu').onclick = () => menuCel(false);
  const ir = (r) => { if (location.hash === '#' + r) rota(); else location.hash = r; };
  function rota() {
    const h = location.hash.slice(1); if (h === 'conteudo') return;
    const r = T[h] ? h : 'visao', antes = E.rota;
    E.rota = r; E.painel = null; E.vaga = null; E.sel = ''; E.mostra = 30; E.fechouVaga = false; if (antes === 'vagas' && r !== 'vagas') E.cita = null;
    document.querySelectorAll('#menu a').forEach((a) => (a.dataset.r === r ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    if (filhos.querySelector('[aria-current]') && filhos.hidden) grupo.click();
    document.body.classList.toggle('tela-vagas', r === 'vagas'); document.title = (r === 'visao' ? '' : ROTAS[r] + ' · ') + 'Mercado .NET';
    menuCel(false); desenha(); scrollTo(0, 0); if (antes) C.focus({ preventScroll: true });
  }
  function desenhaTela() { C.replaceChildren(...[].concat(T[E.rota]()).filter(Boolean)); }
  function desenha() { desenhaFiltros(); desenhaTela(); desenhaPainel(); }
  document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (document.body.classList.contains('menu-aberto')) { menuCel(false); $('abre-menu').focus(); } else if (!$('painel').hidden) (E.vaga && E.painel) ? $('painel-voltar').click() : fecharPainel(); });
  addEventListener('scroll', () => document.body.classList.toggle('rolou', scrollY > 8), { passive: true });
  const mede = () => document.documentElement.style.setProperty('--filtros-a', $('filtros').offsetHeight + 'px'), obs = new ResizeObserver(mede); obs.observe($('filtros'));
  matchMedia('(max-width:720px)').addEventListener('change', desenhaFiltros);
  addEventListener('hashchange', rota);
  base = filtrar(); rota();
})();
