import type { AccountingDoc, Institution, Letter, RiskItem } from "@/types";

export const institutions: Institution[] = [
  { id: 1, name: "МБДОУ «Детский сад №12 «Солнышко»", shortName: "Детский сад №12", type: "Дошкольное образование", inn: "7701234567" },
  { id: 2, name: "МБОУ «Средняя школа №5»", shortName: "Школа №5", type: "Общее образование", inn: "7702345678" },
  { id: 3, name: "ГБУЗ «Городская поликлиника №3»", shortName: "Поликлиника №3", type: "Здравоохранение", inn: "7703456789" },
  { id: 4, name: "МКУ «Центр культуры и досуга»", shortName: "Центр культуры", type: "Культура", inn: "7704567890" },
  { id: 5, name: "МБУ «Спортивная школа «Олимп»", shortName: "Спортшкола «Олимп»", type: "Спорт", inn: "7705678901" },
  { id: 6, name: "МКУ «Управление городского хозяйства»", shortName: "УГХ", type: "Городское хозяйство", inn: "7706789012" },
];

const counterparties = [
  "ООО «КанцТорг»", "ООО «ПродСнаб»", "АО «ТеплоЭнерго»", "ООО «МедТехника»",
  "ИП Кузнецов А.В.", "ООО «Чистый Дом»", "ООО «АвтоТранс»", "ООО «СтройРемонт»",
];

const operations = [
  { operation: "Приобретение материальных запасов", kosgu: "346", kbk: "0709 0420100590 244", debit: "0 105 36 346", credit: "0 302 34 734" },
  { operation: "Оплата коммунальных услуг", kosgu: "223", kbk: "0709 0420100590 247", debit: "0 401 20 223", credit: "0 302 23 734" },
  { operation: "Приобретение основных средств", kosgu: "310", kbk: "0709 0420100590 244", debit: "0 101 34 310", credit: "0 302 31 734" },
  { operation: "Услуги по содержанию имущества", kosgu: "225", kbk: "0709 0420100590 244", debit: "0 401 20 225", credit: "0 302 25 734" },
  { operation: "Транспортные услуги", kosgu: "222", kbk: "0709 0420100590 244", debit: "0 401 20 222", credit: "0 302 22 734" },
];

const docTypes: AccountingDoc["docType"][] = ["Счёт", "Акт", "Накладная", "Табель", "Платёжное поручение"];

function rnd(seed: number) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

export const accountingDocs: AccountingDoc[] = Array.from({ length: 48 }).map((_, i) => {
  const op = operations[i % operations.length];
  const inst = (i % 6) + 1;
  const amount = Math.round((2000 + rnd(i + 1) * 180000) / 10) * 10;
  const vat = Math.round(amount * 0.2 * 100) / 100;
  const conf = Math.round((78 + rnd(i + 3) * 21) * 10) / 10;
  const status: AccountingDoc["status"] = i % 7 === 0 ? "confirmed" : i % 11 === 0 ? "rejected" : "pending";
  const cp = counterparties[i % counterparties.length];
  const day = (i % 27) + 1;
  return {
    id: i + 1,
    institutionId: inst,
    number: `№ ${1000 + i}`,
    date: `2026-05-${String(day).padStart(2, "0")}`,
    docType: docTypes[i % docTypes.length],
    counterparty: cp,
    amount,
    vat,
    status,
    confidence: conf,
    operation: op.operation,
    kosgu: op.kosgu,
    kbk: op.kbk,
    debit: op.debit,
    credit: op.credit,
    fields: [
      { name: "Контрагент", value: cp, confidence: Math.round((90 + rnd(i + 5) * 9) * 10) / 10 },
      { name: "ИНН", value: String(7700000000 + i * 13), confidence: Math.round((95 + rnd(i + 7) * 4) * 10) / 10 },
      { name: "Сумма", value: `${amount.toLocaleString("ru-RU")} ₽`, confidence: Math.round((92 + rnd(i + 9) * 7) * 10) / 10 },
      { name: "НДС 20%", value: `${vat.toLocaleString("ru-RU")} ₽`, confidence: Math.round((88 + rnd(i + 11) * 10) * 10) / 10 },
      { name: "Дата", value: `${String(day).padStart(2, "0")}.05.2026`, confidence: Math.round((93 + rnd(i + 13) * 6) * 10) / 10 },
    ],
  };
});

