export const scenarios = [
  {
    name: 'Заявка получена',
    headline: 'Приняли вашу заявку',
    description: 'Дальше проверим наличие и сроки отгрузки у поставщиков.',
    action: 'Пока ничего делать не нужно',
    payment: 'Счёт ещё не выставлен',
  },
  {
    name: 'Подбор для счёта',
    headline: 'Подбираем товары',
    description: 'Уточняем наличие и срок отгрузки последней позиции. Дальше подготовим счёт.',
    action: 'Пока ничего делать не нужно',
    payment: 'Счёт ещё не выставлен',
  },
  {
    name: 'Счёт готов',
    headline: 'Счёт на подобранные товары готов',
    description: 'Счёт включает 9 позиций. По оставшейся позиции подготовим отдельное предложение после подбора.',
    action: 'Скачайте и проверьте счёт',
    payment: 'Ожидает оплаты',
  },
  {
    name: 'Подготовка к отгрузке',
    headline: 'Готовим товары к отгрузке',
    description: 'Оплата по счёту получена. Дальше передадим 9 позиций в отгрузку. По оставшейся позиции продолжаем подбор.',
    action: 'Пока ничего делать не нужно',
    payment: 'Оплачен',
    invoiceNote: 'В учебном PDF указан статус на момент выставления. Текущий статус оплаты показан ниже.',
  },
];

export function getItems(order, stage) {
  if (stage !== 0) return order.items;

  return order.items.map((item) => ({
    ...item,
    supplierName: null,
    supplierSku: null,
    unitPriceKopecks: null,
    lineTotalKopecks: null,
    shippingEta: null,
    status: 'pending',
  }));
}

export function summarize(items) {
  const matched = items.filter(({ status }) => status === 'matched');
  return {
    matched: matched.length,
    pending: items.length - matched.length,
    totalKopecks: matched.reduce((sum, item) => sum + item.lineTotalKopecks, 0),
  };
}

const rubles = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export const money = (kopecks) => kopecks === null ? '—' : rubles.format(kopecks / 100);

export function pluralPositions(count) {
  const forms = { one: 'позиция', few: 'позиции', many: 'позиций' };
  return forms[new Intl.PluralRules('ru').select(count)];
}
