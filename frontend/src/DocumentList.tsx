import "./DocumentList.css";
import {
  useGetDocumentsQuery,
  useTranslateDocumentMutation,
} from "./generated/graphql";
import ReactMarkdown from "react-markdown";
import { assert } from "./utils";

const DocumentList = () => {
  const { loading, error, data } = useGetDocumentsQuery();
  const [translateDocument] = useTranslateDocumentMutation();

  if (loading) return <p>Loading documents...</p>;
  if (error) return <p>Error loading documents: {error.message}</p>;
  assert(data);
  return (
    <div>
      {data.documents.items.length === 0 ? (
        <p>No documents found.</p>
      ) : (
        data.documents.items.map((doc) => (
          <div key={doc.id} className="document-container">
            <h3>{doc.title}</h3>
            <p>{doc.content}</p>
            <button
              className="translate-button"
              onClick={() =>
                translateDocument({ variables: { documentId: doc.id } })
              }
            >
              Breakdown
            </button>
            {doc.breakdowns.items.length > 0 ? (
              <div className="breakdowns-container">
                <h4>Breakdowns:</h4>
                <ul>
                  {doc.breakdowns.items.map((b) => (
                    <li key={b.id}>
                      <ReactMarkdown>{b.content}</ReactMarkdown>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p>No breakdowns available.</p>
            )}
          </div>
        ))
      )}
    </div>
  );
};

export default DocumentList;
