//joaodaddy2//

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
const segmented = document.querySelector('[data-filters]');
const segmentThumb = segmented.querySelector('.segment-thumb');
let segmentMotion;
const flow = document.querySelector('.flow');
const content = document.querySelector('#flow-content');
const menu = document.querySelector('#mobile-menu');
const menuToggle = document.querySelector('.menu-toggle');
const header = document.querySelector('.site-header');
const scrollProgress = document.querySelector('.scroll-progress');
const useCases = {
  sign: ['Assine seus documentos', 'Use o e-CPF em plataformas de assinatura compatíveis.'],
  invoice: ['Emita notas fiscais', 'Use o e-CNPJ quando o seu emissor fiscal exigir.'],
  access: ['Acesse portais e serviços', 'Confira se o portal pede e-CPF ou e-CNPJ.']
};
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let selectedProfile = 'company';
let state;
let opener;
let expandedTrigger;
let returnY;
let scrollFrame;

function getProduct(profileKey, formatKey) {
  const profile = productsByProfile[profileKey];
  const format = formats[formatKey];
  return { ...format, name: `${profile.label} ${format.label}`, audience: profile.audience,
    uses: profile.uses, price: money.format(profile.prices[formatKey]) };
}

function moveSegmentThumb(profileKey, animate = true) {
  const target = filters.find((filter) => filter.dataset.filter === profileKey);
  if (!target || !target.offsetWidth) return;
  const current = segmentThumb.getBoundingClientRect();
  const track = segmented.getBoundingClientRect();
  const fromX = current.left - track.left;
  const fromWidth = current.width;
  const toX = target.offsetLeft;
  const toWidth = target.offsetWidth;
  segmentMotion?.cancel();
  segmentThumb.style.left = `${toX}px`;
  segmentThumb.style.width = `${toWidth}px`;
  segmented.classList.add('is-enhanced');
  if (!animate || reducedMotion.matches || !segmentThumb.animate || fromWidth < 1 ||
      (Math.abs(toX - fromX) < 1 && Math.abs(toWidth - fromWidth) < 1)) return;

  // Stretch across both buttons, then briefly squash inside the destination.
  const stretchX = Math.min(fromX, toX);
  const stretchWidth = Math.max(fromX + fromWidth, toX + toWidth) - stretchX;
  const squishWidth = toWidth * .87;
  segmentMotion = segmentThumb.animate([
    { left: `${fromX}px`, width: `${fromWidth}px`, offset: 0 },
    { left: `${stretchX}px`, width: `${stretchWidth}px`, offset: .43 },
    { left: `${toX + (toWidth - squishWidth) / 2}px`, width: `${squishWidth}px`, offset: .78 },
    { left: `${toX}px`, width: `${toWidth}px`, offset: 1 }
  ], { duration: 530, easing: 'cubic-bezier(.2,.72,.18,1)' });
}

function renderCatalog(profileKey, announce = true) {
  selectedProfile = profileKey;
  list.innerHTML = Object.keys(formats).map((key) => {
    const product = getProduct(profileKey, key);
    return `<div class="product-cell"><article class="product">
      <div class="product-top"><span class="product-icon ${key}" aria-hidden="true"><i></i></span><span class="product-format">${product.badge}</span></div>
      <h3>${product.name}</h3><p>${product.short}</p>
      <div class="product-meta"><span class="product-price">${product.price}</span><span>· ${product.validity}</span></div>
      <button type="button" class="button button-dark" data-product="${key}" aria-controls="painel-certificados" aria-expanded="false" aria-label="Ver detalhes de ${product.name}">Ver detalhes</button>
    </article></div>`;
  }).join('');
  for (const filter of filters) filter.setAttribute('aria-pressed', String(filter.dataset.filter === profileKey));
  moveSegmentThumb(profileKey, announce);
  if (announce) {
    status.textContent = `3 opções de ${productsByProfile[profileKey].label} disponíveis na demonstração.`;
    observeCatalog();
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
  expandedTrigger?.setAttribute('aria-expanded', 'false');
  expandedTrigger = trigger;
  trigger.setAttribute('aria-expanded', 'true');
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
  expandedTrigger?.setAttribute('aria-expanded', 'false');
  expandedTrigger = undefined;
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
if ('ResizeObserver' in window) {
  const segmentResize = new ResizeObserver(() => moveSegmentThumb(selectedProfile, false));
  segmentResize.observe(segmented);
  for (const filter of filters) segmentResize.observe(filter);
}
addEventListener('resize', () => moveSegmentThumb(selectedProfile, false));
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) moveSegmentThumb(selectedProfile, false);
});
for (const trigger of document.querySelectorAll('[data-open]')) {
  trigger.setAttribute('aria-controls', flow.id);
  trigger.setAttribute('aria-expanded', 'false');
}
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
  if (link.dataset.catalogProfile && link.dataset.catalogProfile !== selectedProfile) {
    renderCatalog(link.dataset.catalogProfile);
  }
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
matchMedia('(max-width: 900px)').addEventListener('change', closeMenu);

