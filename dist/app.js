'use strict';

const productsByProfile = {
  company: {
    label: 'e-CNPJ', audience: 'Pessoa jurídica',
    uses: 'Para identificar sua empresa em sistemas compatíveis, emitir documentos fiscais ou acessar serviços empresariais.',
    prices: { file: 199, token: 299, cloud: 229 }
  },
  person: {
    label: 'e-CPF', audience: 'Pessoa física',
    uses: 'Para identificar você como pessoa física, assinar documentos e acessar serviços compatíveis.',
    prices: { file: 119, token: 229, cloud: 149 }
  }
};

const formats = {
  file: {
    label: 'A1', badge: 'Arquivo digital', storage: 'Arquivo instalado em ambiente compatível', validity: '12 meses',
    short: 'Instale em um ambiente compatível e use o certificado como arquivo digital.',
    reason: 'O A1 é uma opção quando o sistema que você usa aceita certificado em arquivo.'
  },
  token: {
    label: 'A3', badge: 'Token físico', storage: 'Token criptográfico', validity: '24 meses',
    short: 'Use o certificado com um token físico em um computador compatível.',
    reason: 'O A3 em token é uma opção se você prefere conectar uma mídia física ao computador.'
  },
  cloud: {
    label: 'A3 em nuvem', badge: 'Nuvem', storage: 'Acesso pelo aplicativo do provedor', validity: '12 meses',
    short: 'Autorize o uso pelo aplicativo do provedor em serviços e dispositivos compatíveis.',
    reason: 'O A3 em nuvem é uma opção para quem quer autorizar o uso pelo aplicativo, em dispositivos compatíveis.'
  }
};

const list = document.querySelector('#products');
const status = document.querySelector('#catalog-status');
const filters = [...document.querySelectorAll('[data-filter]')];
const flow = document.querySelector('.flow');
const content = document.querySelector('#flow-content');
const menu = document.querySelector('#mobile-menu');
const menuToggle = document.querySelector('.menu-toggle');
const header = document.querySelector('.site-header');
const scrollProgress = document.querySelector('.scroll-progress');
const art = document.querySelector('.hero-visual');
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let selectedProfile = 'company';
let state;
let opener;
let returnY;
let scrollFrame;

function getProduct(profileKey, formatKey) {
  const profile = productsByProfile[profileKey];
  const format = formats[formatKey];
  return { ...format, name: `${profile.label} ${format.label}`, audience: profile.audience,
    uses: profile.uses, price: money.format(profile.prices[formatKey]) };
}

function renderCatalog(profileKey, announce = true) {
  selectedProfile = profileKey;
  list.innerHTML = Object.keys(formats).map((key) => {
    const product = getProduct(profileKey, key);
    return `<article class="product">
      <div class="product-top"><span class="product-icon ${key}" aria-hidden="true"><i></i></span><span class="product-format">${product.badge}</span></div>
      <h3>${product.name}</h3><p>${product.short}</p>
      <div class="product-meta"><span class="product-price">${product.price}</span><span>· ${product.validity}</span></div>
      <button type="button" class="button button-dark" data-product="${key}" aria-controls="painel-certificados" aria-label="Ver detalhes de ${product.name}">Ver detalhes</button>
    </article>`;
  }).join('');
  for (const filter of filters) filter.setAttribute('aria-pressed', String(filter.dataset.filter === profileKey));
  if (announce) {
    status.textContent = `3 opções de ${productsByProfile[profileKey].label} disponíveis na demonstração.`;
    enter(list);
  }
}

function option(action, value, title, description) {
  return `<button type="button" class="flow-option" data-action="${action}" data-value="${value}"><strong>${title}</strong><span>${description}</span></button>`;
}

function action(name, label, primary = true, value = '') {
  return `<button type="button" class="button ${primary ? 'button-dark' : 'button-dark-outline'}" data-action="${name}" data-value="${value}">${label}</button>`;
}

