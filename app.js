(function () {
  'use strict';
  const L = window.VagasLogic;
  const $ = (id) => document.getElementById(id);
  const PUBLICO = window.PUBLICO === true;   // versão do site (publicar-painel.py): sem status, motivo, observação e descartadas
  if (PUBLICO) document.body.classList.add('publico');
  const VAGAS_TODAS = window.VAGAS || [];
  // Duplicatas entre plataformas (mesma empresa+título já contada) ficam fora de todas as contagens.
  const VAGAS = VAGAS_TODAS.filter((v) => !v.duplicata_de);
  const N_DUP = VAGAS_TODAS.length - VAGAS.length;
  // Conceitos e rótulos vêm do perfil no banco (data.js / data.exemplo.js); sem eles o bloco fica vazio, mas a página abre.
  L.configurarVocab(window.NIVEIS, window.TIPOS_CARGO);   // níveis e tipos de cargo do perfil (banco)
  const COMP = L.compilar(window.CONCEITOS || []);
  if (window.PERFIL && window.PERFIL.rotulo_conceitos) $('pedem-titulo').textContent = window.PERFIL.rotulo_conceitos;
  L.marcar(VAGAS, COMP);
  // Pais/filhos de etiqueta (SQL e SQL Server...) e grupo de cada etiqueta, calculados pelos dados (tabela "Exigido x desejável").
  const TODAS_TECS = [...new Set(VAGAS.reduce((a, v) => a.concat(v.tecs || []), []))];
  const PAIS = L.paisFilhos(TODAS_TECS);
  const GRUPO_TEC = new Map(TODAS_TECS.map((t) => [t, L.grupoDaTec(t, COMP)]));
  const PES = { grupo: '', todas: false, col: 'e', dir: -1 };   // col/dir: ordenação pelo cabeçalho (padrão: mais vagas exigindo primeiro)
  const paisSemRotulo = [...PAIS.keys()].filter((p) => L.PAIS_GENERICOS.indexOf(p) < 0);
  if (paisSemRotulo.length && window.console) console.warn('Etiquetas-pai sem rótulo "(menção genérica)" (só tooltip de sobreposição):', paisSemRotulo.join(', '));

  function el(tag, attrs, kids) {
    const e = document.createElement(tag);
    Object.keys(attrs || {}).forEach((k) => {
      if (k === 'text') e.textContent = attrs[k];
      else if (k === 'class') e.className = attrs[k];
      else if (k.indexOf('on') === 0) e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach((c) => e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c));
    return e;
  }
  const limpa = (n) => { while (n.firstChild) n.removeChild(n.firstChild); };
  const linkDe = (v) => v.link || (v.linkedin_id ? 'https://www.linkedin.com/jobs/view/' + v.linkedin_id + '/' : '');

  const F = { q: '', status: 'ativas', plataforma: '', salario: '', idade: '', candidatura: '', nivel: '', abrangencia: '', remoto: '', modelo: '', tipo: '', origem: '', qualidade: '', conceito: '', obs: false };
  let ordem = { col: 'data_vista', dir: -1 };

  // Data de referência de "Dias abertas": dia da exportação (GERADO_EM); se não for válida, hoje.
  const REF = (function () {
    const g = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(window.GERADO_EM || ''), h = new Date();
    return g ? g[3] + '-' + g[2] + '-' + g[1] : h.getFullYear() + '-' + String(h.getMonth() + 1).padStart(2, '0') + '-' + String(h.getDate()).padStart(2, '0');
  })();
  const diasDe = (v) => L.diasAbertas(v, REF);
  VAGAS.forEach((v) => { v._idade = L.idadeDe(v, REF); });
  const dBR = (s) => String(s || '').split('-').reverse().join('/');
  const idadeDica = (v) => (v._idade.d == null ? 'Sem data' : (v._idade.tipo === 'min' ? 'Pelo menos ' : v._idade.tipo === 'aprox' ? 'Cerca de ' : '') + v._idade.d + ' dias, contados até ' + dBR(REF) +
    ' (' + (v.po || 'data de publicação') + '; desde ' + dBR(v.pb || v.publicada_em || v.data_vista) + ')') + '. Faixa: ' + v._idade.faixa;
  const candDica = (v) => (v.ca === 'aberta' ? 'Aceitava candidatura' : v.ca === 'nao_aceita_agora' ? 'A página dizia "Não aceita candidaturas agora"' : 'A página dizia "Não aceita mais candidaturas"') + ' em ' + dBR(v.cd);
  const idadeTag = (v) => el('span', { class: 'idd idd-' + L.IDADES.indexOf(v._idade.faixa), title: idadeDica(v), text: v._idade.txt });
  const tituloCel = (v) => el('td', {}, [v.titulo + (L.temObs(v) ? ' ⚑' : '')].concat(L.fechadaDe(v) ? [el('span', { class: 'st st-fechada', title: candDica(v), text: 'fechada' })] : []));
  const cel = (rotulo, e) => { e.setAttribute('data-l', rotulo); return e; };   // rótulo do campo quando a linha vira cartão

  $('gerado').textContent = window.GERADO_EM && window.GERADO_EM !== 'exemplo' ? 'dados atualizados em ' + window.GERADO_EM : '';
  if (window.__demo) $('demo').hidden = false;

  function preencheSelect(id, rotulo, valores, extra) {
    const s = $(id); limpa(s);
    (extra || [['', rotulo]]).concat(valores.map((v) => [v, v])).forEach((p) => s.appendChild(el('option', { value: p[0], text: p[1] })));
  }
  const unicos = (fn) => [...new Set(VAGAS.map(fn))].sort();
  preencheSelect('f-status', '', L.ETAPAS.map((e) => e[0]), [['ativas', 'Ativas (sem descartadas)'], ['todas', 'Todas']]);
  [...$('f-status').options].forEach((o) => { const e = L.ETAPAS.find((x) => x[0] === o.value); if (e) o.textContent = e[1]; });
  preencheSelect('f-nivel', 'Nível: todos', unicos(L.nivelDe));
  preencheSelect('f-abrangencia', 'Local: todos', unicos(L.abrangenciaDe));
  preencheSelect('f-remoto', 'Remoto ou não: todos', unicos(L.remotoDe));
  preencheSelect('f-modelo', 'Modelo: todos', unicos(L.modeloDe));
  preencheSelect('f-tipo', 'Tipo: todos', unicos(L.tipoDe));
  preencheSelect('f-plataforma', 'Plataforma: todas', unicos(L.plataformaDe));
  preencheSelect('f-salario', 'Salário: todas as faixas', L.FAIXAS.filter((f) => VAGAS.some((v) => L.faixaSalarioDe(v) === f)));
  preencheSelect('f-idade', 'Idade: todas', L.IDADES);
  preencheSelect('f-candidatura', 'Candidatura: todas', L.CANDIDATURAS);
  preencheSelect('f-origem', 'Registro: todos', unicos((v) => v.origem || '?'));
  preencheSelect('f-qualidade', 'Nota: todas', ['A', 'B', 'C', 'Sem nota'].filter((q) => VAGAS.some((v) => L.qualidadeDe(v) === q)), [['', 'Nota: todas']]);
  [...$('f-qualidade').options].forEach((o) => { if (o.value) o.title = 'A: seção de requisitos, peso e data. B: tem seção, falta peso ou data. C: sem seção de requisitos ou sem tecnologia.'; });

  function sincroniza() {
    F.q = $('q').value; F.status = $('f-status').value; F.nivel = $('f-nivel').value; F.modelo = $('f-modelo').value;
    F.abrangencia = $('f-abrangencia').value; F.remoto = $('f-remoto').value;
    F.tipo = $('f-tipo').value; F.origem = $('f-origem').value; F.plataforma = $('f-plataforma').value; F.salario = $('f-salario').value; F.idade = $('f-idade').value; F.candidatura = $('f-candidatura').value; F.qualidade = $('f-qualidade').value; F.obs = $('f-obs').checked;
    desenha();
  }
  ['q', 'f-status', 'f-nivel', 'f-abrangencia', 'f-remoto', 'f-modelo', 'f-tipo', 'f-plataforma', 'f-salario', 'f-idade', 'f-candidatura', 'f-origem', 'f-qualidade', 'f-obs'].forEach((id) => $(id).addEventListener('input', sincroniza));
  $('limpar').addEventListener('click', () => {
    $('q').value = ''; $('f-status').value = 'ativas'; ['f-nivel', 'f-abrangencia', 'f-remoto', 'f-modelo', 'f-tipo', 'f-plataforma', 'f-salario', 'f-idade', 'f-candidatura', 'f-origem', 'f-qualidade'].forEach((i) => { $(i).value = ''; });
    $('f-obs').checked = false; F.conceito = ''; sincroniza();
  });
  $('conceito-ativo').addEventListener('click', () => { F.conceito = ''; desenha(); });
  $('fechar').addEventListener('click', () => { $('detalhe').hidden = true; });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('detalhe').hidden) $('detalhe').hidden = true; else $('lista').hidden = true;
  });
  $('exportar').addEventListener('click', () => {
    const blob = new Blob(['﻿' + L.csv(L.filtrar(VAGAS, F), PUBLICO)], { type: 'text/csv;charset=utf-8' });
    const a = el('a', { href: URL.createObjectURL(blob), download: 'vagas-filtradas.csv' });
    document.body.appendChild(a); a.click(); a.remove();
  });

  const PAL = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#f97316', '#14b8a6'];
  function cor(host, i) { host.style.setProperty('--c', PAL[i % PAL.length]); }

  function barras(host, dados, opts) {
    limpa(host);
    const max = Math.max.apply(null, dados.map((d) => d.n).concat([1]));
    dados.forEach((d) => {
      const on = opts && opts.ativo && opts.ativo === d.k;
      const linha = el('div', { class: 'barra' + (on ? ' on' : ''), title: d.tip || d.k }, [
        el('span', { class: 'nm', text: d.nome || d.k }),
        el('span', { class: 'tr' }, [el('span', { class: 'pr', style: 'display:block;width:' + Math.round((100 * d.n) / max) + '%' })]),
        d.cols ? el('span', { class: 'vl multi' }, d.cols.map((t) => el('span', { text: t }))) : el('span', { class: 'vl', text: d.rot || String(d.n) })
      ]);
      if (opts && opts.click) linha.addEventListener('click', () => opts.click(d.k, d.tip));
      host.appendChild(linha);
    });
  }

  function desenha() {
    const lista = L.filtrar(VAGAS, F);
    // KPIs
    const k = $('kpis'); limpa(k);
    const mg = /^(\d{2})\/(\d{2})\/(\d{4}) \d{2}:\d{2}$/.exec(window.GERADO_EM || '');
    const d0 = new Date();
    // mês de referência = mês da exportação (GERADO_EM); se não for válido, usa o relógio
    const hoje = mg ? mg[3] + '-' + mg[2] : d0.getFullYear() + '-' + String(d0.getMonth() + 1).padStart(2, '0');
    [[VAGAS.length, PUBLICO ? 'vagas no painel' : 'vagas no banco'], [lista.length, 'no filtro atual'],
     [VAGAS.filter((v) => v.status === 'interessa').length, 'interessa', 'priv'],
     [VAGAS.filter((v) => v.status === 'candidatei').length, 'candidatei', 'priv'],
     [VAGAS.filter((v) => L.mesDe(v) === hoje).length, PUBLICO ? 'vistas neste mês (o gráfico "Por mês" segue os filtros)' : 'vistas neste mês (inclui descartadas; o gráfico "Por mês" segue os filtros)'],
     [VAGAS.filter(L.temObs).length, 'com observação', 'priv'],
     [VAGAS.filter((v) => L.faixaSalarioDe(v) !== 'Não informado').length, 'com salário informado'],
     [N_DUP, 'duplicatas entre plataformas (ocultas)'],
     [['A', 'B', 'C'].map((q) => q + ' ' + lista.filter((v) => L.qualidadeDe(v) === q).length).join(' · '), 'nota de qualidade da descrição (A, B, C) no filtro atual'],
     [lista.filter((v) => v._idade.faixa === L.IDADES[0] && !L.fechadaDe(v)).length, 'até 14 dias e sem aviso de fechada (no filtro atual)'],
     [lista.filter((v) => diasDe(v) != null).length + ' de ' + lista.length, 'com data de publicação (no filtro atual)']]
      .concat((function () {
        const ds = lista.map(diasDe).filter((x) => x != null);
        return ds.length >= 10 ? [[Math.round(L.mediana(ds)) + ' dias', 'mediana de dias abertas (n=' + ds.length + ')']] : [];   // n<10: não mostra, como no salário
      })()).filter((p) => !(PUBLICO && p[2] === 'priv')).forEach((p) =>
      k.appendChild(el('div', { class: 'kpi', style: '--c:' + PAL[(k.children.length * 2) % PAL.length] }, [el('b', { class: String(p[0]).length > 12 ? 'peq' : '', text: String(p[0]) }), el('span', { text: p[1] })])));
    // Funil
    const fu = $('funil'); limpa(fu);
    L.contarEtapas(VAGAS).forEach((e) => {
      const d = el('div', { class: 'etapa e-' + e.chave + (F.status === e.chave ? ' on' : '') }, [el('b', { text: String(e.n) }), el('span', { text: e.k })]);
      d.addEventListener('click', () => { F.status = F.status === e.chave ? 'ativas' : e.chave; $('f-status').value = F.status; desenha(); });
      fu.appendChild(d);
    });
    // Conceito ativo
    const ca = $('conceito-ativo'); ca.hidden = !F.conceito; ca.textContent = F.conceito ? 'cita: ' + F.conceito + '  ✕' : '';
    // O que pedem (calculado sobre o filtro SEM o conceito, para poder trocar de item)
    const semConceito = L.filtrar(VAGAS, Object.assign({}, F, { conceito: '' }));
    const nacL = semConceito.filter((v) => L.abrangenciaDe(v) === 'Nacional'), intL = semConceito.filter((v) => L.abrangenciaDe(v) === 'Internacional');
    $('pedem-sub').textContent = '(' + semConceito.length + ' vagas: ' + nacL.length + ' nacionais · ' + intL.length + ' internacionais · ' + (semConceito.length - nacL.length - intL.length) + ' sem classificação, só no total)';
    const pc = (arr, nome) => (arr.length ? Math.round((100 * arr.filter((v) => v._c && v._c.has(nome)).length) / arr.length) + '%' : '—');
    const host = $('pedem'); limpa(host);
    L.contarConceitos(semConceito, COMP).forEach((g, gi) => {
      const bloco = el('div', { class: 'grupo' }, [el('h3', { text: g.grupo })]);
      cor(bloco, gi);
      const cont = el('div'); bloco.appendChild(cont);
      barras(cont, g.itens.map((i) => ({ k: i.nome, n: i.n, cols: [i.pct + '% (' + i.n + ')', 'BR ' + pc(nacL, i.nome), 'INT ' + pc(intL, i.nome)] })), {
        click: (nome) => abrirLista(nome, semConceito.filter((v) => v._c && v._c.has(nome)))
      });
      host.appendChild(bloco);
    });
    // Exigido x desejável (campo peso do banco), sobre as vagas do filtro com seção de requisitos
    (function () {
      const h = $('pesos'); limpa(h);
      const r = L.contarPesos(semConceito);
      $('pesos-sub').textContent = '(base: ' + r.base + ' de ' + r.total + ' vagas do filtro)';
      const ler = $('pesos-ler-corpo'); limpa(ler);
      ler.appendChild(el('ul', {}, [
        'Base: ' + r.base + ' das ' + r.total + ' vagas do filtro têm seção de requisitos ou diferenciais; vagas só em prosa ficam de fora. O percentual é sobre essa base, não sobre as vagas que citam a tecnologia (o número entre parênteses é a contagem de vagas).',
        '"Citam": quantas vagas da base citam a tecnologia. Não divida "Citam" pelo percentual: o percentual usa as ' + r.base + ' vagas da base, não só as que citam. Linhas com menos de 10 vagas (n<10) aparecem apagadas: um percentual de 1 a 3 vagas não é informação.',
        'Ordenar: clique no título de uma coluna (Tecnologia, Citam, Exigido, Desejável, Mencionado, Só no título, Com "ou"); clique de novo para inverter. Para voltar ao padrão, clique em "Exigido" até aparecer a seta para baixo. "Com ou" ordena pela parcela das linhas exigidas; só tem valor nas 4 tecnologias que mostram essa coluna.',
        '"Só no título": o cargo traz a tecnologia, mas a descrição não a exige; fica fora do "Exigido" para não inflá-lo.',
        '"Mencionado": aparece só em responsabilidades ou sobre a vaga; peso pouco verificado.',
        '"Com ou": parte das linhas exigidas com alternativa ("Kafka ou RabbitMQ"). É um mínimo: listas como "e.g., Kafka, RabbitMQ" não entram, e a alternativa conta como exigido.',
        'Etiquetas do mesmo assunto são vagas diferentes, não subconjuntos (SQL e SQL Server; Azure e Azure DevOps; .NET e .NET Core; GitHub e GitHub Actions; AWS e AWS Lambda). Para a soma, abra a lista de cada uma.',
        'Peso classificado por heurística (amostra de 30 vagas, 99% de acerto); pares sem peso (descrição em prosa) ficam de fora. Clique numa linha para ver as vagas.'
      ].map((t) => el('li', { text: t }))));
      const ch = $('pesos-chips'); limpa(ch);
      if (!r.linhas.length) { h.appendChild(el('p', { text: 'Nenhuma vaga do filtro tem seção de requisitos.' })); return; }
      // chips de grupo: só os grupos que têm tecnologia na tabela; "Outras" só aparece se alguma tecnologia não cair em grupo
      const ordemG = COMP.map((g) => g.grupo).concat([L.GRUPO_BASE, L.GRUPO_OUTRAS]);
      const cont = {}; r.linhas.forEach((x) => { const g = GRUPO_TEC.get(x.nome) || L.GRUPO_OUTRAS; cont[g] = (cont[g] || 0) + 1; });
      if (PES.grupo && !cont[PES.grupo]) PES.grupo = '';
      [['', 'Todas (' + r.linhas.length + ')']].concat(ordemG.filter((g) => cont[g]).map((g) => [g, g + ' (' + cont[g] + ')'])).forEach((p) =>
        ch.appendChild(el('span', { class: 'chip' + (PES.grupo === p[0] ? ' on' : ''), text: p[1], title: 'O número entre parênteses conta tecnologias, não vagas.', onclick: () => { PES.grupo = p[0]; desenha(); } })));
      ch.appendChild(el('span', { class: 'mut chipnota', text: 'Os números dos chips contam tecnologias, não vagas.' }));
      const lin0 = r.linhas.filter((x) => !PES.grupo || (GRUPO_TEC.get(x.nome) || L.GRUPO_OUTRAS) === PES.grupo);
      const padrao = PES.col === 'e' && PES.dir === -1;     // padrão = a ordem que já vem de contarPesos (exigido, desejável, citam)
      const lin = padrao ? lin0 : lin0.slice().sort((a, b) => {
        // "Com ou" só tem valor nas 4 tecnologias de OU_TAGS (a coluna mostra a parcela das linhas exigidas); as demais ficam no fim
        const ouv = (x) => (L.OU_TAGS.indexOf(x.nome) >= 0 && x.e ? x.ou / x.e : -1);
        const c = PES.col === 'nome' ? a.nome.localeCompare(b.nome, 'pt') : PES.col === 'ou' ? ouv(a) - ouv(b) : (a[PES.col] - b[PES.col]);
        return c * PES.dir || (b.e - a.e) || a.nome.localeCompare(b.nome, 'pt');
      });
      const NOMES_COL = { nome: 'Tecnologia', n: 'Citam', e: 'Exigido', d: 'Desejável', m: 'Mencionado', ts: 'Só no título', ou: 'Com "ou"' };
      const cab = (chave, txt, cls, title) => el('th', { class: cls || '', title: (title ? title + '. ' : '') + 'Clique para ordenar.', text: txt + (PES.col === chave ? (PES.dir > 0 ? ' ▲' : ' ▼') : ''),
        onclick: () => { if (PES.col === chave) PES.dir = -PES.dir; else { PES.col = chave; PES.dir = chave === 'nome' ? 1 : -1; } desenha(); } });
      const pt = (n) => String(n).replace('.', ',');     // 4.4 -> 4,4
      const mostrar = lin.slice(0, PES.todas ? 40 : 25);
      const maxT = Math.max.apply(null, mostrar.map((x) => x.pe + x.pd + x.pm).concat([1]));
      const t = el('table', { class: 'sal' }, [el('thead', {}, [el('tr', {}, [
        cab('nome', 'Tecnologia'), cab('n', 'Citam', '', 'Vagas da base que citam a tecnologia'), cab('e', 'Exigido'), cab('d', 'Desejável'),
        cab('m', 'Mencionado', 'sec'), cab('ts', 'Só no título', 'sec'), cab('ou', 'Com "ou"', '', 'Linhas exigidas com alternativa; a ordem usa a contagem'),
        el('th', { class: 'pbh', text: 'Barra: exigido (cheio), desejável (médio), mencionado (tracejado)' })])])]);
      const tb = el('tbody'); t.appendChild(tb);
      mostrar.forEach((x) => {
        const ouTxt = L.OU_TAGS.indexOf(x.nome) >= 0 ? (x.e ? Math.round((100 * x.ou) / x.e) + '% (' + x.ou + ' de ' + x.e + ')' : '—') : '';
        const rot = L.rotuloTec(x.nome, PAIS);
        let tip = x.n + ' vagas da base citam ' + x.nome + '; ' + x.sem + ' sem peso (prosa ou sem menção no texto).';
        if (PAIS.has(x.nome)) {
          const fs = PAIS.get(x.nome).map((f) => [f, L.sobreposicao(x.vagas, x.nome, f)]).filter((p) => p[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
          tip = x.nome + ': vagas que citam "' + x.nome + '" de forma genérica, sem separar produto, versão ou serviço. A mesma vaga pode estar também em outra linha' +
            (fs.length ? ' (nesta base: ' + fs.map((p) => p[1] + ' de ' + x.n + ' também citam ' + p[0]).join('; ') + ')' : '') + '.\n' + tip;
        } else {
          const ps = [...PAIS].filter((p) => p[1].indexOf(x.nome) >= 0).map((p) => [p[0], L.sobreposicao(x.vagas, p[0], x.nome)]).filter((p) => p[1] > 0);
          if (ps.length) tip = x.nome + ': a mesma vaga pode estar também em ' + ps.map((p) => p[0] + ' (' + p[1] + ' de ' + x.n + ' vagas desta linha)').join(', ') + '; uma linha não está dentro da outra.\n' + tip;
        }
        const w = (v) => (v ? 'width:' + (100 * v / maxT).toFixed(1) + '%' : 'width:0');
        tb.appendChild(el('tr', { class: x.n < 10 ? 'poucos' : '', title: tip, onclick: () => abrirLista(rot + ' (vagas da base)', x.vagas, tip) }, [
          el('td', { text: rot }),
          el('td', {}, [String(x.n), x.n < 10 ? el('span', { class: 'aviso', title: 'Menos de 10 vagas: não generalize', text: ' n<10' }) : '']),
          el('td', { text: pt(x.pe) + '% (' + x.e + ')' }), el('td', { text: pt(x.pd) + '% (' + x.d + ')' }),
          el('td', { class: 'mut sec', text: pt(x.pm) + '% (' + x.m + ')' }), el('td', { class: 'mut sec', text: x.ts ? String(x.ts) : '' }), el('td', { text: ouTxt }),
          el('td', { class: 'pb' }, [el('div', { class: 'pbar' }, [el('span', { class: 'e', style: w(x.pe) }), el('span', { class: 'd', style: w(x.pd) }), el('span', { class: 'm', style: w(x.pm) })])])]));
      });
      h.appendChild(el('div', { class: 'pscroll' }, [t]));   // rolagem interna: o cabeçalho (sticky) fica fixo enquanto as linhas rolam
      if (lin.length > 25) h.appendChild(el('p', { class: 'mais' }, [el('button', { type: 'button', text: PES.todas ? 'mostrar só as 25 primeiras' : 'mostrar as 40 primeiras (há ' + lin.length + ' no total)', onclick: () => { PES.todas = !PES.todas; desenha(); } })]));
      h.appendChild(el('p', { class: 'nota', text: (padrao ? 'Ordem: mais vagas exigindo primeiro (clique no título de uma coluna para ordenar por ela)' : 'Ordem: por "' + NOMES_COL[PES.col] + '" ' + (PES.dir > 0 ? 'crescente' : 'decrescente') + ' (clique de novo para inverter; clique em "Exigido" decrescente para voltar ao padrão)') + '. Barra: exigido (cheio), desejável (médio), mencionado (tracejado), na mesma escala entre as linhas mostradas.' }));
    })();
    // Gráficos simples
    ['g-mes', 'g-idade', 'g-plat', 'g-salario', 'g-nivel', 'g-tipo', 'g-modelo', 'g-abrang', 'g-remoto', 'g-local', 'g-emp'].forEach((id, i) => cor($(id).parentNode, i + 1));
    const graf = (id, fn, dados) => barras($(id), dados, { click: (k) => abrirLista(k, lista.filter((v) => fn(v) === k)) });
    graf('g-mes', L.mesDe, L.contar(lista, L.mesDe).sort((a, b) => (a.k < b.k ? -1 : 1)));
    graf('g-idade', (v) => v._idade.faixa, L.IDADES.map((k) => ({ k, n: lista.filter((v) => v._idade.faixa === k).length })));
    graf('g-plat', L.plataformaDe, L.contar(lista, L.plataformaDe));
    (function () {
      const h = $('g-salario'); limpa(h);
      const linhas = L.salarioPorMoeda(lista), comSal = linhas.reduce((a, r) => a + r.n, 0);
      h.appendChild(el('p', { class: 'mut', text: comSal + ' de ' + lista.length + ' vagas do filtro têm salário informado; ' + (lista.length - comSal) + ' não informam.' }));
      if (!linhas.length) { h.appendChild(el('p', { text: 'Nenhuma vaga do filtro tem salário.' })); return; }
      const f = (x) => Number(x).toLocaleString('pt-BR', { maximumFractionDigits: 0 });
      const t = el('table', { class: 'sal' }, [el('thead', {}, [el('tr', {}, ['Moeda / período', 'n', 'mínimo', 'mediana', 'máximo'].map((x) => el('th', { text: x })))])]);
      const tb = el('tbody'); t.appendChild(tb);
      linhas.forEach((r) => tb.appendChild(el('tr', { class: r.n < 10 ? 'poucos' : '' }, [
        el('td', { class: 'dica', title: L.dicaMoedaPeriodo(r.moeda, r.periodo), text: r.moeda + ' · ' + r.periodo }),
        el('td', {}, [el('b', { text: String(r.n) }), r.n < 10 ? el('span', { class: 'aviso', title: 'Menos de 10 vagas: não generalize', text: ' n<10' }) : ' ']),
        el('td', { text: f(r.min) }), el('td', { text: f(r.mediana) }), el('td', { text: f(r.max) })])));
      h.appendChild(t);
      h.appendChild(el('p', { class: 'mut', text: 'Sem conversão de moeda nem de período. Mínimo e máximo: menor e maior valor citado; mediana: do ponto médio de cada faixa. Linhas com n<10 são só indicativas.' }));
    })();
    graf('g-nivel', L.nivelDe, L.contar(lista, L.nivelDe));
    graf('g-tipo', L.tipoDe, L.contar(lista, L.tipoDe));
    graf('g-modelo', L.modeloDe, L.contar(lista, L.modeloDe));
    graf('g-abrang', L.abrangenciaDe, L.contar(lista, L.abrangenciaDe));
    graf('g-remoto', L.remotoDe, L.contar(lista, L.remotoDe));
    const locais = L.contar(lista, L.localDe);
    barras($('g-local'), locais.slice(0, 15).map((d) => {
      const leg = L.localLegenda(d.k), vs = lista.filter((v) => L.localDe(v) === d.k);
      const rem = vs.filter((v) => L.remotoDe(v) === 'Remoto').length, nr = vs.filter((v) => L.remotoDe(v) === 'Não remoto').length;
      const sal = vs.filter((v) => L.faixaSalarioDe(v) !== 'Não informado').length;
      const tip = leg.nome + (leg.regiao && leg.regiao !== 'Brasil' ? ' · ' + leg.regiao : '') + '\n' + d.n + ' vagas (' + Math.round((100 * d.n) / Math.max(lista.length, 1)) + '% do filtro)\n' + rem + ' remotas · ' + nr + ' híbridas/presenciais · ' + (d.n - rem - nr) + ' sem modelo\n' + sal + ' com salário informado';
      return { k: d.k, n: d.n, nome: leg.nome, tip: tip, rot: d.n + ' · ' + Math.round((100 * d.n) / Math.max(lista.length, 1)) + '%' };
    }), { click: (k, tip) => abrirLista(L.localLegenda(k).nome, lista.filter((v) => L.localDe(v) === k), tip) });
    if (locais.length > 15) { const m = $('g-local'); m.appendChild(el('div', { class: 'vl', style: 'padding:.2rem .3rem;text-align:left', text: '+ ' + (locais.length - 15) + ' outros locais (clique nas barras ou passe o mouse para ver detalhes)' })); }
    const comEmp = lista.filter((v) => L.empresaDe(v)), semEmp = lista.length - comEmp.length;
    barras($('g-emp'), L.contar(comEmp, L.empresaDe).slice(0, 10).map((d) => (L.ehIntermediaria(d.k) ? Object.assign({}, d, { nome: d.k + ' (intermediária)', tip: d.k + ': intermediária de recrutamento, a empresa final da vaga pode ser outra' }) : d)), { click: (k) => abrirLista(k, comEmp.filter((v) => L.empresaDe(v) === k)) });
    if (semEmp) $('g-emp').appendChild(el('p', { class: 'mut', style: 'margin:.5rem .3rem 0', text: 'Fora do ranking: ' + semEmp + ' vagas sem empresa informada (importadas sem esse dado). "BairesDev (inferido)" conta junto com "BairesDev".' }));
    tabela(lista);
    if (typeof arruma === 'function') arruma();
  }

  const COLS = [['data_vista', 'Data'], ['idade', 'Idade'], ['plataforma', 'Plataforma'], ['titulo', 'Título'], ['empresa', 'Empresa'], ['local', 'Local'], ['salario', 'Salário'], ['nivel', 'Nível'], ['modelo', 'Modelo'], ['tipo_cargo', 'Tipo'], ['q', 'Nota'], ['status', 'Status']].filter((c) => !(PUBLICO && c[0] === 'status'));
  // Celular e tablet (<1200 px): cada vaga vira um cartão, então mostra 50 de cada vez e um botão "mostrar mais".
  const MM_ESTREITA = window.matchMedia ? window.matchMedia('(max-width:1199.98px)') : null;
  let listaMax = 50, listaChave = -1;
  function tabela(lista) {
    $('total').textContent = '(' + lista.length + ')';
    const estreito = !!(MM_ESTREITA && MM_ESTREITA.matches);
    if (listaChave !== lista.length) { listaMax = 50; listaChave = lista.length; }   // filtro mudou: volta para 50
    const limite = estreito ? Math.min(listaMax, 500) : 500;
    const th = $('tabela').tHead; limpa(th);
    const tr = el('tr'); th.appendChild(tr);
    COLS.forEach((c) => {
      const seta = ordem.col === c[0] ? (ordem.dir > 0 ? ' ▲' : ' ▼') : '';
      tr.appendChild(el('th', { text: c[1] + seta, onclick: () => { ordem = { col: c[0], dir: ordem.col === c[0] ? -ordem.dir : 1 }; desenha(); } }));
    });
    $('ordena-col').value = ordem.col; $('ordena-dir').textContent = ordem.dir > 0 ? '▲ crescente' : '▼ decrescente';
    const val = (v) => (ordem.col === 'plataforma' ? L.plataformaDe(v) : ordem.col === 'salario' ? (L.salarioMensalBRL(v) == null ? -1 : L.salarioMensalBRL(v)) : ordem.col === 'local' ? L.sem(L.abrangenciaDe(v) + L.localDe(v)) : ordem.col === 'nivel' ? L.nivelDe(v) : ordem.col === 'modelo' ? L.modeloDe(v) : ordem.col === 'tipo_cargo' ? L.tipoDe(v) : L.sem(v[ordem.col]));
    const ord = lista.slice().sort((a, b) => {
      if (ordem.col === 'idade') {            // sem data ("—") sempre no fim, em qualquer direção
        const x = a._idade.d, y = b._idade.d;
        if (x == null || y == null) return x == null && y == null ? 0 : x == null ? 1 : -1;
        return (x - y) * ordem.dir;
      }
      return (val(a) < val(b) ? -1 : val(a) > val(b) ? 1 : 0) * ordem.dir;
    });
    const tb = $('tabela').tBodies[0]; limpa(tb);
    ord.slice(0, limite).forEach((v) => {
      const r = el('tr', { onclick: () => detalhe(v) }, [
        cel('Data', el('td', { class: 'nw', text: v.data_vista || '' })),
        cel('Idade (dias)', el('td', {}, [idadeTag(v)])),
        cel('Plataforma', el('td', { text: L.plataformaDe(v) })),
        cel('Título', tituloCel(v)),
        cel('Empresa', el('td', { text: v.empresa || '' })),
        cel('Local', el('td', { text: L.abrangenciaDe(v) === 'Internacional' ? 'INT · ' + L.localLegenda(L.localDe(v)).nome : L.abrangenciaDe(v) === 'Nacional' ? 'BR · ' + L.localLegenda(L.localDe(v)).nome : '?' })),
        cel('Salário', el('td', { text: L.salarioTxt(v) })),
        cel('Nível', el('td', { text: L.nivelDe(v) })), cel('Modelo', el('td', { text: L.modeloDe(v) })), cel('Tipo', el('td', { text: L.tipoDe(v) })),
        cel('Nota', el('td', { text: v.q || '—' }))
      ].concat(statusCel(v)));
      tb.appendChild(r);
    });
    const mais = $('tabela-mais'); limpa(mais);
    const total = Math.min(ord.length, 500);
    if (estreito && limite < total) {
      mais.appendChild(el('button', { type: 'button', text: 'mostrar mais 50 (mostrando ' + limite + ' de ' + total + ')', onclick: () => { listaMax += 50; desenha(); } }));
    }
  }

  // Janela com todas as vagas de um item clicado (conceito, mês, empresa...). Clicar numa vaga abre o detalhe.
  const statusCel = (v) => (PUBLICO ? [] : [cel('Status', el('td', {}, [el('span', { class: 'st st-' + v.status, text: v.status })]))]);
  function abrirLista(titulo, vagas, dica) {
    $('lista-dica').hidden = !dica; $('lista-dica').textContent = dica || '';   // só aparece no toque (style.css): no mouse já existe a dica da barra
    $('lista-titulo').textContent = titulo;
    $('lista-total').textContent = '(' + vagas.length + ' vagas)';
    const th = $('lista-tab').tHead; limpa(th);
    const tr = el('tr'); th.appendChild(tr);
    ['Data', 'Idade', 'Título', 'Empresa', 'Nível', 'Modelo'].concat(PUBLICO ? [] : ['Status']).forEach((c) => tr.appendChild(el('th', { text: c })));
    const tb = $('lista-tab').tBodies[0]; limpa(tb);
    vagas.slice().sort((a, b) => ((b.data_vista || '') < (a.data_vista || '') ? -1 : 1)).forEach((v) => {
      tb.appendChild(el('tr', { onclick: () => detalhe(v) }, [
        cel('Data', el('td', { text: v.data_vista || '' })), cel('Idade (dias)', el('td', {}, [idadeTag(v)])), cel('Título', tituloCel(v)),
        cel('Empresa', el('td', { text: v.empresa || '' })), cel('Nível', el('td', { text: L.nivelDe(v) })), cel('Modelo', el('td', { text: L.modeloDe(v) }))
      ].concat(statusCel(v))));
    });
    $('lista').hidden = false;
    $('lista-corpo').scrollTop = 0;
  }
  $('lista-fechar').addEventListener('click', () => { $('lista').hidden = true; });
  $('lista').addEventListener('click', (e) => { if (e.target === $('lista')) $('lista').hidden = true; });

  function detalhe(v) {
    const c = $('detalhe-corpo'); limpa(c);
    c.appendChild(el('h2', { text: v.titulo }));
    c.appendChild(el('p', { text: [v.empresa, v.cidade, L.abrangenciaDe(v) === 'Internacional' ? v.pais : v.estado, L.abrangenciaDe(v), L.modeloDe(v), L.nivelDe(v), L.tipoDe(v), v.status, v.data_vista].filter(Boolean).join(' · ') }));
    const url = linkDe(v);
    if (url) c.appendChild(el('p', {}, [el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', text: 'Abrir no ' + L.plataformaDe(v) })]));
    c.appendChild(el('p', {}, ['Idade: ', idadeTag(v), ' ' + idadeDica(v) + '. Vista pela última vez em ' + dBR(v.uv || v.data_vista) + '.']));
    if (v.ca) c.appendChild(el('p', { text: 'Candidatura: ' + candDica(v) + '.' }));
    if (L.salarioTxt(v)) c.appendChild(el('p', { text: 'Salário: ' + L.salarioTxt(v) }));
    const outras = VAGAS_TODAS.filter((d) => d.duplicata_de === v.id).map(L.plataformaDe);
    if (outras.length) c.appendChild(el('p', { text: 'Também publicada em: ' + outras.join(', ') }));
    if (v.motivo) c.appendChild(el('p', { text: 'Motivo: ' + v.motivo }));
    if (v.obs) c.appendChild(el('p', { text: '⚑ ' + v.obs }));
    const cit = [...(v._c || [])];
    if (cit.length) c.appendChild(el('div', { class: 'tags' }, cit.map((n) => el('span', { text: n }))));
    c.appendChild(el('h2', { text: 'Descrição' }));
    c.appendChild(el('pre', { text: v.descricao || '(sem descrição)' }));
    $('detalhe').hidden = false;
    $('detalhe').scrollTop = 0;
  }

  // Distribui os cartões de gráfico em colunas: cada um vai para a coluna mais baixa (sem buracos sob os cartões curtos).
  const GRADE = $('grade'), CARDS = GRADE ? [].slice.call(GRADE.children) : [];
  function arruma() {
    if (!GRADE || !GRADE.clientWidth || !window.getComputedStyle) return;
    const rem = parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
    const n = Math.max(1, Math.min(5, Math.floor(GRADE.clientWidth / (22 * rem))));
    limpa(GRADE);
    GRADE.style.gridTemplateColumns = 'repeat(' + n + ',minmax(0,1fr))';
    const cols = [];
    for (let i = 0; i < n; i++) { const c = el('div', { class: 'col' }); GRADE.appendChild(c); cols.push(c); }
    // 1ª passada: põe todos na ordem original só para medir a altura de cada cartão (a largura das colunas é igual)
    CARDS.forEach((cd, i) => cols[i % n].appendChild(cd));
    const alt = CARDS.map((cd) => cd.offsetHeight);
    const gap = parseFloat(window.getComputedStyle(cols[0]).rowGap) || 16;
    // 2ª passada: do mais alto para o mais baixo, cada um vai para a coluna mais baixa (equilibra o fim das colunas)
    const soma = cols.map(() => 0), destino = [];
    CARDS.map((cd, i) => i).sort((x, y) => alt[y] - alt[x] || x - y).forEach((i) => {
      let m = 0; soma.forEach((h, k) => { if (h < soma[m]) m = k; });
      soma[m] += alt[i] + gap; destino[i] = m;
    });
    CARDS.forEach((cd, i) => cols[destino[i]].appendChild(cd));      // dentro de cada coluna, na ordem original
  }
  // Celular e tablet: ordenação por lista (os cartões não têm cabeçalho), seções recolhíveis (até 720 px) e aviso de tela pequena.
  COLS.forEach((c) => $('ordena-col').appendChild(el('option', { value: c[0], text: c[1] })));
  $('ordena-col').addEventListener('input', () => { ordem = { col: $('ordena-col').value, dir: $('ordena-col').value === 'data_vista' ? -1 : 1 }; desenha(); });
  $('ordena-dir').addEventListener('click', () => { ordem.dir = -ordem.dir; desenha(); });
  const MM_CEL = window.matchMedia ? window.matchMedia('(max-width:720px)') : null;
  const RECOLHE = [].slice.call(document.querySelectorAll('[data-rec]')).concat(CARDS);
  function recolhe(sec, sim) {
    sec.classList.toggle('recolhida', sim);
    const h = sec.querySelector('h2');
    if (MM_CEL && MM_CEL.matches) { h.setAttribute('role', 'button'); h.setAttribute('tabindex', '0'); h.setAttribute('aria-expanded', String(!sim)); }
    else ['role', 'tabindex', 'aria-expanded'].forEach((a) => h.removeAttribute(a));
  }
  RECOLHE.forEach((sec) => {
    const h = sec.querySelector('h2');
    const troca = () => { if (MM_CEL && MM_CEL.matches) { recolhe(sec, !sec.classList.contains('recolhida')); arruma(); } };
    h.classList.add('rec-t');
    h.addEventListener('click', troca);
    h.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); troca(); } });
    recolhe(sec, true);
  });
  if (MM_CEL && MM_CEL.addEventListener) MM_CEL.addEventListener('change', () => { RECOLHE.forEach((s) => recolhe(s, s.classList.contains('recolhida'))); arruma(); });
  // Toque: a sigla da moeda só tinha dica de mouse
  let _d; document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('td.dica');
    clearTimeout(_d); $('dica').hidden = !t;
    if (t) { $('dica').textContent = t.title; _d = setTimeout(() => { $('dica').hidden = true; }, 5000); }
  });
  const largura = () => { $('tela-largura').textContent = 'Esta tela tem ' + document.documentElement.clientWidth + ' px.'; };
  largura(); window.addEventListener('resize', largura);
  let _t; window.addEventListener && window.addEventListener('resize', () => { clearTimeout(_t); _t = setTimeout(arruma, 150); });
  desenha();
  arruma();
  if (MM_ESTREITA && MM_ESTREITA.addEventListener) MM_ESTREITA.addEventListener('change', () => { listaMax = 50; desenha(); });
})();