const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const resetMagnets = [];
for (const shell of document.querySelectorAll('[data-magnet]')) {
  const shift = shell.querySelector('.magnet-shift');
  const isNavigationLink = shell.dataset.magnet === 'nav';
  let x = 0, y = 0, velocityX = 0, velocityY = 0, targetX = 0, targetY = 0, frame;
  const settle = () => {
    frame = undefined;
    velocityX = (velocityX + (targetX - x) * .16) * .72;
    velocityY = (velocityY + (targetY - y) * .16) * .72;
    x += velocityX;
    y += velocityY;
    shift.style.setProperty('--magnet-x', `${x.toFixed(2)}px`);
    shift.style.setProperty('--magnet-y', `${y.toFixed(2)}px`);
    if (Math.abs(targetX - x) + Math.abs(targetY - y) + Math.abs(velocityX) + Math.abs(velocityY) > .07) {
      frame = requestAnimationFrame(settle);
    } else if (!targetX && !targetY) {
      shift.style.removeProperty('--magnet-x');
      shift.style.removeProperty('--magnet-y');
    }
  };
  const wake = () => { if (frame === undefined) frame = requestAnimationFrame(settle); };
  const aim = (event) => {
    if (reducedMotion.matches || !finePointer.matches || event.pointerType !== 'mouse') return;
    const rect = shell.getBoundingClientRect();
    const maxX = isNavigationLink ? 4 : 9;
    const maxY = isNavigationLink ? 3 : 7;
    targetX = Math.max(-maxX, Math.min(maxX, (event.clientX - rect.left - rect.width / 2) / rect.width * maxX * 2));
    targetY = Math.max(-maxY, Math.min(maxY, (event.clientY - rect.top - rect.height / 2) / rect.height * maxY * 2));
    wake();
  };
  const release = () => { targetX = 0; targetY = 0; wake(); };
  const reset = () => {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    x = y = velocityX = velocityY = targetX = targetY = 0;
    shift.style.removeProperty('--magnet-x');
    shift.style.removeProperty('--magnet-y');
  };
  shell.addEventListener('pointerenter', aim);
  shell.addEventListener('pointermove', aim);
  shell.addEventListener('pointerleave', release);
  shell.addEventListener('pointercancel', release);
  resetMagnets.push(reset);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) resetMagnets.forEach((reset) => reset()); });
finePointer.addEventListener('change', () => { if (!finePointer.matches) resetMagnets.forEach((reset) => reset()); });
reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) resetMagnets.forEach((reset) => reset()); });

const animated = new Map();
function enter(element, delay = 0) {
  if (reducedMotion.matches) return;
  if (!element.animate) {
    element.style.setProperty('--enter-delay', `${delay}ms`);
    element.classList.add('motion-enter');
    return;
  }
  animated.get(element)?.cancel();
  const motion = element.animate([{ opacity: .59, transform: 'translateY(18px)' },
    { opacity: 1, transform: 'none' }], { duration: 575, delay, fill: 'backwards', easing: 'cubic-bezier(.18,.65,.24,1)' });
  animated.set(element, motion);
  motion.finished.catch(() => {}).finally(() => {
    if (animated.get(element) === motion) animated.delete(element);
  });
}

