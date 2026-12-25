import { getItems, money, pluralPositions, scenarios, summarize } from './scenarios.mjs';

const byId = (id) => document.getElementById(id);
const setText = (id, value) => { byId(id).textContent = value; };
const stageControl = byId('stage');
const retry = byId('retry');
const filters = [...document.querySelectorAll('[data-filter]')];
let stage = 1;
let filter = 'all';
let order;

function renderOrder() {
  const { number, payer, invoice } = order;
  document.title = `Заявка № ${number} · Контур поставки`;
  setText('order-title', `Заявка № ${number}`);
  setText('buyer-name', payer.name);
  setText('payer-name', payer.name);
  setText('inn', payer.inn);
  setText('kpp', payer.kpp);
  setText('address', payer.address);
  setText('email', payer.email);
  setText('invoice-number', `№ ${invoice.number} · PDF`);
  const invoiceLink = byId('invoice-link');
  invoiceLink.href = new URL(`./data/${encodeURIComponent(invoice.filename)}`, import.meta.url);
  invoiceLink.download = `Счёт-${invoice.number}.pdf`;

  render();
  byId('loading').hidden = true;
  byId('workspace').hidden = false;
}

function render() {
  const items = getItems(order, stage);
  const { matched, pending, totalKopecks } = summarize(items);
  const { headline, description, action, payment, invoiceNote } = scenarios[stage];

  setText('status-title', headline);
  setText('status-description', description);
  setText('customer-action', action);
  setText('progress-value', `${matched} из ${items.length}`);
  byId('progress').max = items.length;
  byId('progress').value = matched;
  setText('total', matched ? money(totalKopecks) : 'Ещё не рассчитано');
  setText('total-note', matched
    ? `${pending} ${pluralPositions(pending)} в подборе. Итог по всей заявке может измениться.`
    : 'Сумма появится, когда подберём товары и получим цены.');
  setText('payment-status', payment);
  byId('payment-status').dataset.state = ['none', 'none', 'waiting', 'paid'][stage];
  setText('invoice-label', stage < 2 ? 'Скачать образец счёта' : 'Скачать счёт');
  setText('invoice-note', stage < 2
    ? 'Учебный образец будущего счёта.'
    : invoiceNote ?? 'Учебный счёт. Не предназначен для оплаты.');

  renderTimeline();
  renderItems(items);
}

function renderTimeline() {
  byId('timeline').replaceChildren(...scenarios.map(({ name }, index) => {
    const step = byId('step-template').content.firstElementChild.cloneNode(true);
    const state = index < stage ? 'done' : index === stage ? 'current' : 'future';
    step.dataset.state = state;
    if (state === 'current') step.setAttribute('aria-current', 'step');
    step.querySelector('.step-marker').textContent = state === 'done' ? '✓' : index + 1;
    step.querySelector('.step-name').textContent = name;
    step.querySelector('.step-state').textContent = {
      done: 'Завершено', current: 'Сейчас', future: 'Впереди',
    }[state];
    return step;
  }));
}

function renderItems(items) {
  const { matched, pending } = summarize(items);
  const counts = { all: items.length, matched, pending };
  filters.forEach((button) => {
    const key = button.dataset.filter;
    button.setAttribute('aria-pressed', key === filter);
    button.querySelector('span').textContent = counts[key];
  });

  const visible = filter === 'all' ? items : items.filter(({ status }) => status === filter);
  byId('items').replaceChildren(...visible.map(createRow));
  byId('items-table').hidden = !visible.length;
  byId('empty-items').hidden = Boolean(visible.length);
  setText('empty-items', filter === 'matched' ? 'Подобранных товаров пока нет.' : 'Все позиции подобраны.');
  setText('filter-result', `Показано ${visible.length} из ${items.length} позиций`);
}

function createRow(item) {
  const row = byId('item-template').content.firstElementChild.cloneNode(true);
  const set = (className, value) => { row.querySelector(`.${className}`).textContent = value; };
  const pending = item.status === 'pending';
  row.dataset.state = item.status;
  set('item-number', String(item.id).padStart(2, '0'));
  set('requested-name', item.clientName);
  set('supplier-name', item.supplierName ?? 'Ожидает подбора');
  set('sku', item.supplierSku ?? 'Поставщик уточняется');
  set('quantity', `${item.quantity} ${item.unit}`);
  set('unit-price', money(item.unitPriceKopecks));
  set('line-total', money(item.lineTotalKopecks));
  set('shipping', item.shippingEta?.replace(/(\d)-(\d)/, '$1–$2') ?? 'Уточняется');
  if (pending) {
    row.querySelector('.unit-price').setAttribute('aria-label', 'Цена пока неизвестна');
    row.querySelector('.line-total').setAttribute('aria-label', 'Сумма пока неизвестна');
  }
  return row;
}

async function loadOrder({ returnFocus = false } = {}) {
  retry.hidden = true;
  setText('loading-message', 'Загружаем заявку…');
  try {
    const response = await fetch(new URL('./data/order.json', import.meta.url), {
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    order = await response.json();
    renderOrder();
    if (returnFocus) byId('order-title').focus();
  } catch (error) {
    console.error('Ошибка загрузки заявки', error);
    setText('loading-message', 'Не удалось загрузить заявку.');
    retry.hidden = false;
    if (returnFocus) retry.focus();
  }
}

scenarios.forEach(({ name }, index) => {
  stageControl.add(new Option(name, String(index)));
});
stageControl.value = String(stage);
stageControl.addEventListener('change', () => {
  stage = Number(stageControl.value);
  filter = 'all';
  render();
});
filters.forEach((button) => {
  button.addEventListener('click', () => {
    filter = button.dataset.filter;
    renderItems(getItems(order, stage));
  });
});
retry.addEventListener('click', () => loadOrder({ returnFocus: true }));
await loadOrder();