function actions(...buttons) {
  return `<div class="flow-actions">${buttons.join('')}</div>`;
}

function note(text) {
  return `<p class="flow-note">${text}</p>`;
}

function orderRows(rows) {
  return `<dl class="order-lines">${rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
}

function writeScreen(label, title, body) {
  const opening = flow.hidden;
  content.innerHTML = `<p class="eyebrow"><span></span>${label}</p><h2 id="flow-title">${title}</h2>${body}`;
  flow.hidden = false;
  const titleElement = content.querySelector('h2');
  focusWithoutScroll(titleElement);
  const titleTop = titleElement.getBoundingClientRect().top;
  if (opening || titleTop < header.offsetHeight || titleTop > innerHeight * .7) moveTo(flow);
  enter(content);
}

function renderGuide() {
  if (!state.profile) {
    writeScreen('Assistente de escolha', 'O que você precisa fazer?', `<div class="flow-options">
      ${option('guide-profile', 'company', 'Usar em nome da minha empresa', 'Emitir documentos fiscais ou acessar serviços que pedem CNPJ.')}
      ${option('guide-profile', 'person', 'Usar em meu próprio nome', 'Assinar documentos ou acessar sistemas que pedem CPF.')}
      </div>${note('Antes de comprar, confirme com o seu sistema se ele exige certificado digital e quais modelos aceita.')}`);
    return;
  }
  if (!state.format) {
    writeScreen('Assistente de escolha', 'Como você prefere usar?', `<div class="flow-options">
      ${option('guide-format', 'file', 'Em arquivo', 'Instalar em um ambiente compatível.')}
      ${option('guide-format', 'token', 'Com token físico', 'Conectar uma mídia ao computador.')}
      ${option('guide-format', 'cloud', 'Pela nuvem', 'Autorizar pelo aplicativo do provedor.')}
      </div>${actions(action('guide-reset', 'Voltar', false))}`);
    return;
  }
  const product = getProduct(state.profile, state.format);
  writeScreen('Sugestão de certificado', product.name, `<p>${product.uses}</p><p>${product.reason}</p>
    ${note('Sugestão inicial. Confira a compatibilidade e as exigências do seu sistema antes de escolher.')}
    ${actions(action('buy-details', 'Ver detalhes'), action('guide-format-reset', 'Mudar formato', false))}`);
}

function renderRenewal() {
  const label = 'Renovação demonstrativa';
  if (!state.validity) {
    writeScreen(label, 'Seu certificado ainda está válido?', `<div class="flow-options">
      ${option('renew-status', 'valid', 'Sim, ainda está válido', 'Veja o que conferir para renovar antes do vencimento.')}
      ${option('renew-status', 'expired', 'Não, já venceu', 'Veja como iniciar uma nova emissão.')}
      </div>${note('Você pode testar a orientação sem informar CPF, CNPJ ou número do certificado.')}`);
    return;
  }
  const valid = state.validity === 'valid';
  writeScreen(label, valid ? 'Confira sua opção de renovação' : 'Verifique uma nova emissão',
    `<p>${valid ? 'Confirme com o atendimento quais modalidades de renovação estão disponíveis para seu modelo. Ter um certificado válido pode facilitar o processo.' : 'Como o prazo já acabou, confira com o atendimento se será necessário validar sua identidade novamente e como agendar essa etapa.'}</p>
    ${note('Na operação real, o canal de atendimento confirma a elegibilidade e orienta sobre os documentos necessários.')}
    ${actions(action('catalog', 'Ver modelos disponíveis'), action('renew-reset', 'Voltar', false))}`);
}

function renderPurchase() {
  const product = getProduct(state.profile, state.format);
  if (state.stage === 'details') {
    writeScreen('Detalhes do certificado', product.name, `<p>${product.uses} ${product.short}</p>
      ${orderRows([['Titular', product.audience], ['Armazenamento', product.storage], ['Validade ilustrativa', product.validity], ['Preço demonstrativo', product.price]])}
      ${actions(action('buy-validate', 'Escolher este certificado'), state.origin === 'guide' ? action('guide', 'Voltar à sugestão', false) : action('close', 'Voltar ao catálogo', false))}`);
    return;
  }
  if (state.stage === 'validation') {
    writeScreen('Pedido demonstrativo', 'Como prefere validar sua identidade?', `<p>Escolha uma modalidade para ver como ela aparece no resumo da compra.</p><div class="flow-options">
      ${option('buy-review', 'remota', 'Validação remota', 'A equipe orienta o envio de documentos e o atendimento por vídeo, quando disponível.')}
      ${option('buy-review', 'presencial', 'Validação presencial', 'A equipe orienta o agendamento em um ponto de atendimento.')}
      </div>${note('As opções servem para a demonstração. A disponibilidade real é confirmada no atendimento.')}
      ${actions(action('buy-details', 'Voltar', false))}`);
    return;
  }
  if (state.stage === 'review') {
    writeScreen('Pedido demonstrativo', 'Revise seu pedido', `${orderRows([
      ['Certificado', product.name], ['Validade ilustrativa', product.validity], ['Validação escolhida', state.validation], ['Total demonstrativo', product.price]
    ])}${note('Esta é uma simulação. Nenhum pagamento será solicitado e seus dados pessoais não serão coletados.')}
    ${actions(action('buy-finish', 'Concluir simulação'), action('buy-validate', 'Alterar validação', false))}`);
    return;
  }
  writeScreen('Demonstração', 'Simulação concluída', `<p>Você chegou ao fim da jornada demonstrativa de ${product.name}. Em uma compra real, a confirmação do pagamento vem antes da validação e da emissão.</p>
    <ol class="review-list"><li>Receber as orientações da modalidade escolhida.</li><li>Validar a identidade do titular ou responsável.</li><li>Emitir e ativar o certificado.</li></ol>
    ${actions(action('catalog', 'Voltar aos certificados'))}`);
}

function renderPartners() {
  writeScreen('Parcerias', 'Revenda de certificados digitais', `<p>Um caminho para escritórios contábeis e empresas que querem oferecer certificados aos próprios clientes.</p>
    <ol class="review-list"><li>Entender os modelos disponíveis para revenda.</li><li>Consultar as condições comerciais com a JCL.</li><li>Definir como encaminhar e acompanhar os pedidos.</li></ol>
    ${note('No site comercial, esta etapa encaminha ao atendimento da JCL. Esta versão é uma demonstração do fluxo.')}
    ${actions(action('close', 'Voltar ao site'))}`);
}

function closeMenu() {
  menu.hidden = true;
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Abrir menu');
}

function openFlow(kind, trigger) {
  returnY = scrollY;
  opener = menu.contains(trigger) ? menuToggle : trigger;
  closeMenu();
  flow.hidden = true;
  document.querySelector(`[data-flow-slot="${kind}"]`).append(flow);
  if (kind === 'product') {
    state = { profile: selectedProfile, format: trigger.dataset.product, stage: 'details', origin: 'catalog' };
    renderPurchase();
  } else {
    state = kind === 'guide' ? { origin: 'guide' } : {};
    if (kind === 'guide') renderGuide();
    if (kind === 'renew') renderRenewal();
    if (kind === 'partner') renderPartners();
  }
}

function closeFlow(restoreFocus = true) {
  const target = opener?.isConnected ? opener : filters.find((filter) => filter.dataset.filter === selectedProfile);
  opener = null;
  flow.hidden = true;
  if (!restoreFocus || !target) return;
  focusWithoutScroll(target);
  if (header.contains(target)) {
    scrollPage(returnY);
  } else {
    moveTo(target.closest('.product') ?? target);
  }
}

const flowActions = {
  catalog() {
    closeFlow(false);
    focusWithoutScroll(document.querySelector('#catalog-title'));
    moveTo(document.querySelector('#certificados'));
  },
  guide: renderGuide,
  'guide-profile'(value) { state.profile = value; renderGuide(); },
  'guide-reset'() { state.profile = undefined; renderGuide(); },
  'guide-format'(value) { state.format = value; renderGuide(); },
  'guide-format-reset'() { state.format = undefined; renderGuide(); },
  'renew-status'(value) { state.validity = value; renderRenewal(); },
  'renew-reset'() { state.validity = undefined; renderRenewal(); },
  'buy-details'() { state.stage = 'details'; renderPurchase(); },
  'buy-validate'() { state.stage = 'validation'; renderPurchase(); },
  'buy-review'(value) { state.validation = value; state.stage = 'review'; renderPurchase(); },
  'buy-finish'() { state.stage = 'done'; renderPurchase(); }
};

renderCatalog(selectedProfile, false);
for (const trigger of document.querySelectorAll('[data-open]')) trigger.setAttribute('aria-controls', flow.id);
for (const filter of filters) filter.addEventListener('click', () => {
  if (filter.dataset.filter !== selectedProfile) renderCatalog(filter.dataset.filter);
});

function focusWithoutScroll(element) {
  if (element.tabIndex < 0 && !element.hasAttribute('tabindex')) element.setAttribute('tabindex', '-1');
  element.focus({ preventScroll: true });
}

function cancelPageScroll() {
  if (scrollFrame === undefined) return;
  cancelAnimationFrame(scrollFrame);
  scrollFrame = undefined;
}

function scrollPage(position) {
  cancelPageScroll();
  const start = scrollY;
  const end = Math.max(0, Math.min(position, document.documentElement.scrollHeight - innerHeight));
  const distance = end - start;
  if (reducedMotion.matches || Math.abs(distance) < 3) {
    window.scrollTo({ top: end, behavior: 'instant' });
    return;
  }

  const duration = Math.max(380, Math.min(1040, 275 + Math.abs(distance) * .19));
  const startedAt = performance.now();
  const frame = (now) => {
    const elapsed = Math.max(0, Math.min(1, (now - startedAt) / duration));
    const eased = elapsed ** 2 * (3 - 2 * elapsed);
    window.scrollTo({ top: start + distance * eased, behavior: 'instant' });
    scrollFrame = elapsed < 1 ? requestAnimationFrame(frame) : undefined;
  };
  scrollFrame = requestAnimationFrame(frame);
}

function moveTo(target) {
  const top = target === document.body ? 0 : scrollY + target.getBoundingClientRect().top - header.offsetHeight - 16;
  scrollPage(top);
}

const pageScrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
addEventListener('wheel', cancelPageScroll, { passive: true });
addEventListener('pointerdown', cancelPageScroll, { passive: true });
addEventListener('popstate', cancelPageScroll);

document.addEventListener('click', (event) => {
  const trigger = event.target.closest('[data-open], [data-product]');
  if (trigger) {
    openFlow(trigger.dataset.open ?? 'product', trigger);
    return;
  }
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  const hash = link.getAttribute('href');
  const target = document.getElementById(hash.slice(1));
  if (!target) return;
  closeMenu();
  if (location.hash !== hash) {
    try { history.pushState(history.state, '', hash); } catch { return; }
  }
  event.preventDefault();
  focusWithoutScroll(document.getElementById(target.getAttribute('aria-labelledby')) ?? target);
  moveTo(target);
});
content.addEventListener('click', (event) => {
  const trigger = event.target.closest('[data-action]');
  if (!trigger) return;
  if (trigger.dataset.action === 'close') closeFlow();
  else flowActions[trigger.dataset.action](trigger.dataset.value);
});
flow.querySelector('.flow-close').addEventListener('click', () => closeFlow());

menuToggle.addEventListener('click', () => {
  if (!menu.hidden) { closeMenu(); return; }
  menu.hidden = false;
  menuToggle.setAttribute('aria-expanded', 'true');
  menuToggle.setAttribute('aria-label', 'Fechar menu');
});
document.addEventListener('keydown', (event) => {
  if (pageScrollKeys.has(event.key)) cancelPageScroll();
  if (event.key !== 'Escape') return;
  if (!menu.hidden) { closeMenu(); menuToggle.focus(); }
  else if (!flow.hidden && flow.contains(document.activeElement)) closeFlow();
});
matchMedia('(max-width: 760px)').addEventListener('change', closeMenu);

const animated = new Map();
function enter(element, delay = 0) {
  if (reducedMotion.matches || !element.animate) return;
  animated.get(element)?.cancel();
  const motion = element.animate([{ opacity: .59, transform: 'translateY(18px)' },
    { opacity: 1, transform: 'none' }], { duration: 575, delay, fill: 'backwards', easing: 'cubic-bezier(.18,.65,.24,1)' });
  animated.set(element, motion);
  motion.finished.catch(() => {}).finally(() => {
    if (animated.get(element) === motion) animated.delete(element);
  });
}

const precisePointer = matchMedia('(hover: hover) and (pointer: fine)');
let tiltFrame;
let pointer;

function resetTilt() {
  cancelAnimationFrame(tiltFrame);
  tiltFrame = undefined;
  art.style.removeProperty('--tilt-x');
  art.style.removeProperty('--tilt-y');
}

art.addEventListener('pointermove', (event) => {
  if (reducedMotion.matches || !precisePointer.matches) return;
  pointer = { x: event.clientX, y: event.clientY };
  if (tiltFrame !== undefined) return;
  tiltFrame = requestAnimationFrame(() => {
    tiltFrame = undefined;
    const bounds = art.getBoundingClientRect();
    const x = (pointer.x - bounds.left) / bounds.width - .5;
    const y = (pointer.y - bounds.top) / bounds.height - .5;
    art.style.setProperty('--tilt-x', `${-11 + x * 24}deg`);
    art.style.setProperty('--tilt-y', `${9 - y * 22}deg`);
  });
});
art.addEventListener('pointerleave', resetTilt);
precisePointer.addEventListener('change', resetTilt);
reducedMotion.addEventListener('change', () => {
  resetTilt();
  cancelPageScroll();
  if (reducedMotion.matches) for (const motion of animated.values()) motion.cancel();
  requestScrollEffects();
});

if ('IntersectionObserver' in window) {
  const reveals = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      reveals.unobserve(entry.target);
      if (!entry.target.contains(document.activeElement)) enter(entry.target);
    }
  }, { threshold: .12 });
  for (const section of document.querySelectorAll('[data-reveal]')) reveals.observe(section);
}
let effectsFrame;
let heroDrift;
function updateScrollEffects() {
  effectsFrame = undefined;
  const top = scrollY;
  const maxScroll = document.documentElement.scrollHeight - innerHeight;
  const progress = maxScroll > 0 ? top / maxScroll : 0;
  header.classList.toggle('scrolled', top > 18);
  scrollProgress.style.transform = `scaleX(${Math.max(0, Math.min(1, progress))})`;
  const drift = reducedMotion.matches ? 0 : Math.min(top / innerHeight, 1) * 11;
  if (heroDrift !== drift) {
    art.style.setProperty('--orbit-drift', `${drift}deg`);
    heroDrift = drift;
  }
}
function requestScrollEffects() {
  if (effectsFrame === undefined) effectsFrame = requestAnimationFrame(updateScrollEffects);
}
addEventListener('scroll', requestScrollEffects, { passive: true });
addEventListener('resize', requestScrollEffects);
if ('ResizeObserver' in window) new ResizeObserver(requestScrollEffects).observe(document.body);
requestScrollEffects();
for (const [index, element] of [...document.querySelector('.hero-copy').children].entries()) enter(element, index * 48);
