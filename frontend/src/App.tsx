import { BrowserRouter, Routes, Route } from "react-router-dom";
import DocumentList from "./DocumentList";
import DocumentDetail from "./DocumentDetail";
import DocumentUploader from "./DocumentUploader";
import { RegisterForm } from "./components/auth/RegisterForm";
import { LoginForm } from "./components/auth/LoginForm";
import { Layout } from "./components/Layout";
import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <Routes>
          <Route path="/register" element={<RegisterForm />} />
          <Route path="/login" element={<LoginForm />} />
          <Route
            path="/"
            element={
              <Layout>
                <DocumentList />
              </Layout>
            }
          />
          <Route
            path="/document/:id"
            element={
              <Layout>
                <DocumentDetail />
              </Layout>
            }
          />
          <Route
            path="/upload"
            element={
              <Layout>
                <DocumentUploader />
              </Layout>
            }
          />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
