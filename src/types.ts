export type Institution = {
  id: number;
  name: string;
  shortName: string;
  type: string;
  inn: string;
};

export type ExtractedField = {
  name: string;
  value: string;
  confidence: number;
};

export type DocStatus = "pending" | "confirmed" | "rejected";

export type AccountingDoc = {
  id: number;
  institutionId: number;
  number: string;
  date: string;
  docType: "Счёт" | "Акт" | "Накладная" | "Табель" | "Платёжное поручение";
  counterparty: string;
  amount: number;
  vat: number;
  status: DocStatus;
  confidence: number;
  operation: string;
  kosgu: string;
  kbk: string;
  debit: string;
  credit: string;
  fields: ExtractedField[];
};

export type RiskStatus = "ok" | "warning" | "breach";

export type RiskItem = {
  id: number;
  institutionId: number;
  title: string;
  category: string;
  norm: number;
  fact: number;
  unit: string;
  status: RiskStatus;
  severity: "low" | "medium" | "high";
  updatedAt: string;
  report: string;
};

export type LetterStatus = "new" | "routed" | "drafted" | "sent";

export type Letter = {
  id: number;
  institutionId: number;
  number: string;
  date: string;
  sender: string;
  subject: string;
  urgency: "Обычная" | "Срочная" | "Очень срочная";
  department: string;
  assignee: string;
  status: LetterStatus;
  confidence: number;
  summary: string;
  draft: string;
  draftHtml?: string;
};
