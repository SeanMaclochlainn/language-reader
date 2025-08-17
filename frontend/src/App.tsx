import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import DocumentList from "./DocumentList";
import DocumentDetail from "./DocumentDetail";
import DocumentUploader from "./DocumentUploader";
import { RegisterForm } from "./components/auth/RegisterForm";
import "./App.css";

function App() {
  return (
    <Router>
      <div className="app">
        <Routes>
          <Route path="/register" element={<RegisterForm />} />
          <Route path="/" element={<DocumentList />} />
          <Route path="/document/:id" element={<DocumentDetail />} />
          <Route path="/upload" element={<DocumentUploader />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
