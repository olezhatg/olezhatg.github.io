import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";

const Admin = lazy(() => import("./admin/Admin"));
const isAdmin = location.pathname.replace(/\/+$/, "") === "/admin" || location.hash.startsWith("#/admin");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {isAdmin ? (
      <Suspense fallback={<div className="p-8 font-mono text-sm text-white/50">…</div>}>
        <Admin />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>
);
