import DocumentList from "./DocumentList";
import DocumentUploader from "./DocumentUploader";

const DocumentPage = () => {
  return (
    <div style={{ maxWidth: "800px", margin: "0 auto", padding: "20px" }}>
      <h1>Documents</h1>
      <DocumentList />
      <div style={{ marginTop: "20px" }}>
        <DocumentUploader />
      </div>
    </div>
  );
};

export default DocumentPage;
