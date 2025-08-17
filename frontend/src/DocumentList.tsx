import { Link } from "react-router-dom";
import { FaTrash } from "react-icons/fa";
import {
  useGetDocumentsQuery,
  useDeleteDocumentMutation,
  GetDocumentsDocument,
} from "./generated/graphql";
import { LogoutButton } from "./components/auth/LogoutButton";
import { assert } from "./utils";
import "./DocumentList.css";

const DocumentList = () => {
  const { loading, error, data } = useGetDocumentsQuery();
  const [deleteDocument] = useDeleteDocumentMutation();

  if (loading) return <p>Loading documents…</p>;
  if (error) {
    return <p>Error loading documents. Please try again</p>;
  }
  assert(data);

  const handleDelete = (docId: string) => {
    deleteDocument({
      variables: { id: docId },
      refetchQueries: [{ query: GetDocumentsDocument }],
    });
  };

  return (
    <div className="document-list-page">
      <div className="header">
        <h1>Documents</h1>
        <div className="header-actions">
          <Link to="/upload" className="upload-link">
            Upload New Document
          </Link>
          <LogoutButton />
        </div>
      </div>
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
            <button
              className="delete-document-icon"
              onClick={(e) => {
                e.preventDefault();
                handleDelete(doc.id);
              }}
              title="Delete document"
            >
              <FaTrash size={12} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DocumentList;
