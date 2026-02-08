import React from "react";
import { createRoot } from "react-dom/client";   // ⬅️ named import, not default
import App from "./App";

const container = document.getElementById("root");
if (!container) {
  throw new Error("No element with id 'root' found in index.html");
}

const root = createRoot(container);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
