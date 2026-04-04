import { useState, type JSX } from "react";
import { useNavigate, Link } from "react-router-dom";
import { FaArrowLeft } from "react-icons/fa";
import { useMutation } from "@apollo/client/react";
import "./styles/navigation.css";
import "./DocumentUploader.css";
import {
  GetDocumentsDocument,
  CreateDocumentDocument,
  type CreateDocumentMutation,
  type CreateDocumentMutationVariables,
} from "./generated/graphql";

const DocumentUploader = (): JSX.Element => {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const navigate = useNavigate();

  const [createDocument, { loading }] = useMutation<
    CreateDocumentMutation,
    CreateDocumentMutationVariables
  >(CreateDocumentDocument);

  const handleUpload = async () => {
    const result = await createDocument({
      variables: { title: title || "Untitled Document", content },
      refetchQueries: [{ query: GetDocumentsDocument }],
      awaitRefetchQueries: true,
    });
    if (result.data?.createDocument) {
      navigate(`/document/${result.data.createDocument.id}`);
    }
  };

  return (
    <div className="document-uploader-container">
      <Link to="/documents" className="back-link">
        <FaArrowLeft /> Back to Documents
      </Link>
      <h1>Upload New Document</h1>
      <div className="form-group">
        <label htmlFor="title" className="form-label">
          Title (optional):
        </label>
        <input
          type="text"
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Enter document title"
          className="form-input"
        />
      </div>
      <div className="form-group">
        <label htmlFor="content" className="form-label">
          Content:
        </label>
        <textarea
          id="content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Paste your text here"
          rows={10}
          className="form-textarea"
        />
      </div>
      <button
        onClick={handleUpload}
        className="upload-button"
        disabled={loading || !content.trim()}
      >
        {loading ? "Uploading..." : "Upload"}
      </button>
    </div>
  );
};

export default DocumentUploader;
