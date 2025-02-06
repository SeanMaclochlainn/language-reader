import React, { useState } from "react";
import { gql, useMutation } from "@apollo/client";

const CREATE_DOCUMENT = gql`
  mutation CreateDocument($title: String!, $content: String!) {
    createDocument(title: $title, content: $content) {
      id
      title
      content
      createdAt
    }
  }
`;

const DocumentUploader = () => {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [message, setMessage] = useState("");

  const [createDocument, { loading, error }] = useMutation(CREATE_DOCUMENT);

  const handleUpload = async () => {
    await createDocument({
      variables: { title, content },
    });
    setMessage("Document uploaded successfully");
    setTitle("");
    setContent("");
  };

  return (
    <div style={{ maxWidth: "600px", margin: "0 auto", padding: "20px" }}>
      <h2>Upload Document</h2>
      <div style={{ marginBottom: "10px" }}>
        <label htmlFor="title" style={{ display: "block", fontWeight: "bold" }}>
          Title (optional):
        </label>
        <input
          type="text"
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Enter document title"
          style={{ width: "100%", padding: "8px" }}
        />
      </div>
      <div style={{ marginBottom: "10px" }}>
        <label
          htmlFor="content"
          style={{ display: "block", fontWeight: "bold" }}
        >
          Content:
        </label>
        <textarea
          id="content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Paste your text here"
          rows="10"
          style={{ width: "100%", padding: "8px" }}
        />
      </div>
      <button
        onClick={handleUpload}
        style={{
          padding: "10px 20px",
          backgroundColor: "#007BFF",
          color: "#fff",
          border: "none",
          cursor: "pointer",
          fontWeight: "bold",
        }}
        disabled={loading}
      >
        Upload
      </button>
      {message && (
        <p
          style={{
            marginTop: "10px",
            color: message.startsWith("Error") ? "red" : "green",
          }}
        >
          {message}
        </p>
      )}
      {error && <p style={{ color: "red" }}>Error: {error.message}</p>}
    </div>
  );
};

export default DocumentUploader;
