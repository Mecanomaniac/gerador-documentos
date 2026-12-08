// Gerador de Documentos: tudo roda no navegador e fica salvo no localStorage.
(function () {
  'use strict';
  var D = window.Documentos;
  var CHAVE = 'gerador-documentos.v2';
  var PX_POR_MM = 96 / 25.4;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // ------------------------------------------------------------ estado

  function hoje(anos) {
    var d = new Date();
    if (anos) d.setFullYear(d.getFullYear() + anos);
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }

  var PADRAO = {
    org: {
      nome: 'Instituto Horizonte', sobrenome: 'Associação Educacional', sigla: 'IH',
      contato: '(41) 99999-0000 · contato@exemplo.org', frase: 'Unidos pelo mesmo propósito.',
      logo: '', tema: 'floresta', corEscura: '#14332a', corAcento: '#c9a14f',
      assinaturas: [{ nome: 'Ana Ribeiro', cargo: 'Presidente', imagem: '' }, { nome: 'Carlos Menezes', cargo: 'Secretário', imagem: '' }],
      prefixo: 'IH', seqCarteirinha: 1, seqCertificado: 1, seqPasse: { data: '', n: 1 }
    },
    carteirinha: null,
    certificado: null,
    passe: null,
    historico: []
  };

  var TIPOS = ['carteirinha', 'certificado', 'passe'];
  var NOVO = {
    carteirinha: function () {
      return { nome: '', cargo: 'Membro', funcao: '', nascimento: '', documento: '', desde: '', foto: '',
        titulo: 'Carteira de Membro', registro: proximoRegistro('carteirinha'), emissao: hoje(), validade: hoje(2) };
    },
    certificado: function () {
      return { titulo: 'Certificado', subtitulo: 'de Participação', abertura: 'Certificamos que', nomes: '',
        texto: 'participou das atividades promovidas por {organizacao}, cumprindo todos os requisitos para receber este certificado.',
        cidade: '', data: hoje(), registro: proximoRegistro('certificado'), carga: '',
        moldura: 'classica', letra: 'cursiva', qr: true };
    },
    passe: function () {
      return { titulo: 'Passe Diário', evento: '', local: '', data: hoje(), horario: '', nomes: '', tipo: 'Visitante',
        registro: proximoRegistro('passe', hoje()) };
    }
  };

  // Usuário de teste: tudo preenchido para mostrar como fica.
  var EXEMPLO = {
    carteirinha: function () {
      return Object.assign(NOVO.carteirinha(), { nome: 'Flavio Exemplo', cargo: 'Membro', funcao: 'Coordenador',
        nascimento: '1988-04-15', documento: '12.345.678-9', desde: '2019-03-10' });
    },
    certificado: function () {
      return Object.assign(NOVO.certificado(), { nomes: 'Flavio Exemplo', subtitulo: 'de Conclusão',
        texto: 'concluiu o curso de Formação de Líderes promovido por {organizacao}, com carga horária de {carga}, demonstrando dedicação e excelente aproveitamento.',
        cidade: 'Curitiba/PR', carga: '20 horas' });
    },
    passe: function () {
      return Object.assign(NOVO.passe(), { nomes: 'Flavio Exemplo', evento: 'Encontro Anual 2026',
        local: 'Auditório Central · Curitiba/PR', horario: '08:00 às 18:00', tipo: 'Visitante' });
    }
  };

  var estado;
  function carregar() {
    var salvo = null;
    try { salvo = JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch (e) { salvo = null; }
    estado = JSON.parse(JSON.stringify(PADRAO));
    if (salvo && typeof salvo === 'object') {
      Object.assign(estado.org, salvo.org || {});
      TIPOS.forEach(function (t) { estado[t] = salvo[t] || null; });
      estado.historico = Array.isArray(salvo.historico) ? salvo.historico : [];
    }
    while (estado.org.assinaturas.length < 2) estado.org.assinaturas.push({ nome: '', cargo: '', imagem: '' });
    if (!estado.org.seqPasse || typeof estado.org.seqPasse !== 'object') estado.org.seqPasse = { data: '', n: 1 };
    // Primeira visita (ou documento que ainda não existia): começa com o exemplo preenchido.
    TIPOS.forEach(function (t) { estado[t] = estado[t] ? Object.assign(NOVO[t](), estado[t]) : EXEMPLO[t](); });
  }

  var avisouCheio = false;
  function salvar() {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(estado));
    } catch (e) {
      if (!avisouCheio) aviso('O navegador não tem mais espaço para salvar. Use imagens menores ou apague o histórico.');
      avisouCheio = true;
    }
  }

  /** Carteirinha e certificado: PREFIXO-ANO-0001. Passe: PREFIXO-AAAAMMDD-001 (recomeça a cada dia). */
  function proximoRegistro(tipo, dataPasse) {
    var o = (estado && estado.org) || PADRAO.org;
    var prefixo = String(o.prefixo || '').trim();
    prefixo = prefixo ? prefixo + '-' : '';
    if (tipo === 'passe') {
      var dia = dataPasse || (estado && estado.passe && estado.passe.data) || hoje();
      var sp = o.seqPasse || {};
      var n = sp.data === dia ? Number(sp.n) || 1 : 1;
      return prefixo + dia.replace(/-/g, '') + '-' + ('00' + n).slice(-3);
    }
    var seq = Number(tipo === 'carteirinha' ? o.seqCarteirinha : o.seqCertificado) || 1;
    return prefixo + new Date().getFullYear() + '-' + ('000' + seq).slice(-4);
  }

  // ------------------------------------------------------------ avisos

  var timerAviso;
  function aviso(txt) {
    var el = $('#aviso');
    el.textContent = txt;
    el.hidden = false;
    clearTimeout(timerAviso);
    timerAviso = setTimeout(function () { el.hidden = true; }, 3800);
  }

  // ------------------------------------------------------------ imagens

  /** Lê uma imagem e reduz para no máximo `max` px, para caber no localStorage. */
  function lerImagem(arquivo, max, tipo) {
    return new Promise(function (ok, erro) {
      if (!arquivo || !/^image\//.test(arquivo.type)) return erro(new Error('Escolha um arquivo de imagem.'));
      var leitor = new FileReader();
      leitor.onerror = function () { erro(new Error('Não foi possível ler a imagem.')); };
      leitor.onload = function () {
        var img = new Image();
        img.onerror = function () { erro(new Error('Imagem inválida.')); };
        img.onload = function () {
          var k = Math.min(1, max / Math.max(img.width, img.height));
          var c = document.createElement('canvas');
          c.width = Math.round(img.width * k);
          c.height = Math.round(img.height * k);
          var g = c.getContext('2d');
          if (tipo === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
          g.drawImage(img, 0, 0, c.width, c.height);
          ok(c.toDataURL(tipo, 0.9));
        };
        img.src = leitor.result;
      };
      leitor.readAsDataURL(arquivo);
    });
  }

  // ------------------------------------------------------------ formulários

  function preencher(form, dados) {
    $$('[name]', form).forEach(function (el) {
      if (!(el.name in dados)) return;
      var v = dados[el.name];
      if (el.type === 'checkbox') el.checked = !!v;
      else el.value = v == null ? '' : v;
    });
  }
  /** dadosDe() devolve o objeto atual (ele é trocado ao começar um documento novo). */
  function ligar(form, dadosDe, depois) {
    form.addEventListener('input', function (ev) {
      var el = ev.target, dados = dadosDe();
      if (!el.name || !(el.name in dados)) return;
      dados[el.name] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Number(el.value) || 1 : el.value;
      salvar();
      depois();
    });
    form.addEventListener('submit', function (ev) { ev.preventDefault(); });
  }

  // ------------------------------------------------------------ prévia

  var agendado = false;
  function atualizar() {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(function () {
      agendado = false;
      previaCarteirinha();
      previaCertificado();
      previaPasse();
      $('#exemplo-registro').textContent = proximoRegistro('carteirinha');
    });
  }

  /** Põe o conteúdo na vitrine em escala, sem mudar as medidas reais (mm). */
  function encaixar(vitrine, html, larguraMm, alturaMm, maxEscala) {
    var disponivel = vitrine.clientWidth - 48;
    var lpx = larguraMm * PX_POR_MM, apx = alturaMm * PX_POR_MM;
    var k = Math.max(0.2, Math.min(maxEscala, disponivel / lpx));
    return '<div class="escala-caixa" style="width:' + (lpx * k) + 'px;height:' + (apx * k) + 'px">'
      + '<div class="escala" style="transform:scale(' + k + ')">' + html + '</div></div>';
  }

  function formatoCartao() { return ($('input[name=formato-cartao]:checked') || {}).value || 'cartao'; }
  function formatoPasse() { return ($('input[name=formato-passe]:checked') || {}).value || 'ingresso'; }

  var DICAS = {
    cartao: 'PDF com 2 páginas de 85,6 × 54 mm (frente e verso), para impressora de cartão PVC ou gráfica.',
    a4: 'A4 com frente e verso lado a lado. Imprima em escala 100%, margens Nenhuma, e recorte nas linhas tracejadas.'
  };

  function previaCarteirinha() {
    var v = $('#vitrine-carteirinha');
    if (!v.offsetParent) return;
    v.innerHTML = encaixar(v, D.facesCartao(estado.carteirinha, estado.org), 85.6, 54 * 2 + 6, 1.9);
    $('#dica-carteirinha').textContent = DICAS[formatoCartao()];
  }

  function previaCertificado() {
    var v = $('#vitrine-certificado');
    if (!v.offsetParent) return;
    var paginas = D.paginasCertificado(estado.certificado, estado.org);
    v.innerHTML = paginas.map(function (p) { return encaixar(v, p.html, 297, 210, 1); }).join('');
    var n = paginas.length;
    $('#contador-certificado').textContent = n === 1 ? '1 certificado' : n + ' certificados · registros ' + paginas[0].registro + ' a ' + paginas[n - 1].registro;
  }

  var DICAS_PASSE = {
    ingresso: 'Um passe por página (150 × 58 mm), para gráfica ou impressora de etiquetas.',
    a4: 'Quatro passes por folha A4. Imprima em escala 100%, margens Nenhuma, e recorte nas linhas tracejadas.'
  };

  function previaPasse() {
    var v = $('#vitrine-passe');
    if (!v.offsetParent) return;
    var itens = D.paginasPasse(estado.passe, estado.org, 'ingresso');
    v.innerHTML = itens.map(function (p) {
      return encaixar(v, '<div style="' + p.html.match(/style="([^"]*)"/)[1] + '">' + p.itens[0].html + '</div>', D.PASSE.l, D.PASSE.a, 1.5);
    }).join('');
    var n = itens.length;
    $('#contador-passe').textContent = n === 1 ? '1 passe' : n + ' passes · nº ' + itens[0].itens[0].registro + ' a ' + itens[n - 1].itens[0].registro;
    $('#dica-passe').textContent = DICAS_PASSE[formatoPasse()];
  }

  // ------------------------------------------------------------ impressão e PDF

  function paginasDe(tipo) {
    if (tipo === 'carteirinha') return D.paginasCartao(estado.carteirinha, estado.org, formatoCartao());
    if (tipo === 'passe') return D.paginasPasse(estado.passe, estado.org, formatoPasse());
    return D.paginasCertificado(estado.certificado, estado.org);
  }

  function prepararImpressao(paginas) {
    $('#impressao').innerHTML = paginas.map(function (p) { return p.html; }).join('');
    var p = paginas[0];
    $('#estilo-pagina').textContent = '@page { size: ' + p.l + 'mm ' + p.a + 'mm; margin: 0; }';
  }

  function slug(s) {
    return (String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')) || 'documento';
  }

  function nomeArquivo(tipo, paginas) {
    if (tipo === 'carteirinha') return 'carteirinha-' + slug(estado.carteirinha.nome) + (formatoCartao() === 'a4' ? '-a4' : '') + '.pdf';
    if (tipo === 'passe') {
      var todos = [].concat.apply([], paginas.map(function (p) { return p.itens; }));
      return (todos.length === 1 ? 'passe-' + slug(todos[0].nome) : todos.length + '-passes') + '-' + estado.passe.data + '.pdf';
    }
    return paginas.length === 1 ? 'certificado-' + slug(paginas[0].nome) + '.pdf' : paginas.length + '-certificados-' + hoje() + '.pdf';
  }

  /** Guarda no histórico e avança a numeração se o registro usado era o próximo da fila. */
  function registrar(tipo, paginas) {
    var itens;
    if (tipo === 'carteirinha') {
      itens = [{ nome: estado.carteirinha.nome, registro: estado.carteirinha.registro, data: estado.carteirinha.emissao }];
    } else if (tipo === 'passe') {
      itens = [].concat.apply([], paginas.map(function (p) { return p.itens; }))
        .map(function (it) { return { nome: it.nome, registro: it.registro, data: estado.passe.data }; });
    } else {
      itens = paginas.map(function (p) { return { nome: p.nome, registro: p.registro, data: estado.certificado.data }; });
    }
    var agora = new Date().toISOString();
    itens.forEach(function (it) {
      var existente = estado.historico.filter(function (h) {
        return h.tipo === tipo && h.registro === it.registro && h.nome === it.nome;
      })[0];
      if (existente) existente.em = agora;
      else estado.historico.unshift({ tipo: tipo, nome: it.nome || '(sem nome)', registro: it.registro, data: it.data, em: agora });
    });
    estado.historico = estado.historico.slice(0, 1000);
    if (tipo === 'passe') {
      if (itens[0].registro === proximoRegistro('passe')) {
        var sp = estado.org.seqPasse;
        estado.org.seqPasse = { data: estado.passe.data, n: (sp.data === estado.passe.data ? Number(sp.n) || 1 : 1) + itens.length };
      }
      salvar();
      desenharHistorico();
      return;
    }
    var campo = tipo === 'carteirinha' ? 'seqCarteirinha' : 'seqCertificado';
    if (itens[0].registro === proximoRegistro(tipo)) {
      estado.org[campo] = (Number(estado.org[campo]) || 1) + itens.length;
      preencher($('#form-organizacao'), estado.org);
    }
    salvar();
    desenharHistorico();
  }

  function imprimir(tipo) {
    var paginas = paginasDe(tipo);
    prepararImpressao(paginas);
    document.fonts.ready.then(function () {
      window.print();
      registrar(tipo, paginas);
    });
  }

  var ocupado = false;
  async function baixarPdf(tipo, botao) {
    if (ocupado) return;
    if (!window.htmlToImage || !window.jspdf) { aviso('O gerador de PDF não carregou. Recarregue a página.'); return; }
    var paginas = paginasDe(tipo);
    ocupado = true;
    botao.disabled = true;
    $('#gerando').hidden = false;
    try {
      prepararImpressao(paginas);
      await document.fonts.ready;
      await new Promise(function (r) { setTimeout(r, 60); });
      var fontes = ($('#fontes-embutidas') || {}).textContent || '';
      var nos = $$('#impressao .pagina');
      var pdf = null;
      for (var i = 0; i < nos.length; i++) {
        $('#gerando-texto').textContent = 'Página ' + (i + 1) + ' de ' + nos.length;
        var w = paginas[i].l, h = paginas[i].a;
        var dpi = w < 100 ? 600 : 300;
        var img = await htmlToImage.toJpeg(nos[i], {
          quality: 0.94, pixelRatio: dpi / 96, backgroundColor: '#ffffff', fontEmbedCSS: fontes,
          width: Math.round(w * PX_POR_MM), height: Math.round(h * PX_POR_MM), style: { margin: '0' }
        });
        var orientacao = w > h ? 'l' : 'p';
        if (!pdf) pdf = new window.jspdf.jsPDF({ orientation: orientacao, unit: 'mm', format: [w, h], compress: true });
        else pdf.addPage([w, h], orientacao);
        pdf.addImage(img, 'JPEG', 0, 0, w, h, undefined, 'FAST');
      }
      pdf.setProperties({ title: nomeArquivo(tipo, paginas).replace(/\.pdf$/, ''), creator: 'Gerador de Documentos' });
      pdf.save(nomeArquivo(tipo, paginas));
      registrar(tipo, paginas);
      aviso('PDF baixado.');
    } catch (e) {
      console.error(e);
      aviso('Não foi possível gerar o PDF: ' + (e && e.message ? e.message : e));
    } finally {
      $('#gerando').hidden = true;
      botao.disabled = false;
      ocupado = false;
    }
  }

  // ------------------------------------------------------------ organização

  function desenharTemas() {
    var caixa = $('#temas');
    var html = Object.keys(D.TEMAS).map(function (k) {
      var t = D.TEMAS[k];
      return '<label class="tema" data-tema="' + k + '"><input type="radio" name="tema-org" value="' + k + '">'
        + '<span class="amostra" style="background:' + t.escuro + '"><i style="background:' + t.acento + '"></i></span>' + t.nome + '</label>';
    }).join('');
    html += '<label class="tema" data-tema="personalizado"><input type="radio" name="tema-org" value="personalizado">'
      + '<span class="tema-cores"><input type="color" id="cor-escura" title="Cor principal"><input type="color" id="cor-acento" title="Cor de destaque"></span>Personalizado</label>';
    caixa.innerHTML = html;
    $('#cor-escura').value = estado.org.corEscura;
    $('#cor-acento').value = estado.org.corAcento;
    marcarTema();
    caixa.addEventListener('change', function (ev) {
      if (ev.target.name === 'tema-org') estado.org.tema = ev.target.value;
      marcarTema(); salvar(); atualizar();
    });
    caixa.addEventListener('input', function (ev) {
      if (ev.target.id === 'cor-escura') estado.org.corEscura = ev.target.value;
      else if (ev.target.id === 'cor-acento') estado.org.corAcento = ev.target.value;
      else return;
      estado.org.tema = 'personalizado';
      marcarTema(); salvar(); atualizar();
    });
  }
  function marcarTema() {
    $$('.tema').forEach(function (el) {
      var ativo = el.dataset.tema === estado.org.tema;
      el.classList.toggle('ativo', ativo);
      $('input[type=radio]', el).checked = ativo;
    });
  }

  function desenharAssinaturas() {
    var caixa = $('#assinaturas-form');
    caixa.innerHTML = estado.org.assinaturas.slice(0, 2).map(function (a, i) {
      return '<div class="assinatura-item" data-i="' + i + '">'
        + '<label class="ass-previa">' + (a.imagem ? '<img src="' + a.imagem + '" alt="">' : 'Enviar imagem da assinatura')
        + '<input type="file" accept="image/*" hidden data-campo="imagem"></label>'
        + '<label class="campo"><span>Nome</span><input data-campo="nome" value="' + D.esc(a.nome) + '"></label>'
        + '<label class="campo"><span>Cargo</span><input data-campo="cargo" value="' + D.esc(a.cargo) + '"></label>'
        + (a.imagem ? '<button type="button" class="link" data-remover-ass>Remover imagem</button>' : '')
        + '</div>';
    }).join('');
  }
  function ligarAssinaturas() {
    var caixa = $('#assinaturas-form');
    caixa.addEventListener('input', function (ev) {
      var campo = ev.target.dataset.campo;
      if (!campo || campo === 'imagem') return;
      var i = Number(ev.target.closest('[data-i]').dataset.i);
      estado.org.assinaturas[i][campo] = ev.target.value;
      salvar(); atualizar();
    });
    caixa.addEventListener('change', function (ev) {
      if (ev.target.dataset.campo !== 'imagem' || !ev.target.files[0]) return;
      var i = Number(ev.target.closest('[data-i]').dataset.i);
      lerImagem(ev.target.files[0], 700, 'image/png').then(function (url) {
        estado.org.assinaturas[i].imagem = url;
        salvar(); desenharAssinaturas(); atualizar();
      }, function (e) { aviso(e.message); });
    });
    caixa.addEventListener('click', function (ev) {
      if (!ev.target.matches('[data-remover-ass]')) return;
      var i = Number(ev.target.closest('[data-i]').dataset.i);
      estado.org.assinaturas[i].imagem = '';
      salvar(); desenharAssinaturas(); atualizar();
    });
  }

  function mostrarImagem(img, texto, remover, url) {
    img.hidden = !url;
    if (url) img.src = url; else img.removeAttribute('src');
    texto.hidden = !!url;
    remover.hidden = !url;
  }
  function mostrarLogo() { mostrarImagem($('#logo-mini'), $('#logo-texto'), $('#logo-remover'), estado.org.logo); }
  /** Sem foto, mostra a silhueta genérica (a mesma que sai na carteirinha). */
  function mostrarFoto() {
    var foto = estado.carteirinha.foto;
    $('#foto-mini').src = foto || D.SILHUETA;
    $('#foto-mini').hidden = false;
    $('#foto-texto').hidden = !!foto;
    $('#foto-remover').hidden = !foto;
  }

  // ------------------------------------------------------------ histórico

  function desenharHistorico() {
    var corpo = $('#historico');
    corpo.innerHTML = estado.historico.map(function (h) {
      var em = new Date(h.em);
      var quando = isNaN(em) ? '' : em.toLocaleDateString('pt-BR') + ' ' + em.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      var rotulo = { carteirinha: 'Carteirinha', certificado: 'Certificado', passe: 'Passe diário' }[h.tipo] || h.tipo;
      return '<tr><td><span class="etiqueta-tipo tipo-' + D.esc(h.tipo) + '">' + rotulo + '</span></td>'
        + '<td>' + D.esc(h.nome) + '</td><td>' + D.esc(h.registro) + '</td><td>' + D.esc(D.dataBr(h.data)) + '</td><td>' + quando + '</td></tr>';
    }).join('');
    $('#historico-vazio').hidden = estado.historico.length > 0;
  }

  // ------------------------------------------------------------ abas

  function abrirAba(nome) {
    if (!$('#aba-' + nome)) nome = 'carteirinha';
    $$('.aba').forEach(function (a) { a.hidden = a.id !== 'aba-' + nome; });
    $$('.menu button').forEach(function (b) { b.classList.toggle('ativo', b.dataset.aba === nome); });
    if (location.hash !== '#' + nome) history.replaceState(null, '', '#' + nome);
    atualizar();
  }

  // ------------------------------------------------------------ backup

  function exportar() {
    var blob = new Blob([JSON.stringify(estado, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'backup-gerador-documentos-' + hoje() + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function importar(arquivo) {
    var leitor = new FileReader();
    leitor.onload = function () {
      try {
        var dados = JSON.parse(leitor.result);
        if (!dados || typeof dados !== 'object' || !dados.org) throw new Error('formato');
        localStorage.setItem(CHAVE, JSON.stringify(dados));
        location.reload();
      } catch (e) {
        aviso('Esse arquivo não é um backup do Gerador de Documentos.');
      }
    };
    leitor.readAsText(arquivo);
  }

  // ------------------------------------------------------------ início

  function iniciar() {
    carregar();

    var forms = {
      carteirinha: $('#form-carteirinha'), certificado: $('#form-certificado'), passe: $('#form-passe')
    };
    var fOrg = $('#form-organizacao');
    TIPOS.forEach(function (t) {
      preencher(forms[t], estado[t]);
      ligar(forms[t], function () { return estado[t]; }, atualizar);
    });
    preencher(fOrg, estado.org);
    ligar(fOrg, function () { return estado.org; }, atualizar);
    desenharTemas();
    desenharAssinaturas();
    ligarAssinaturas();
    mostrarLogo();
    mostrarFoto();
    desenharHistorico();

    // O número do passe leva a data: ao trocar o dia, pega o próximo número daquele dia.
    forms.passe.addEventListener('input', function (ev) {
      if (ev.target.name !== 'data') return;
      estado.passe.registro = proximoRegistro('passe');
      preencher(forms.passe, estado.passe);
      salvar();
    });

    $('#foto').addEventListener('change', function () {
      if (!this.files[0]) return;
      lerImagem(this.files[0], 700, 'image/jpeg').then(function (url) {
        estado.carteirinha.foto = url; salvar(); mostrarFoto(); atualizar();
      }, function (e) { aviso(e.message); });
      this.value = '';
    });
    $('#foto-remover').addEventListener('click', function () {
      estado.carteirinha.foto = ''; salvar(); mostrarFoto(); atualizar();
    });
    $('#logo').addEventListener('change', function () {
      if (!this.files[0]) return;
      lerImagem(this.files[0], 700, 'image/png').then(function (url) {
        estado.org.logo = url; salvar(); mostrarLogo(); atualizar();
      }, function (e) { aviso(e.message); });
      this.value = '';
    });
    $('#logo-remover').addEventListener('click', function () {
      estado.org.logo = ''; salvar(); mostrarLogo(); atualizar();
    });

    function trocar(tipo, dados) {
      estado[tipo] = dados;
      preencher(forms[tipo], dados);
      if (tipo === 'carteirinha') mostrarFoto();
      salvar(); atualizar();
    }
    $$('[data-novo-registro]').forEach(function (b) {
      b.addEventListener('click', function () {
        var tipo = b.dataset.novoRegistro;
        estado[tipo].registro = proximoRegistro(tipo);
        preencher(forms[tipo], estado[tipo]);
        salvar(); atualizar();
      });
    });
    // "Novo": limpa os dados da pessoa e mantém o que costuma se repetir.
    var MANTER = {
      carteirinha: ['titulo', 'cargo'],
      certificado: ['titulo', 'subtitulo', 'abertura', 'texto', 'cidade', 'carga', 'moldura', 'letra', 'qr', 'data'],
      passe: ['titulo', 'evento', 'local', 'data', 'horario', 'tipo']
    };
    $$('[data-limpar]').forEach(function (b) {
      b.addEventListener('click', function () {
        var tipo = b.dataset.limpar, novo = NOVO[tipo]();
        MANTER[tipo].forEach(function (k) { novo[k] = estado[tipo][k]; });
        if (tipo === 'passe') novo.registro = proximoRegistro('passe', novo.data);
        trocar(tipo, novo);
      });
    });
    $$('[data-exemplo]').forEach(function (b) {
      b.addEventListener('click', function () { trocar(b.dataset.exemplo, EXEMPLO[b.dataset.exemplo]()); aviso('Exemplo do Flavio Exemplo carregado.'); });
    });
    $('#restaurar-exemplo').addEventListener('click', function () {
      if (!confirm('Voltar tudo ao exemplo inicial? Os dados da organização, documentos e histórico deste navegador serão apagados.')) return;
      localStorage.removeItem(CHAVE);
      location.reload();
    });

    $$('[data-pdf]').forEach(function (b) { b.addEventListener('click', function () { baixarPdf(b.dataset.pdf, b); }); });
    $$('[data-imprimir]').forEach(function (b) { b.addEventListener('click', function () { imprimir(b.dataset.imprimir); }); });
    $$('input[name=formato-cartao], input[name=formato-passe]').forEach(function (r) { r.addEventListener('change', atualizar); });
    $$('.menu button').forEach(function (b) { b.addEventListener('click', function () { abrirAba(b.dataset.aba); }); });
    $('#limpar-historico').addEventListener('click', function () {
      if (!confirm('Apagar todo o histórico deste navegador?')) return;
      estado.historico = []; salvar(); desenharHistorico();
    });
    $('#exportar').addEventListener('click', exportar);
    $('#importar').addEventListener('change', function () { if (this.files[0]) importar(this.files[0]); });
    window.addEventListener('resize', atualizar);

    abrirAba(location.hash.slice(1));
    document.fonts.ready.then(atualizar);
  }

  iniciar();
})();
