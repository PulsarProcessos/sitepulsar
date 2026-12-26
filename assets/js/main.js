/* ==========================================================
   Pulsar · comportamento do site
   1) Monta os links de WhatsApp a partir de data-wa
   2) Formulário "Sob medida": monta a mensagem e abre o WhatsApp.
      Se config.leadEndpoint estiver preenchido, também grava uma cópia
      no sistema Pulsar principal (opcional, ver CLAUDE.md seção 6).
   ========================================================== */
(function () {
  'use strict';
  var cfg = window.PULSAR_CONFIG || {};

  /* ---------- 1. WhatsApp ----------
     Qualquer <a data-wa="mensagem"> vira um link wa.me com o número do
     config.js e a mensagem informada (ou a padrão, se data-wa estiver vazio). */
  function linkWhatsApp(mensagem) {
    var texto = mensagem || cfg.whatsappMensagemPadrao || '';
    return 'https://wa.me/' + (cfg.whatsappNumero || '') + '?text=' + encodeURIComponent(texto);
  }
  document.querySelectorAll('a[data-wa]').forEach(function (a) {
    a.href = linkWhatsApp(a.getAttribute('data-wa'));
    a.target = '_blank';
    a.rel = 'noopener';
  });

  /* ---------- 2. Formulário "Sob medida" ---------- */
  var form = document.getElementById('form-orcamento');
  if (!form) return;
  var caixaSucesso = document.getElementById('form-sucesso');
  var linkManual = document.getElementById('form-wa-manual');
  var erro = document.getElementById('form-erro');

  function mostrarErro(msg) { erro.textContent = msg; erro.hidden = false; }

  function montarMensagem(d) {
    return 'Olá, Pulsar! Quero um orçamento sob medida.\n\n' +
      '*Nome:* ' + d.nome + '\n' +
      '*Empresa:* ' + d.empresa + '\n' +
      '*Telefone:* ' + d.telefone + '\n' +
      '*E-mail:* ' + d.email + '\n\n' +
      '*O que preciso:*\n' + d.mensagem;
  }

  // Cópia opcional no sistema Pulsar. Não bloqueia nem atrasa o WhatsApp.
  function gravarNoSistema(d) {
    if (!cfg.leadEndpoint) return;
    try {
      fetch(cfg.leadEndpoint, {
        method: 'POST',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          'apikey': cfg.supabaseAnonKey || '',
          'Authorization': 'Bearer ' + (cfg.supabaseAnonKey || '')
        },
        body: JSON.stringify(d)
      }).catch(function () { /* o WhatsApp já abriu; falha aqui não perde o contato */ });
    } catch (e) { /* idem */ }
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    erro.hidden = true;

    var d = {
      nome: form.nome.value.trim(),
      empresa: form.empresa.value.trim(),
      telefone: form.telefone.value.trim(),
      email: form.email.value.trim(),
      mensagem: form.mensagem.value.trim(),
      origem: cfg.origem || 'site-pulsar',
      pagina: location.pathname,
      site_url: form.site_url.value // honeypot: humanos deixam vazio
    };

    if (!d.nome || !d.empresa || !d.telefone || !d.email || !d.mensagem) {
      mostrarErro('Preencha todos os campos, por favor.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) {
      mostrarErro('Confira o e-mail, por favor.');
      form.email.focus();
      return;
    }
    if (d.site_url) { // robô: finge sucesso e não faz nada
      form.hidden = true; caixaSucesso.hidden = false; return;
    }

    var link = linkWhatsApp(montarMensagem(d));
    // Abre o WhatsApp dentro do clique (evita bloqueio de pop-up).
    window.open(link, '_blank', 'noopener');
    if (linkManual) linkManual.href = link;

    gravarNoSistema(d);

    form.hidden = true;
    caixaSucesso.hidden = false;
  });

  var novo = document.getElementById('form-novo');
  if (novo) novo.addEventListener('click', function () {
    form.reset();
    caixaSucesso.hidden = true;
    form.hidden = false;
    form.nome.focus();
  });
})();
