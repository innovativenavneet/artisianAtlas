import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

function App() {
  return (
    <main>
      <p className="eyebrow">GlobalCraft TradeDesk</p>
      <h1>Artisan Atlas MVP</h1>
      <p>The backend and frontend foundation is ready.</p>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

