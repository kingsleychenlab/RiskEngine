import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppProvider } from "./hooks/useApp";
import { ThemeProvider } from "./hooks/useTheme";
import { Layout } from "./components/Layout";
import { Landing } from "./pages/Landing";
import { Portfolio } from "./pages/Portfolio";
import { Dashboard } from "./pages/Dashboard";
import { VaRPage } from "./pages/VaRPage";
import { StressPage } from "./pages/StressPage";
import { Reports } from "./pages/Reports";

export default function App() {
  return (
    <ThemeProvider>
      <AppProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route element={<Layout />}>
              <Route path="/portfolio" element={<Portfolio />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/var" element={<VaRPage />} />
              <Route path="/stress" element={<StressPage />} />
              <Route path="/reports" element={<Reports />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AppProvider>
    </ThemeProvider>
  );
}
