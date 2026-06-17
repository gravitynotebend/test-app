import type { BaseRecord, DataProvider } from "@refinedev/core";
import { accountingDocs, letters, risks } from "@/mock/data";

type Store = Record<string, BaseRecord[]>;

// Локальное in-memory хранилище – демо работает без бэкенда.
// Данные клиента в реальном продукте остаются на сервере учреждения (152-ФЗ).
const store: Store = {
  documents: structuredClone(accountingDocs),
  risks: structuredClone(risks),
  letters: structuredClone(letters),
};

const delay = (ms = 220) => new Promise((res) => setTimeout(res, ms));

function applyFilters(rows: BaseRecord[], filters?: any[]): BaseRecord[] {
  if (!filters?.length) return rows;
  return rows.filter((row) =>
    filters.every((f) => {
      if (!("field" in f)) return true;
      const value = row[f.field];
      switch (f.operator) {
        case "eq":
          return value === f.value;
        case "ne":
          return value !== f.value;
        case "contains":
          return String(value ?? "").toLowerCase().includes(String(f.value).toLowerCase());
        case "in":
          return Array.isArray(f.value) ? f.value.includes(value) : false;
        default:
          return true;
      }
    }),
  );
}

export const mockDataProvider: DataProvider = {
  getApiUrl: () => "memory://",

  getList: async ({ resource, pagination, filters, sorters }) => {
    await delay();
    let rows = [...(store[resource] ?? [])];
    rows = applyFilters(rows, filters as any[]);

    if (sorters?.length) {
      const s = sorters[0];
      rows.sort((a, b) => {
        const av = a[s.field];
        const bv = b[s.field];
        if (av === bv) return 0;
        const dir = s.order === "asc" ? 1 : -1;
        return av > bv ? dir : -dir;
      });
    }

    const total = rows.length;
    const current = pagination?.current ?? 1;
    const pageSize = pagination?.pageSize ?? 10;
    const mode = pagination?.mode ?? "server";
    const data =
      mode === "off" ? rows : rows.slice((current - 1) * pageSize, current * pageSize);

    return { data: data as any, total };
  },

  getOne: async ({ resource, id }) => {
    await delay(120);
    const row = (store[resource] ?? []).find((r) => String(r.id) === String(id));
    return { data: row as any };
  },

  getMany: async ({ resource, ids }) => {
    await delay(120);
    const rows = (store[resource] ?? []).filter((r) => ids.map(String).includes(String(r.id)));
    return { data: rows as any };
  },

  create: async ({ resource, variables }) => {
    await delay();
    const rows = store[resource] ?? (store[resource] = []);
    const id = Math.max(0, ...rows.map((r) => Number(r.id))) + 1;
    const record = { id, ...(variables as object) } as BaseRecord;
    rows.push(record);
    return { data: record as any };
  },

  update: async ({ resource, id, variables }) => {
    await delay();
    const rows = store[resource] ?? [];
    const idx = rows.findIndex((r) => String(r.id) === String(id));
    if (idx >= 0) {
      rows[idx] = { ...rows[idx], ...(variables as object) };
      return { data: rows[idx] as any };
    }
    return { data: { id, ...(variables as object) } as any };
  },

  deleteOne: async ({ resource, id }) => {
    await delay();
    const rows = store[resource] ?? [];
    const idx = rows.findIndex((r) => String(r.id) === String(id));
    const [removed] = idx >= 0 ? rows.splice(idx, 1) : [undefined];
    return { data: (removed ?? { id }) as any };
  },
};
