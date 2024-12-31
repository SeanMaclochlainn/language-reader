import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import TextTranslator from "./TextTranslator.tsx";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <TextTranslator />
  </React.StrictMode>,
);
