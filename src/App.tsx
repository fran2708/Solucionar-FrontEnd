import { useEffect } from "react";
import { Outlet, useMatches } from "react-router-dom";
import SiteHeader from "./components/SiteHeader";
import SiteFooter from "./components/SiteFooter";
import { useNavigate } from "react-router-dom";

export default function App() {
  const nav = useNavigate();
  // The deepest matched route that declares handle.title names the page; the home keeps the plain site name.
  const title = useMatches().map((m) => (m.handle as { title?: string } | undefined)?.title).filter(Boolean).pop();
  useEffect(() => {
    document.title = title ? `${title} · Solucion.ar` : "Solucion.ar";
  }, [title]);
  return (
    <div id="app-root">
      <SiteHeader />
      <div className="backbar">
        <div className="container">
          <a className="back-link" onClick={()=>nav(-1)}>Volver</a>
        </div>
      </div>
      <main>
        <Outlet />
      </main>
      {/* Crisp floating button removed; Crisp's own bubble will handle launch */}
      <SiteFooter />
    </div>
  );
}
