import { format, parseISO } from "date-fns";
import { ru } from "date-fns/locale";

export function fmtDate(s: string) {
  try {
    const d = parseISO(s);
    return format(d, "dd MMM yyyy", { locale: ru });
  } catch {
    return s;
  }
}

export function fmtDateFull(s: string) {
  try {
    const d = parseISO(s);
    return format(d, "dd MMMM yyyy", { locale: ru });
  } catch {
    return s;
  }
}