let revealTargets = [];
const revealOffsets = new WeakMap();
const revealProgress = new WeakMap();
function updateScrollReveals() {
  const start = innerHeight * .97;
  const distance = Math.max(110, Math.min(220, innerHeight * .24));
  const remaining = Math.max(0, document.documentElement.scrollHeight - innerHeight - scrollY);
  const bottomClarity = 1 - clampUnit(remaining / Math.max(140, innerHeight * .2));
  // Read geometry before writing transforms, so each section follows the scroll without feedback.
  const states = revealTargets.map((element) => {
    const offset = revealOffsets.get(element) ?? 0;
    const top = element.getBoundingClientRect().top - offset;
    let stagger = 0;
    if (element.parentElement === list || element.parentElement?.classList.contains('entry-links')) {
      for (let sibling = element.previousElementSibling; sibling?.offsetTop === element.offsetTop; sibling = sibling.previousElementSibling) {
        stagger += 20;
      }
    }
    const progress = element.contains(document.activeElement)
      ? 1
      : Math.max(clampUnit((start - top - stagger) / distance), bottomClarity);
    return { element, step: Math.round(progress * 100) / 100 };
  });
  for (const { element, step } of states) {
    if (reducedMotion.matches) {
      element.classList.remove('scroll-reveal');
      element.style.removeProperty('--reveal-blur');
      element.style.removeProperty('--reveal-opacity');
      element.style.removeProperty('--reveal-y');
      revealOffsets.delete(element);
      revealProgress.delete(element);
      continue;
    }
    if (step >= 1) {
      if (revealProgress.get(element) === step) continue;
      element.classList.remove('scroll-reveal');
      element.style.removeProperty('--reveal-blur');
      element.style.removeProperty('--reveal-opacity');
      element.style.removeProperty('--reveal-y');
      revealOffsets.delete(element);
      revealProgress.set(element, step);
      continue;
    }
    if (revealProgress.get(element) === step) continue;
    const offset = (1 - step) * 18;
    element.style.setProperty('--reveal-y', `${offset.toFixed(2)}px`);
    element.style.setProperty('--reveal-blur', `${((1 - step) * 5).toFixed(2)}px`);
    element.style.setProperty('--reveal-opacity', String((.58 + step * .42).toFixed(3)));
    element.classList.add('scroll-reveal');
    revealOffsets.set(element, offset);
    revealProgress.set(element, step);
  }
}

function observeCatalog() {
  revealTargets = [...document.querySelectorAll('[data-reveal]'), ...list.children];
  updateScrollReveals();
}

const scenarioButtons = [...document.querySelectorAll('[data-scenario]')];
const scenarioContent = document.querySelector('.scenario-content');
function bounceScenario(button) {
  for (const option of scenarioButtons) option.classList.remove('jelly-pop', 'jelly-left', 'jelly-right');
  if (reducedMotion.matches) return;
  // Restart the keyframes on every selection, including quick consecutive clicks.
  void button.offsetWidth;
  const index = scenarioButtons.indexOf(button);
  button.classList.add('jelly-pop');
  scenarioButtons[index - 1]?.classList.add('jelly-left');
  scenarioButtons[index + 1]?.classList.add('jelly-right');
}
for (const button of scenarioButtons) {
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    const mode = button.dataset.scenario;
    const [title, description] = useCases[mode];
    for (const option of scenarioButtons) option.setAttribute('aria-pressed', String(option === button));
    bounceScenario(button);
    scenarioContent.dataset.mode = mode;
    scenarioContent.querySelector('strong').textContent = title;
    scenarioContent.querySelector('p').textContent = description;
    enter(scenarioContent);
  });
}

