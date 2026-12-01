import "./style.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";

const root = document.querySelector<HTMLDivElement>("#app");
if (!root) throw new Error("#app 요소를 찾을 수 없다");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
