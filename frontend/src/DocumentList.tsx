import { Link } from "react-router-dom";
import { FaTrash } from "react-icons/fa";
import {
  useGetDocumentsQuery,
  useDeleteDocumentMutation,
  GetDocumentsDocument,
} from "./generated/graphql";
import { assert } from "./utils";
import "./DocumentList.css";

const DocumentList = () => {
  const { loading, error, data } = useGetDocumentsQuery();

  if (loading) return <p>Loading documents…</p>;
  if (error) return <p>Error loading documents: {error.message}</p>;
  assert(data);

  return (
    <div className="document-list-page">
      <h1>Documents</h1>
      <Link to="/upload" className="upload-link">
        Upload New Document
      </Link>
      <div className="document-list">
        {data.documents.items.map((doc) => (
          <div key={doc.id} className="document-item">
            <Link to={`/document/${doc.id}`} className="document-link">
              <h3>{doc.title}</h3>
              <p className="document-preview">
                {doc.content.substring(0, 100)}
                {doc.content.length > 100 ? "..." : ""}
              </p>
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DocumentList;