const credentialScene = document.querySelector('.credential-scene');
const cardArrival = credentialScene.querySelector('.card-arrival');
const cardStage = credentialScene.querySelector('.card-stage');
let cardFrame;
let cardLastTime;
let cardPhase = 0;
let cardSpeed = 1;
let cardHovered = false;
let cardVisible = !('IntersectionObserver' in window);

function setCardHovered(hovered) {
  cardHovered = hovered && !reducedMotion.matches;
  cardArrival.classList.toggle('is-hovered', cardHovered);
}

function stopCardMotion() {
  if (cardFrame !== undefined) cancelAnimationFrame(cardFrame);
  cardFrame = undefined;
  cardLastTime = undefined;
}

function animateCard(time) {
  cardFrame = undefined;
  if (document.hidden || reducedMotion.matches || !cardVisible) {
    stopCardMotion();
    return;
  }
  const elapsed = cardLastTime === undefined ? 0 : Math.min((time - cardLastTime) / 1000, .05);
  cardLastTime = time;
  // Change speed without restarting the cycle, so entering/leaving never snaps the card.
  const targetSpeed = cardHovered ? 2.6 : 1;
  cardSpeed += (targetSpeed - cardSpeed) * (1 - Math.exp(-3.2 * elapsed));
  cardPhase = (cardPhase + elapsed * cardSpeed * Math.PI * 2 / 9.5) % (Math.PI * 2);
  const sway = Math.sin(cardPhase);
  const tilt = Math.sin(cardPhase * 2);
  // Bounded angles keep the front visible throughout the entire motion.
  cardStage.style.setProperty('--card-pose', `translate3d(0, ${-sway * 7}px, 0) rotateX(${9 + tilt * 4}deg) rotateY(${-11 + sway * 8}deg) rotateZ(${-12 + tilt * 2.5}deg)`);
  cardFrame = requestAnimationFrame(animateCard);
}

function syncCardMotion() {
  if (document.hidden || reducedMotion.matches || !cardVisible) {
    stopCardMotion();
    setCardHovered(false);
    if (reducedMotion.matches) {
      cardStage.style.removeProperty('--card-pose');
      cardPhase = 0;
      cardSpeed = 1;
    }
    return;
  }
  if (cardFrame === undefined) cardFrame = requestAnimationFrame(animateCard);
}

// The untransformed wrapper keeps the hover area stable as the card floats.
cardArrival.addEventListener('pointerenter', (event) => {
  if (event.pointerType === 'mouse') setCardHovered(true);
});
cardArrival.addEventListener('pointerleave', () => setCardHovered(false));
cardArrival.addEventListener('pointercancel', () => setCardHovered(false));
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    cardVisible = entry.isIntersecting;
    syncCardMotion();
  }).observe(credentialScene);
}
syncCardMotion();
document.addEventListener('visibilitychange', () => {
  syncCardMotion();
  if (!document.hidden) requestScrollEffects();
});
reducedMotion.addEventListener('change', () => {
  syncCardMotion();
  cancelPageScroll();
  if (reducedMotion.matches) for (const motion of animated.values()) motion.cancel();
  requestScrollEffects();
});

observeCatalog();
function fadeContent(element) {
  if (reducedMotion.matches || document.hidden) return;
  const delay = element.classList.contains('footer-note') ? 90 : 0;
  if (!element.animate) {
    element.style.setProperty('--fade-delay', `${delay}ms`);
    element.classList.add('fade-once');
    return;
  }
  const motion = element.animate([{ opacity: .25 }, { opacity: 1 }], {
    duration: 620, delay, fill: 'backwards', easing: 'cubic-bezier(.2,.7,.25,1)'
  });
  animated.set(element, motion);
  motion.finished.catch(() => {}).finally(() => {
    if (animated.get(element) === motion) animated.delete(element);
  });
}
const fadeTargets = document.querySelectorAll('[data-fade]');
if ('IntersectionObserver' in window) {
  const fadeObserver = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      fadeObserver.unobserve(target);
      fadeContent(target);
    }
  }, { threshold: .12 });
  for (const target of fadeTargets) fadeObserver.observe(target);
} else {
  for (const target of fadeTargets) fadeContent(target);
}
const stepList = document.querySelector('.steps');
const partnerOrbit = document.querySelector('.partner-orbit');
const partnerSection = document.querySelector('#parcerias');
const orbitScenes = [
  { wrapper: credentialScene.querySelector('.credential-orbits'), angle: 0, rate: 7.5, visible: !('IntersectionObserver' in window) },
  { wrapper: partnerOrbit, angle: 0, rate: -6.2, visible: !('IntersectionObserver' in window) }
];
for (const scene of orbitScenes) scene.spinner = scene.wrapper.querySelector('.orbit-spinner');
let orbitFrame;
let orbitLastTime;
let orbitBoost = 0;
let orbitImpulse = 0;
let lastOrbitScrollY = scrollY;

