import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { institutions } from "@/mock/data";
import type { Institution } from "@/types";

type InstitutionContextValue = {
  institutions: Institution[];
  selectedId: number | "all";
  setSelectedId: (id: number | "all") => void;
  selected?: Institution;
};

const InstitutionContext = createContext<InstitutionContextValue | undefined>(undefined);

export function InstitutionProvider({ children }: { children: ReactNode }) {
  const [selectedId, setSelectedId] = useState<number | "all">("all");

  const value = useMemo<InstitutionContextValue>(
    () => ({
      institutions,
      selectedId,
      setSelectedId,
      selected: institutions.find((i) => i.id === selectedId),
    }),
    [selectedId],
  );

  return <InstitutionContext.Provider value={value}>{children}</InstitutionContext.Provider>;
}

export function useInstitution() {
  const ctx = useContext(InstitutionContext);
  if (!ctx) throw new Error("useInstitution must be used within InstitutionProvider");
  return ctx;
}
