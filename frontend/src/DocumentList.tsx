import { Link } from "react-router-dom";
import type { JSX } from "react";
import { FaTrash } from "react-icons/fa";
import { useQuery, useMutation } from "@apollo/client/react";
import {
  GetDocumentsDocument,
  DeleteDocumentDocument,
  type GetDocumentsQuery,
  type GetDocumentsQueryVariables,
  type DeleteDocumentMutation,
  type DeleteDocumentMutationVariables,
} from "./generated/graphql";
import "./styles/delete-icon-button.css";
import "./DocumentList.css";

const DocumentList = (): JSX.Element => {
  const { error, data } = useQuery<
    GetDocumentsQuery,
    GetDocumentsQueryVariables
  >(GetDocumentsDocument);
  const [deleteDocument] = useMutation<
    DeleteDocumentMutation,
    DeleteDocumentMutationVariables
  >(DeleteDocumentDocument);

  if (error) {
    return <p>Error loading documents. Please try again</p>;
  }
  if (!data) return <p>Loading documents…</p>;

  const handleDelete = (docId: string) => {
    deleteDocument({
      variables: { id: docId },
      refetchQueries: [{ query: GetDocumentsDocument }],
    });
  };

  return (
    <div className="document-list">
      {data.documents.items.map((doc) => (
        <div key={doc.id} className="document-item">
          <Link to={`/d/${doc.id}`} className="document-link">
            <h3>{doc.title}</h3>
            <p className="document-preview">
              {doc.content.substring(0, 100)}
              {doc.content.length > 100 ? "..." : ""}
            </p>
          </Link>
          <button
            className="delete-icon-button delete-document-icon"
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
  );
};

export default DocumentList;