function stopOrbitMotion() {
  if (orbitFrame !== undefined) cancelAnimationFrame(orbitFrame);
  orbitFrame = undefined;
  orbitLastTime = undefined;
}

function animateOrbits(time) {
  orbitFrame = undefined;
  if (document.hidden || reducedMotion.matches || !orbitScenes.some((scene) => scene.visible)) {
    stopOrbitMotion();
    return;
  }
  const elapsed = orbitLastTime === undefined ? 0 : Math.min((time - orbitLastTime) / 1000, .05);
  orbitLastTime = time;
  orbitImpulse *= Math.exp(-2.4 * elapsed);
  orbitBoost += (orbitImpulse - orbitBoost) * (1 - Math.exp(-6 * elapsed));
  const speed = 1 + orbitBoost;
  for (const scene of orbitScenes) {
    if (!scene.visible) continue;
    scene.angle = (scene.angle + scene.rate * speed * elapsed) % 360;
    scene.spinner.style.setProperty('--orbit-spin', `${scene.angle.toFixed(2)}deg`);
  }
  orbitFrame = requestAnimationFrame(animateOrbits);
}

function syncOrbitMotion() {
  if (document.hidden || reducedMotion.matches || !orbitScenes.some((scene) => scene.visible)) {
    stopOrbitMotion();
    orbitBoost = orbitImpulse = 0;
    if (reducedMotion.matches) {
      for (const scene of orbitScenes) {
        scene.angle = 0;
        scene.spinner.style.removeProperty('--orbit-spin');
      }
    }
    return;
  }
  if (orbitFrame === undefined) orbitFrame = requestAnimationFrame(animateOrbits);
}

if ('IntersectionObserver' in window) {
  const orbitObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const scene = orbitScenes.find((item) => item.wrapper === entry.target);
      scene.visible = entry.isIntersecting;
    }
    syncOrbitMotion();
  }, { threshold: .01 });
  for (const scene of orbitScenes) orbitObserver.observe(scene.wrapper);
}
addEventListener('scroll', () => {
  const distance = Math.abs(scrollY - lastOrbitScrollY);
  lastOrbitScrollY = scrollY;
  if (distance > 1 && !reducedMotion.matches && !document.hidden && orbitScenes.some((scene) => scene.visible)) {
    orbitImpulse = Math.min(3.5, orbitImpulse + distance / 46);
    syncOrbitMotion();
  }
}, { passive: true });
document.addEventListener('visibilitychange', syncOrbitMotion);
reducedMotion.addEventListener('change', syncOrbitMotion);
syncOrbitMotion();
const steps = [...stepList.querySelectorAll('li')];
const previewStage = document.querySelector('.preview-stage');
const previewSegments = [...document.querySelectorAll('.preview-meter i')];
const primaryLinks = [...header.querySelectorAll('.navigation a')];
const navigationSections = primaryLinks.map((link) => {
  const hash = link.getAttribute('href');
  return { section: document.getElementById(hash.slice(1)), links: [link, menu.querySelector(`a[href="${hash}"]`)] };
});
let currentStep = -1;
let currentSection = -1;
let sceneProgress;
let partnerProgress;
let effectsFrame;

