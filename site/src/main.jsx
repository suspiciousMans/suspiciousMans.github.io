import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, MemoryRouter } from "react-router-dom";
import App from "./App.jsx";
import { initTheme } from "./theme.js";
import { PREVIEW } from "./base.js";
import { HashSync, fromHash } from "./components/HashSync.jsx";
import "./styles/global.css";
import "./styles/theme-switch.css";
import "./styles/toys.css";

initTheme();

const app = PREVIEW ? (
    <MemoryRouter initialEntries={[fromHash()]}>
        <HashSync />
        <App />
    </MemoryRouter>
) : (
    <BrowserRouter>
        <App />
    </BrowserRouter>
);

ReactDOM.createRoot(document.getElementById("root")).render(<React.StrictMode>{app}</React.StrictMode>);
