// Desenho dos documentos. Cada função devolve HTML com medidas em milímetros,
// o mesmo usado na tela, na impressão e no PDF.
(function () {
  'use strict';

  var CARTAO = { l: 85.6, a: 54 };       // ISO/IEC 7810 ID-1, o tamanho do RG e da CNH
  var A4 = { l: 210, a: 297 };

  var TEMAS = {
    floresta:  { nome: 'Verde floresta',   escuro: '#14332a', medio: '#21503f', acento: '#c9a14f', claro: '#f4f7f1' },
    marinho:   { nome: 'Marinho e ouro',   escuro: '#1d2a44', medio: '#33476f', acento: '#c9a14f', claro: '#fbf8f1' },
    esmeralda: { nome: 'Esmeralda e ouro', escuro: '#133f34', medio: '#24604f', acento: '#c9a14f', claro: '#f7f6ef' },
    vinho:     { nome: 'Vinho e ouro',     escuro: '#4b1824', medio: '#712a3a', acento: '#d4a95c', claro: '#fbf6f2' },
    terracota: { nome: 'Terracota',        escuro: '#5a2e1c', medio: '#8c4d30', acento: '#e2b46c', claro: '#fcf7f0' },
    grafite:   { nome: 'Grafite e prata',  escuro: '#23272f', medio: '#3d4450', acento: '#aeb9c7', claro: '#f6f7f9' }
  };

  // Silhueta genérica (cabeça e ombros) para quem ainda não tem foto. Desenho próprio, livre para usar.
  var SILHUETA = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160">'
    + '<defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9ece9"/><stop offset="1" stop-color="#d5dad5"/></linearGradient></defs>'
    + '<rect width="120" height="160" fill="url(#f)"/>'
    + '<ellipse cx="60" cy="64" rx="25" ry="29" fill="#a9b2ab"/>'
    + '<path d="M50 88h20v14H50z" fill="#a9b2ab"/>'
    + '<path d="M6 160c0-30 18-52 54-56 36 4 54 26 54 56z" fill="#a9b2ab"/></svg>');

  var DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  var MESES_CURTOS = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho',
    'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var MINUSCULAS = ['de', 'da', 'do', 'das', 'dos', 'e'];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function maiusc(s) { return String(s || '').toLocaleUpperCase('pt-BR'); }

  function dataBr(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
  }
  function dataExtenso(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? Number(m[3]) + ' de ' + MESES[Number(m[2]) - 1] + ' de ' + m[1] : '';
  }
  /** "MARIA DAS DORES" -> "Maria das Dores" */
  function nomeProprio(nome) {
    return String(nome || '').trim().toLocaleLowerCase('pt-BR').split(/\s+/).map(function (p, i) {
      if (i > 0 && MINUSCULAS.indexOf(p) >= 0) return p;
      return p.charAt(0).toLocaleUpperCase('pt-BR') + p.slice(1);
    }).join(' ');
  }

  /** Mistura duas cores #rrggbb (p = 0..1 da segunda). */
  function misturar(a, b, p) {
    var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
    var c = [16, 8, 0].map(function (s) {
      var u = (x >> s) & 255, v = (y >> s) & 255;
      return Math.round(u + (v - u) * p);
    });
    return '#' + c.map(function (n) { return ('0' + n.toString(16)).slice(-2); }).join('');
  }

  function tema(org) {
    if (org.tema === 'personalizado') {
      var e = org.corEscura || '#1d2a44', a = org.corAcento || '#c9a14f';
      return { escuro: e, medio: misturar(e, '#ffffff', 0.18), acento: a, claro: misturar(a, '#ffffff', 0.93) };
    }
    return TEMAS[org.tema] || TEMAS.floresta;
  }
  function varsTema(org) {
    var t = tema(org);
    return '--escuro:' + t.escuro + ';--medio:' + t.medio + ';--acento:' + t.acento + ';--claro:' + t.claro + ';';
  }

  function qrSvg(texto) {
    if (typeof qrcode !== 'function') return '';
    if (qrcode.stringToBytesFuncs && qrcode.stringToBytesFuncs['UTF-8']) {
      qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
    }
    var qr = qrcode(0, 'M');
    qr.addData(texto);
    qr.make();
    var n = qr.getModuleCount(), d = '';
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) if (qr.isDark(r, c)) d += 'M' + c + ' ' + r + 'h1v1h-1z';
    }
    return '<svg viewBox="-1 -1 ' + (n + 2) + ' ' + (n + 2) + '" shape-rendering="crispEdges">'
      + '<rect x="-1" y="-1" width="' + (n + 2) + '" height="' + (n + 2) + '" fill="#fff"/>'
      + '<path d="' + d + '" fill="#111"/></svg>';
  }

  function iniciais(org) {
    var s = (org.sigla || '').trim();
    if (s) return esc(maiusc(s).slice(0, 3));
    var p = (org.nome || 'Org').trim().split(/\s+/).filter(function (w) { return MINUSCULAS.indexOf(w.toLowerCase()) < 0; });
    return esc(maiusc(p.slice(0, 2).map(function (w) { return w.charAt(0); }).join('')));
  }
  /** Logo enviado ou, sem ele, um selo com as iniciais. */
  function logo(org, classe) {
    if (org.logo) return '<img class="' + classe + '" src="' + org.logo + '" alt="">';
    return '<span class="' + classe + ' selo-iniciais"><span>' + iniciais(org) + '</span></span>';
  }

  function assinaturas(org, classe) {
    var lista = (org.assinaturas || []).filter(function (a) { return a && (a.nome || a.imagem); });
    if (!lista.length) return '';
    return '<div class="' + classe + ' qtd-' + lista.length + '">' + lista.map(function (a) {
      return '<div class="ass"><div class="ass-img">' + (a.imagem ? '<img src="' + a.imagem + '" alt="">' : '') + '</div>'
        + '<strong>' + esc(a.nome) + '</strong><span>' + esc(a.cargo) + '</span></div>';
    }).join('') + '</div>';
  }

  // ---------------------------------------------------------------- carteirinha

  function cartaoFrente(c, org) {
    var nome = maiusc(c.nome) || 'NOME DA PESSOA';
    var classeNome = nome.length > 32 ? 'muito-longo' : nome.length > 22 ? 'longo' : '';
    var linhaCima = org.sobrenome ? '<span class="cab-1">' + esc(maiusc(org.sobrenome)) + '</span>' : '';
    return '<div class="cartao cartao-frente"><div class="area">'
      + (org.logo ? '<div class="dagua" aria-hidden="true">' + logo(org, 'dagua-logo') + '</div>' : '')
      + '<svg class="onda" viewBox="0 0 856 540" preserveAspectRatio="none" aria-hidden="true">'
      + '<path d="M380 560 C 590 520, 760 430, 880 230 L 880 290 C 770 470, 610 548, 440 585 Z" fill="var(--acento)" opacity=".9"/>'
      + '<path d="M500 585 C 650 545, 790 470, 880 350 L 880 366 C 795 482, 668 556, 530 592 Z" fill="var(--acento)" opacity=".45"/></svg>'
      + '<header class="cab">' + logo(org, 'cab-logo')
      + '<div class="cab-textos">' + linhaCima + '<strong class="cab-2">' + esc(maiusc(org.nome) || 'NOME DA ORGANIZAÇÃO') + '</strong></div>'
      + '<span class="etiqueta">' + esc(maiusc(c.titulo || 'Carteira de Membro')) + '</span></header>'
      + '<div class="foto">' + '<img src="' + (c.foto || SILHUETA) + '" alt="">' + '</div>'
      + '<div class="campos">'
      + '<div class="campo campo-nome"><span class="rot">Nome</span><span class="val ' + classeNome + '">' + esc(nome) + '</span></div>'
      + '<div class="linha">'
      + '<div class="campo"><span class="rot">Cargo</span><span class="val">' + esc(maiusc(c.cargo || 'Membro')) + '</span></div>'
      + (c.funcao ? '<div class="campo"><span class="rot">Função</span><span class="val">' + esc(maiusc(c.funcao)) + '</span></div>' : '')
      + '</div>'
      + '<div class="linha">'
      + '<div class="campo"><span class="rot">Registro</span><span class="val registro">' + esc(c.registro || '—') + '</span></div>'
      + '<div class="campo"><span class="rot">Válida até</span><span class="val destaque">' + esc(dataBr(c.validade) || '—') + '</span></div>'
      + '</div></div>'
      + '</div></div>';
  }

  function textoQrCartao(c, org) {
    return [org.nome, c.titulo || 'Carteira de Membro', 'Nome: ' + (c.nome || ''),
      c.cargo ? 'Cargo: ' + c.cargo : '', 'Registro: ' + (c.registro || ''),
      c.validade ? 'Válida até: ' + dataBr(c.validade) : ''].filter(Boolean).join('\n');
  }

  function cartaoVerso(c, org) {
    var dados = [
      ['Nascimento', dataBr(c.nascimento)], ['Documento', c.documento],
      ['Membro desde', dataBr(c.desde)], ['Emissão', dataBr(c.emissao)]
    ];
    return '<div class="cartao cartao-verso"><div class="area">'
      + '<div class="verso-topo"><strong>Identificação</strong><span>' + esc(nomeProprio(c.nome) || 'Nome da pessoa') + '</span></div>'
      + '<div class="verso-meio">'
      + '<div class="dados">' + dados.map(function (d) {
        return '<div class="dado"><span class="rot">' + d[0] + '</span><span class="val">' + esc(d[1] || '—') + '</span></div>';
      }).join('') + '</div>'
      + '<div class="qr-caixa"><div class="qr">' + qrSvg(textoQrCartao(c, org)) + '</div><span>' + esc(c.registro || '') + '</span></div>'
      + '</div>'
      + assinaturas(org, 'ass-cartao')
      + '<footer class="verso-rodape">' + logo(org, 'rodape-logo')
      + '<div>' + (org.frase ? '<p class="frase">' + esc(org.frase) + '</p>' : '')
      + '<p class="contato">' + esc(org.contato || org.nome || '') + '</p></div>'
      + '<p class="aviso-uso">Documento pessoal e intransferível.</p></footer>'
      + '</div></div>';
  }

  /** Páginas do PDF/impressão da carteirinha. formato: 'cartao' (2 páginas do tamanho do cartão) ou 'a4'. */
  function paginasCartao(c, org, formato) {
    var v = varsTema(org);
    if (formato === 'a4') {
      return [{ l: A4.l, a: A4.a, html:
        '<section class="pagina pagina-a4-cartao" style="' + v + 'width:' + A4.l + 'mm;height:' + A4.a + 'mm">'
        + '<div class="par-recorte"><div class="celula">' + cartaoFrente(c, org) + '</div><div class="celula">' + cartaoVerso(c, org) + '</div></div>'
        + '<p class="instrucao">Recorte nas linhas tracejadas. Frente à esquerda, verso à direita: dobre ou cole costas com costas e plastifique.</p>'
        + '</section>' }];
    }
    return [cartaoFrente(c, org), cartaoVerso(c, org)].map(function (face) {
      return { l: CARTAO.l, a: CARTAO.a, html:
        '<section class="pagina pagina-cartao" style="' + v + 'width:' + CARTAO.l + 'mm;height:' + CARTAO.a + 'mm">' + face + '</section>' };
    });
  }

  /** Só as duas faces, para a vitrine. */
  function facesCartao(c, org) {
    return '<div class="faces" style="' + varsTema(org) + '">' + cartaoFrente(c, org) + cartaoVerso(c, org) + '</div>';
  }

  // ---------------------------------------------------------------- certificado

  /** "IEX-2026-0007" -> "IEX-2026-0008" (soma no último número, mantendo os zeros). */
  function somarRegistro(reg, n) {
    var m = /^(.*?)(\d+)(\D*)$/.exec(reg || '');
    if (!m) return reg ? reg + '-' + (n + 1) : '';
    var num = String(Number(m[2]) + n);
    while (num.length < m[2].length) num = '0' + num;
    return m[1] + num + m[3];
  }

  function nomesCertificado(cert) {
    var nomes = String(cert.nomes || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    return nomes.length ? nomes : [''];
  }

  function cantos() {
    var p = '<path d="M2 2 H34 M2 2 V34" stroke-width="1.6"/><path d="M7 7 H26 M7 7 V26" stroke-width=".7"/>'
      + '<path d="M7 7 C 15 7, 18 12, 16 17 C 14 21, 9 19, 11 15 C 12.5 12, 17 13.5, 19 16" stroke-width=".8"/>'
      + '<circle cx="2" cy="2" r="2.2" stroke="none" fill="var(--acento)"/>';
    return ['tl', 'tr', 'bl', 'br'].map(function (k) {
      return '<svg class="canto canto-' + k + '" viewBox="0 0 40 40" fill="none" stroke="var(--acento)">' + p + '</svg>';
    }).join('');
  }

  function certificado(cert, org, nome, registro) {
    var data = dataExtenso(cert.data);
    var subs = {
      nome: nome || 'Nome da Pessoa', data: data, registro: registro,
      organizacao: org.nome || '', carga: cert.carga || ''
    };
    var texto = esc(cert.texto || '').replace(/\{(nome|data|registro|organizacao|carga)\}/g, function (_, k) {
      return '<b>' + esc(subs[k]) + '</b>';
    }).replace(/\r?\n/g, '<br>');
    var mostraCarga = cert.carga && !/\{carga\}/.test(cert.texto || '');
    var nomeFmt = cert.letra === 'classica' ? maiusc(subs.nome) : nomeProprio(subs.nome);
    var classeNome = 'nome-' + (cert.letra === 'classica' ? 'classica' : 'cursiva') + (nomeFmt.length > 34 ? ' longo' : '');
    var local = [cert.cidade, data].filter(Boolean).join(', ');
    var qrTexto = [org.nome, [cert.titulo, cert.subtitulo].filter(Boolean).join(' '), 'Nome: ' + subs.nome,
      'Registro: ' + registro, data ? 'Data: ' + dataBr(cert.data) : ''].filter(Boolean).join('\n');
    var moldura = cert.moldura || 'classica';

    return '<section class="pagina certificado moldura-' + moldura + '" style="' + varsTema(org) + 'width:297mm;height:210mm">'
      + (org.logo ? '<div class="fundo-cert" aria-hidden="true">' + logo(org, 'cert-dagua') + '</div>' : '')
      + '<div class="borda-externa" aria-hidden="true"></div><div class="borda-interna" aria-hidden="true"></div>'
      + (moldura === 'ornamentada' ? cantos() : '')
      + (moldura === 'moderna' ? '<div class="faixa-lateral" aria-hidden="true">' + logo(org, 'faixa-logo') + (org.logo && org.sigla ? '<span>' + esc(maiusc(org.sigla)) + '</span>' : '') + '</div>' : '')
      + '<div class="cert-conteudo">'
      + (moldura === 'moderna' ? '' : logo(org, 'cert-logo'))
      + '<p class="cert-org">' + esc(maiusc([org.sobrenome, org.nome].filter(Boolean).join(' · ')) || 'NOME DA ORGANIZAÇÃO') + '</p>'
      + '<h1 class="cert-titulo">' + esc(maiusc(cert.titulo || 'Certificado')) + '</h1>'
      + (cert.subtitulo ? '<p class="cert-subtitulo">' + esc(cert.subtitulo) + '</p>' : '')
      + '<div class="ornamento" aria-hidden="true"><i></i><b></b><i></i></div>'
      + '<p class="cert-abertura">' + esc(cert.abertura || 'Certificamos que') + '</p>'
      + '<p class="cert-nome ' + classeNome + '">' + esc(nomeFmt) + '</p>'
      + '<p class="cert-texto">' + texto + '</p>'
      + (mostraCarga ? '<p class="cert-carga">Carga horária: ' + esc(cert.carga) + '</p>' : '')
      + (local ? '<p class="cert-local">' + esc(local) + '.</p>' : '')
      + assinaturas(org, 'ass-cert')
      + '</div>'
      + '<div class="cert-rodape"><span>Registro nº <b>' + esc(registro || '—') + '</b></span>'
      + (cert.qr ? '<div class="cert-qr">' + qrSvg(qrTexto) + '</div>' : '')
      + '</div>'
      + '</section>';
  }

  function paginasCertificado(cert, org) {
    return nomesCertificado(cert).map(function (nome, i) {
      return { l: 297, a: 210, nome: nome, registro: somarRegistro(cert.registro, i),
        html: certificado(cert, org, nome, somarRegistro(cert.registro, i)) };
    });
  }

  // ---------------------------------------------------------------- passe diário

  var PASSE = { l: 150, a: 58 };

  function textoQrPasse(p, org, nome, registro) {
    return ['PASSE DIÁRIO', org.nome, p.evento, 'Nome: ' + (nome || ''), p.tipo ? 'Acesso: ' + p.tipo : '',
      'Nº ' + registro, 'VÁLIDO SOMENTE EM ' + dataBr(p.data), p.horario ? 'Horário: ' + p.horario : '']
      .filter(Boolean).join('\n');
  }

  function passe(p, org, nome, registro) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(p.data || '');
    var dia = m ? m[3] : '--', mes = m ? MESES_CURTOS[Number(m[2]) - 1] : '---', ano = m ? m[1] : '----';
    var semana = m ? DIAS[new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getDay()] : '';
    var nomeFmt = nomeProprio(nome) || 'Nome da Pessoa';
    return '<div class="passe">'
      + '<div class="passe-corpo">'
      + '<header class="passe-cab">' + logo(org, 'passe-logo')
      + '<div class="passe-org"><span>' + esc(maiusc(org.sobrenome || '')) + '</span><strong>' + esc(maiusc(org.nome) || 'NOME DA ORGANIZAÇÃO') + '</strong></div>'
      + '<span class="passe-etiqueta">' + esc(maiusc(p.titulo || 'Passe Diário')) + '</span></header>'
      + '<div class="passe-meio">'
      + '<div class="passe-data"><b>' + dia + '</b><span>' + mes + ' ' + ano + '</span><small>' + esc(semana) + '</small></div>'
      + '<div class="passe-info">'
      + (p.evento ? '<p class="passe-evento">' + esc(p.evento) + '</p>' : '')
      + (p.local ? '<p class="passe-local">' + esc(p.local) + '</p>' : '')
      + '<p class="passe-nome">' + esc(nomeFmt) + '</p>'
      + '<div class="passe-linha">'
      + '<div><span class="rot">Acesso</span><span class="val">' + esc(maiusc(p.tipo || 'Visitante')) + '</span></div>'
      + '<div><span class="rot">Horário</span><span class="val">' + esc(p.horario || 'Dia todo') + '</span></div>'
      + '</div></div></div>'
      + '<p class="passe-aviso">Válido somente em <b>' + esc(dataBr(p.data) || '--/--/----') + '</b>. Pessoal e intransferível.</p>'
      + '</div>'
      + '<div class="passe-picote" aria-hidden="true"></div>'
      + '<div class="passe-canhoto">'
      + '<div class="passe-qr">' + qrSvg(textoQrPasse(p, org, nome, registro)) + '</div>'
      + '<span class="passe-num">Nº ' + esc(registro || '—') + '</span>'
      + '<span class="passe-dia">' + esc(dataBr(p.data)) + '</span>'
      + '</div></div>';
  }

  /** formato: 'ingresso' (uma página por passe) ou 'a4' (4 por folha, para recortar). */
  function paginasPasse(p, org, formato) {
    var v = varsTema(org);
    var itens = nomesCertificado(p).map(function (nome, i) {
      var reg = somarRegistro(p.registro, i);
      return { nome: nome, registro: reg, html: passe(p, org, nome, reg) };
    });
    if (formato === 'a4') {
      var paginas = [];
      for (var i = 0; i < itens.length; i += 4) {
        var grupo = itens.slice(i, i + 4);
        paginas.push({ l: A4.l, a: A4.a, itens: grupo, html:
          '<section class="pagina pagina-a4-passe" style="' + v + 'width:' + A4.l + 'mm;height:' + A4.a + 'mm">'
          + grupo.map(function (it) { return '<div class="celula">' + it.html + '</div>'; }).join('')
          + '<p class="instrucao">Recorte nas linhas tracejadas. O canhoto com o QR Code pode ser destacado na entrada.</p></section>' });
      }
      return paginas;
    }
    return itens.map(function (it) {
      return { l: PASSE.l, a: PASSE.a, itens: [it], html:
        '<section class="pagina pagina-passe" style="' + v + 'width:' + PASSE.l + 'mm;height:' + PASSE.a + 'mm">' + it.html + '</section>' };
    });
  }

  window.Documentos = {
    TEMAS: TEMAS, tema: tema, esc: esc, dataBr: dataBr, nomeProprio: nomeProprio,
    somarRegistro: somarRegistro, nomesCertificado: nomesCertificado,
    paginasCartao: paginasCartao, facesCartao: facesCartao, paginasCertificado: paginasCertificado,
    paginasPasse: paginasPasse, SILHUETA: SILHUETA, PASSE: PASSE
  };
})();