function clampUnit(value) {
  return Math.max(0, Math.min(1, value));
}

// A lighter, scroll-linked interpretation of Scroll Float. The original heading
// supplies its accessible name while the letter spans remain its visual layer.
const floatHeadings = [...document.querySelectorAll('[data-scroll-float]')].map((heading) => {
  const characters = [];
  function splitText(parent) {
    for (const node of [...parent.childNodes]) {
      if (node.nodeType === Node.TEXT_NODE) {
        const fragment = document.createDocumentFragment();
        for (const part of node.textContent.match(/\s+|[^\s]+/gu) || []) {
          if (/^\s+$/u.test(part)) {
            fragment.append(document.createTextNode(part));
            continue;
          }
          const word = document.createElement('span');
          word.className = 'float-word';
          for (const letter of Array.from(part)) {
            const character = document.createElement('span');
            character.className = 'float-char';
            character.textContent = letter;
            word.append(character);
            characters.push(character);
          }
          fragment.append(word);
        }
        node.replaceWith(fragment);
      } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName !== 'BR') {
        splitText(node);
      }
    }
  }
  splitText(heading);
  return { heading, characters, lastStep: undefined };
});

function updateScrollFloat() {
  const start = innerHeight * .88;
  const travel = Math.max(220, innerHeight * .48);
  for (const item of floatHeadings) {
    if (reducedMotion.matches) {
      if (item.lastStep !== undefined) {
        for (const character of item.characters) {
          character.style.removeProperty('transform');
          character.style.removeProperty('opacity');
          character.style.removeProperty('filter');
        }
        item.lastStep = undefined;
      }
      continue;
    }
    const top = item.heading.getBoundingClientRect().top;
    const step = Math.round(clampUnit((start - top) / travel) * 120);
    if (step === item.lastStep) continue;
    item.lastStep = step;
    const progress = step / 120;
    for (const [index, character] of item.characters.entries()) {
      const delayed = clampUnit((progress - index / item.characters.length * .22) / .78);
      const eased = 1 - Math.pow(1 - delayed, 3);
      const remaining = 1 - eased;
      character.style.transform = `translateY(${(.38 * remaining).toFixed(3)}em) rotateX(${(-14 * remaining).toFixed(2)}deg)`;
      character.style.opacity = String((.45 + .55 * eased).toFixed(3));
      character.style.filter = `blur(${(1.8 * remaining).toFixed(2)}px)`;
    }
  }
}

function updateCredentialScene(progress) {
  if (progress === sceneProgress) return;
  sceneProgress = progress;
  credentialScene.style.setProperty('--orbit-drift', `${progress * 52}deg`);
  credentialScene.style.setProperty('--orbit-scale', String(1 - progress * .13));
  credentialScene.style.setProperty('--card-drift', `${progress * 30}px`);
}

function updatePartnerOrbit(progress) {
  if (progress === partnerProgress) return;
  partnerProgress = progress;
  partnerOrbit.style.setProperty('--partner-angle', `${-18 + progress * 75}deg`);
  partnerOrbit.style.setProperty('--partner-scale', String(.87 + progress * .18));
}

function updateProcessStep(stepIndex) {
  const index = Math.max(0, stepIndex);
  if (index === currentStep) return;
  currentStep = index;
  for (const [stepIndex, step] of steps.entries()) {
    step.classList.toggle('is-current', stepIndex === index);
    previewSegments[stepIndex].classList.toggle('is-reached', stepIndex <= index);
  }
  previewStage.textContent = steps[index].dataset.stage;
  enter(previewStage);
}

function updateNavigation(sectionIndex) {
  if (sectionIndex === currentSection) return;
  for (const link of navigationSections[currentSection]?.links ?? []) link.removeAttribute('aria-current');
  for (const link of navigationSections[sectionIndex]?.links ?? []) link.setAttribute('aria-current', 'location');
  currentSection = sectionIndex;
}