export const risks: RiskItem[] = [
  {
    id: 1, institutionId: 1, title: "Выдача бахил сверх нормы", category: "Хозяйственные расходы",
    norm: 200, fact: 248, unit: "пар/мес", status: "breach", severity: "high", updatedAt: "2026-05-28",
    report: "За май 2026 г. выдача бахил по учреждению составила 248 пар при установленной норме 200 пар/мес (превышение на 48 пар, +24%). Рекомендуется проверить журнал выдачи по подразделениям и при необходимости скорректировать норматив либо ограничить бесплатную выдачу посетителям.",
  },
  {
    id: 2, institutionId: 3, title: "Списание ГСМ выше лимита", category: "Транспорт",
    norm: 1500, fact: 1640, unit: "л/мес", status: "breach", severity: "high", updatedAt: "2026-05-27",
    report: "Списание ГСМ за май составило 1 640 л при лимите 1 500 л (+9,3%). Проверьте путевые листы за период 15–28 мая: расхождение сосредоточено в маршрутах выездной службы.",
  },
  {
    id: 3, institutionId: 2, title: "Закупки у единственного поставщика", category: "Закупки",
    norm: 600000, fact: 540000, unit: "₽/квартал", status: "warning", severity: "medium", updatedAt: "2026-05-25",
    report: "Объём закупок у единственного поставщика приближается к квартальному лимиту (540 000 ₽ из 600 000 ₽, 90%). До конца квартала рекомендуется планировать закупки через конкурентные процедуры.",
  },
  {
    id: 4, institutionId: 1, title: "Просроченная дебиторская задолженность", category: "Расчёты",
    norm: 0, fact: 32000, unit: "₽", status: "warning", severity: "medium", updatedAt: "2026-05-24",
    report: "Выявлена дебиторская задолженность 32 000 ₽ с истекающим сроком. Рекомендуется направить контрагенту претензионное письмо.",
  },
  {
    id: 5, institutionId: 5, title: "Инвентаризация ОС в срок", category: "Имущество",
    norm: 100, fact: 100, unit: "%", status: "ok", severity: "low", updatedAt: "2026-05-20",
    report: "Плановая инвентаризация основных средств проведена в полном объёме (100%). Отклонений не выявлено.",
  },
  {
    id: 6, institutionId: 4, title: "Соблюдение норм списания продуктов", category: "Питание",
    norm: 100, fact: 97, unit: "%", status: "warning", severity: "low", updatedAt: "2026-05-22",
    report: "Соответствие норм списания продуктов питания – 97%. Незначительные отклонения по 2 позициям меню, в пределах допустимого, рекомендуется уточнить нормы закладки.",
  },
  {
    id: 7, institutionId: 6, title: "Лимит командировочных расходов", category: "Командировки",
    norm: 100, fact: 100, unit: "%", status: "ok", severity: "low", updatedAt: "2026-05-18",
    report: "Командировочные расходы в пределах утверждённого лимита. Авансовые отчёты сданы своевременно.",
  },
];

export const letters: Letter[] = [
  {
    id: 1, institutionId: 6, number: "вх-0421", date: "2026-05-28", sender: "Администрация города, Отдел ЖКХ",
    subject: "О предоставлении сведений по содержанию дворовых территорий", urgency: "Срочная",
    department: "Отдел благоустройства", assignee: "Смирнова Е. А.", status: "new", confidence: 94,
    summary: "Запрос сведений об объёмах работ по содержанию дворовых территорий за II квартал 2026 г. Срок ответа – 5 рабочих дней.",
    draft: "Уважаемые коллеги!\n\nВ ответ на Ваш запрос от 28.05.2026 направляем сведения об объёмах работ по содержанию дворовых территорий за II квартал 2026 года согласно приложению.\n\nПриложение: справка на 2 л. в 1 экз.\n\nС уважением,\nМКУ «Управление городского хозяйства»",
  },
  {
    id: 2, institutionId: 2, number: "вх-0418", date: "2026-05-27", sender: "Управление образования",
    subject: "О подготовке отчёта по нацпроекту «Образование»", urgency: "Очень срочная",
    department: "Учебная часть", assignee: "Петров И. С.", status: "new", confidence: 91,
    summary: "Требуется отчёт о реализации мероприятий нацпроекта за май. Приложить фотоматериалы. Срок – 3 рабочих дня.",
    draft: "Уважаемый Управление образования!\n\nНаправляем отчёт о реализации мероприятий национального проекта «Образование» за май 2026 года. Фотоматериалы прилагаются.\n\nПриложение: отчёт на 4 л., фотоматериалы на 6 л.\n\nДиректор МБОУ «СШ №5»",
  },
  {
    id: 3, institutionId: 3, number: "вх-0415", date: "2026-05-26", sender: "Гражданин Иванов П. П.",
    subject: "Обращение о режиме работы регистратуры", urgency: "Обычная",
    department: "Регистратура", assignee: "Сидорова М. В.", status: "routed", confidence: 88,
    summary: "Обращение гражданина с предложением продлить часы работы регистратуры в будние дни. Требуется мотивированный ответ в течение 30 дней (59-ФЗ).",
    draft: "Уважаемый Пётр Петрович!\n\nБлагодарим за Ваше обращение. Сообщаем, что вопрос о продлении часов работы регистратуры рассмотрен. С 01.07.2026 планируется расширение графика приёма в вечерние часы по вторникам и четвергам.\n\nГлавный врач ГБУЗ «ГП №3»",
  },
  {
    id: 4, institutionId: 1, number: "вх-0410", date: "2026-05-24", sender: "Роспотребнадзор",
    subject: "О предоставлении информации по организации питания", urgency: "Срочная",
    department: "Пищеблок", assignee: "Кузьмина О. Н.", status: "drafted", confidence: 96,
    summary: "Запрос документов по организации питания воспитанников: меню, сертификаты, журналы бракеража. Срок – 5 рабочих дней.",
    draft: "В ответ на запрос направляем копии документов по организации питания воспитанников: примерное 10-дневное меню, сертификаты на продукцию, журналы бракеража готовой продукции.\n\nПриложение: на 18 л.\n\nЗаведующий МБДОУ «Детский сад №12»",
  },
  {
    id: 5, institutionId: 4, number: "вх-0405", date: "2026-05-22", sender: "Отдел культуры",
    subject: "О плане мероприятий ко Дню города", urgency: "Обычная",
    department: "Культурно-массовый отдел", assignee: "Волков Д. А.", status: "sent", confidence: 90,
    summary: "Запрос плана культурных мероприятий, посвящённых Дню города. Ответ направлен 23.05.2026.",
    draft: "Направляем план культурно-массовых мероприятий, посвящённых Дню города, с указанием площадок, времени проведения и ответственных лиц.\n\nПриложение: план на 3 л.\n\nДиректор МКУ «ЦКД»",
  },
  {
    id: 6, institutionId: 5, number: "вх-0402", date: "2026-05-21", sender: "Комитет по спорту",
    subject: "О заявке на участие в областной спартакиаде", urgency: "Срочная",
    department: "Спортивный отдел", assignee: "Орлов Н. К.", status: "new", confidence: 89,
    summary: "Необходимо подать заявку на участие команд в областной спартакиаде до 02.06.2026, приложить списки участников.",
    draft: "Направляем заявку на участие команд МБУ «Спортивная школа «Олимп» в областной спартакиаде. Списки участников по возрастным группам прилагаются.\n\nПриложение: заявка и списки на 5 л.\n\nДиректор МБУ «СШ «Олимп»",
  },
];

