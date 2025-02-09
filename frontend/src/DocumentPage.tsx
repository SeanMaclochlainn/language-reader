import "./DocumentPage.css";
import DocumentList from "./DocumentList";
import DocumentUploader from "./DocumentUploader";

const DocumentPage = () => {
  return (
    <div className="document-page">
      <DocumentList />
      <div className="document-uploader-container">
        <DocumentUploader />
      </div>
    </div>
  );
};

export default DocumentPage;