function updateScrollEffects() {
  effectsFrame = undefined;
  const top = scrollY;
  const maxScroll = document.documentElement.scrollHeight - innerHeight;
  const progress = maxScroll > 0 ? top / maxScroll : 0;
  const readingLine = innerHeight * .66;
  const stepBounds = stepList.getBoundingClientRect();
  const stepIndex = steps.findLastIndex((step) => {
    const bounds = step.getBoundingClientRect();
    return bounds.top + bounds.height / 2 <= readingLine;
  });
  const navLine = header.offsetHeight + 48;
  const sectionIndex = navigationSections.findLastIndex(({ section }) => section.getBoundingClientRect().top <= navLine);
  const sceneMotion = !reducedMotion.matches;
  const sceneShift = sceneMotion ? clampUnit(top / innerHeight) : 0;
  const partnerBounds = partnerSection.getBoundingClientRect();
  const partnerShift = sceneMotion
    ? clampUnit((innerHeight - partnerBounds.top) / (innerHeight + partnerBounds.height))
    : 0;
  header.classList.toggle('scrolled', top > 18);
  scrollProgress.style.transform = `scaleX(${clampUnit(progress)})`;
  if (stepBounds.height > 0 && !reducedMotion.matches) {
    stepList.style.setProperty('--process-progress', String(clampUnit((readingLine - stepBounds.top) / stepBounds.height)));
  }
  updateCredentialScene(sceneShift);
  updatePartnerOrbit(partnerShift);
  updateProcessStep(stepIndex);
  updateNavigation(sectionIndex);
  updateScrollReveals();
  updateScrollFloat();
}
function requestScrollEffects() {
  if (effectsFrame === undefined) effectsFrame = requestAnimationFrame(updateScrollEffects);
}
addEventListener('scroll', requestScrollEffects, { passive: true });
addEventListener('resize', requestScrollEffects);
reducedMotion.addEventListener('change', requestScrollEffects);
document.addEventListener('focusin', requestScrollEffects);
document.addEventListener('focusout', requestScrollEffects);
if ('ResizeObserver' in window) new ResizeObserver(requestScrollEffects).observe(document.body);
requestScrollEffects();

function beginHeroEntrance() {
  for (const [index, element] of [...document.querySelector('.hero-copy').children].entries()) {
    if (element.id !== 'hero-title') enter(element, index * 48);
  }
  enter(credentialScene.querySelector('.card-arrival'), 110);
}

function runPreloader() {
  const preloader = document.querySelector('#site-preloader');
  if (!preloader || !document.documentElement.classList.contains('preloading')) {
    beginHeroEntrance();
    return;
  }
  const fill = preloader.querySelector('.preloader-fill');
  const counter = preloader.querySelector('.preloader-percent');
  const pageParts = [...document.querySelectorAll('.skip-link, .site-header, main, .site-footer')];
  for (const element of pageParts) element.inert = true;

  const started = window.jclPreloadStarted ?? performance.now();
  const duration = 4500;
  let loaded = document.readyState === 'complete';
  let finished = false;
  if (!loaded) addEventListener('load', () => { loaded = true; }, { once: true });

  function setProgress(value) {
    fill.style.width = `${value}%`;
    counter.textContent = `${String(value).padStart(2, '0')}%`;
  }
  function finish() {
    if (finished) return;
    finished = true;
    setProgress(100);
    preloader.classList.add('is-exiting');
    setTimeout(() => {
      preloader.hidden = true;
      document.documentElement.classList.remove('preloading');
      for (const element of pageParts) element.inert = false;
      beginHeroEntrance();
    }, reducedMotion.matches ? 0 : 500);
  }
  function update() {
    if (finished) return;
    const elapsed = performance.now() - started;
    const fraction = Math.min(1, elapsed / duration);
    const progress = Math.min(loaded ? 99 : 93,
      reducedMotion.matches ? Math.floor(fraction * 10) * 10 : Math.floor(fraction * 100));
    setProgress(progress);
    if (elapsed >= duration && (loaded || elapsed >= 7800)) {
      finish();
      return;
    }
    requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}
runPreloader();
