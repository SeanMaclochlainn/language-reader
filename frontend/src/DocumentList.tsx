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
      <h2>Documents</h2>
      {data.documents.items.length === 0 ? (
        <p>No documents found.</p>
      ) : (
        data.documents.items.map((doc) => (
          <div
            key={doc.id}
            style={{
              border: "1px solid #ccc",
              padding: "10px",
              marginBottom: "10px",
            }}
          >
            <h3>{doc.title}</h3>
            <p>{doc.content}</p>
            <button
              onClick={() =>
                translateDocument({ variables: { documentId: doc.id } })
              }
            >
              Breakdown
            </button>
            {doc.breakdowns.items.length > 0 ? (
              <div style={{ marginTop: "10px", paddingLeft: "10px" }}>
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
