import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import DocumentUploader from "./DocumentUploader.tsx";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <DocumentUploader />
  </React.StrictMode>,
);
