import { useState } from "react";
import "./DocumentUploader.css";
import { useCreateDocumentMutation } from "./generated/graphql";

const DocumentUploader = () => {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [message, setMessage] = useState("");

  const [createDocument, { loading }] = useCreateDocumentMutation();

  const handleUpload = async () => {
    await createDocument({
      variables: { title, content },
    });
    setMessage("Document uploaded successfully");
    setTitle("");
    setContent("");
  };

  return (
    <div className="document-uploader-container">
      <h2>Upload Document</h2>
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
        disabled={loading}
      >
        Upload
      </button>
      {message && <p className="message">{message}</p>}
    </div>
  );
};

export default DocumentUploader;
