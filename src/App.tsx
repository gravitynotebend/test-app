import { useEffect, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Refine } from "@refinedev/core";
import routerProvider from "@refinedev/react-router-v6";
import { useNotificationProvider } from "@refinedev/antd";
import { App as AntdApp, ConfigProvider } from "antd";
import ruRU from "antd/locale/ru_RU";
import "@refinedev/antd/dist/reset.css";

import { mockDataProvider } from "@/providers/dataProvider";
import { InstitutionProvider } from "@/contexts/InstitutionContext";
import { AppLayout } from "@/components/layout/AppLayout";
import { DashboardPage } from "@/pages/dashboard";
import { UchetPage } from "@/pages/uchet";
import { ControlPage } from "@/pages/control";
import { DocflowPage } from "@/pages/docflow";
import { AssistantPage } from "@/pages/assistant";
import { darkTheme, lightTheme } from "@/theme";
import "@/index.css";

export default function App() {
  const [dark, setDark] = useState<boolean>(() => localStorage.getItem("gosuchet-theme") === "dark");
  const [layoutMode, setLayoutMode] = useState<"header" | "sidebar-left">(() => {
    const saved = localStorage.getItem("gosuchet-layout");
    return saved === "sidebar-left" ? saved : "header";
  });

  useEffect(() => {
    localStorage.setItem("gosuchet-theme", dark ? "dark" : "light");
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
  }, [dark]);

  useEffect(() => {
    localStorage.setItem("gosuchet-layout", layoutMode);
  }, [layoutMode]);

  return (
    <BrowserRouter>
      <ConfigProvider locale={ruRU} theme={dark ? darkTheme : lightTheme}>
        <AntdApp>
          <InstitutionProvider>
            <Refine
              dataProvider={mockDataProvider}
              routerProvider={routerProvider}
              notificationProvider={useNotificationProvider}
              resources={[
                { name: "documents", list: "/uchet", meta: { label: "Учёт" } },
                { name: "risks", list: "/control", meta: { label: "Контроль" } },
                { name: "letters", list: "/docflow", meta: { label: "Документооборот" } },
                { name: "assistant", list: "/assistant", meta: { label: "Ассистент" } },
              ]}
              options={{ syncWithLocation: true, warnWhenUnsavedChanges: false, disableTelemetry: true }}
            >
              <Routes>
                <Route
                  element={
                    <AppLayout
                      dark={dark}
                      onToggleTheme={() => setDark((d) => !d)}
                      layoutMode={layoutMode}
                      onLayoutChange={setLayoutMode}
                    />
                  }
                >
                  <Route index element={<DashboardPage />} />
                  <Route path="/uchet" element={<UchetPage />} />
                  <Route path="/control" element={<ControlPage />} />
                  <Route path="/docflow" element={<DocflowPage />} />
                  <Route path="/assistant" element={<AssistantPage />} />
                </Route>
              </Routes>
            </Refine>
          </InstitutionProvider>
        </AntdApp>
      </ConfigProvider>
    </BrowserRouter>
  );
}
