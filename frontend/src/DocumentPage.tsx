import "./DocumentPage.css";
import DocumentListContainer from "./DocumentListContainer";
import DocumentUploader from "./DocumentUploader";

const DocumentPage = () => {
  return (
    <div className="document-page">
      <DocumentListContainer />
      <div className="document-uploader-container">
        <DocumentUploader />
      </div>
    </div>
  );
};

export default DocumentPage;
