import { lazy, Suspense } from "react";
import PublicCatalogPage from "./pages/PublicCatalogPage";
const InternalApp = lazy(() => import("./InternalApp"));
export default function App() {
  if (window.location.pathname.replace(/\/$/, "") === "/catalogo")
    return <PublicCatalogPage />;
  return (
    <Suspense fallback={<p role="status">Preparando tu espacio…</p>}>
      <InternalApp />
    </Suspense>
  );
}