export const documentsTrend = [
  { month: "Дек", Обработано: 820, Подтверждено: 790 },
  { month: "Янв", Обработано: 932, Подтверждено: 910 },
  { month: "Фев", Обработано: 901, Подтверждено: 880 },
  { month: "Мар", Обработано: 1290, Подтверждено: 1240 },
  { month: "Апр", Обработано: 1330, Подтверждено: 1305 },
  { month: "Май", Обработано: 1620, Подтверждено: 1588 },
];

export type RecentDocStatus = "received" | "processing" | "ready" | "sent" | "archived";

export interface RecentDocument {
  id: number;
  name: string;
  ext: string;
  size: string;
  status: RecentDocStatus;
  from: string;
  to: string;
  date: string;
  institutionId: number;
  confidence?: number;
}

export const recentDocuments: RecentDocument[] = [
  {
    id: 101, name: "Счёт на канцелярию", ext: "pdf", size: "245 КБ",
    status: "ready", from: "ООО «КанцТорг»", to: "Бухгалтерия", date: "2026-05-28",
    institutionId: 1, confidence: 96.2,
  },
  {
    id: 102, name: "Акт выполненных работ", ext: "docx", size: "1.2 МБ",
    status: "processing", from: "ООО «СтройРемонт»", to: "Бухгалтерия", date: "2026-05-28",
    institutionId: 6, confidence: 91.4,
  },
  {
    id: 103, name: "Реестр начислений май", ext: "xlsx", size: "3.8 МБ",
    status: "ready", from: "Отдел кадров", to: "Бухгалтерия", date: "2026-05-27",
    institutionId: 2, confidence: 98.1,
  },
  {
    id: 104, name: "Путевые листы 15–28.05", ext: "pdf", size: "890 КБ",
    status: "received", from: "Гараж", to: "Бухгалтерия", date: "2026-05-27",
    institutionId: 3,
  },
  {
    id: 105, name: "Договор поставки продуктов", ext: "docx", size: "2.1 МБ",
    status: "sent", from: "Бухгалтерия", to: "ООО «ПродСнаб»", date: "2026-05-26",
    institutionId: 1,
  },
  {
    id: 106, name: "Смета на ремонт кровли", ext: "xlsx", size: "5.4 МБ",
    status: "ready", from: "ООО «СтройРемонт»", to: "Бухгалтерия", date: "2026-05-26",
    institutionId: 4, confidence: 94.7,
  },
  {
    id: 107, name: "Журнал бракеража", ext: "pdf", size: "320 КБ",
    status: "archived", from: "Пищеблок", to: "Роспотребнадзор", date: "2026-05-24",
    institutionId: 1,
  },
  {
    id: 108, name: "Заявка на спартакиаду", ext: "docx", size: "780 КБ",
    status: "processing", from: "Комитет по спорту", to: "Спортивный отдел", date: "2026-05-23",
    institutionId: 5, confidence: 89.3,
  },
  {
    id: 109, name: "Отчёт по нацпроекту", ext: "pptx", size: "12.3 МБ",
    status: "received", from: "Управление образования", to: "Учебная часть", date: "2026-05-27",
    institutionId: 2,
  },
  {
    id: 110, name: "Сведения о содержании дворов", ext: "csv", size: "156 КБ",
    status: "ready", from: "Отдел ЖКХ", to: "Отдел благоустройства", date: "2026-05-28",
    institutionId: 6, confidence: 92.0,
  },
];
