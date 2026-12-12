# Signature Pre-Order

Позиция: Grilled Lamb Neck with Whole Roasted Potatoes, 500 000 UZS (с картофелем; предварительно до подтверждения веса и себестоимости). Готовится только под заказ.

## Тексты
- Заголовок: **A Signature Dish, Prepared Just for You.**
- en: Our signature lamb neck is prepared especially for your occasion. Please place your order at least 6 hours before your preferred serving time.
- ru: Наша фирменная баранья шея готовится специально для вас. Пожалуйста, оформите предварительный заказ не менее чем за 6 часов до желаемого времени подачи.
- uz (черновик, проверить носителю): Firmaviy qoʻzi boʻynimiz aynan siz uchun tayyorlanadi. Iltimos, buyurtmani dasturxonga tortish vaqtidan kamida 6 soat oldin bering.
- Кнопка: Pre-Order This Dish.

## Оформление
Метка Signature Pre-Order, тонкая латунная линия, премиальная карточка, фото блюда, срок приготовления. Без красных alert-блоков.

## Шаги гостя
Дата → время подачи → порции → имя и телефон → комментарий → итоговая сумма → подтверждение. Явно показывать, что это будущее время, а не немедленная доставка.

## Правила (на сервере)
- `requested_serving_at >= now() + minimum_preparation_hours` (по умолчанию 6, настраивается).
- Если раньше — вежливый отказ и ближайшее доступное время.
- Часовой пояс `Asia/Tashkent`; хранение в `timestamptz`.
- Лимит порций на интервал; закрытые интервалы; общий выключатель.
- Цена и срок подготовки фиксируются в записи заказа.
- Статусы: `pending_confirmation → confirmed → in_preparation → ready → served`; `cancelled`.

Виден в корзине, истории, админке и Mini App. Уведомления — после подключения каналов.

## Проверки
Ровно 6 часов — принимается; 5 ч 59 мин — нет; время гостя в другом поясе не меняет результат; параллельные заказы не превышают лимит.
