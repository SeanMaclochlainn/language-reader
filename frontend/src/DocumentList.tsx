import "./DocumentList.css";
import {
  useGetDocumentsQuery,
  useExplainSelectionMutation,
  useDeleteDocumentMutation,
  GetDocumentsDocument,
} from "./generated/graphql";
import ReactMarkdown from "react-markdown";
import { assert } from "./utils";

const DocumentList = () => {
  const { loading, error, data } = useGetDocumentsQuery();
  const [explainDocument] = useExplainSelectionMutation();
  const [deleteDocument] = useDeleteDocumentMutation();

  if (loading) return <p>Loading documents...</p>;
  if (error) return <p>Error loading documents: {error.message}</p>;
  assert(data);

  const getLinePositions = (content: string) => {
    let currentPosition = 1;
    return content.split("\n").map((line) => {
      const start = currentPosition;
      const end = start + line.length - 1;
      currentPosition = end + 3;
      return { text: line, start, end };
    });
  };
  return (
    <div>
      {data.documents.items.length === 0 ? (
        <p>No documents found.</p>
      ) : (
        data.documents.items.map((doc) => {
          const lines = getLinePositions(doc.content);
          return (
            <div key={doc.id} data-id={doc.id} className="document-container">
              <h3>{doc.title}</h3>
              <button
                onClick={() =>
                  deleteDocument({
                    variables: { id: doc.id },
                    refetchQueries: [{ query: GetDocumentsDocument }],
                  })
                }
              >
                Delete
              </button>
              <div>
                {lines.map((line, index) => (
                  <div key={index} className="line-container">
                    <p>{line.text}</p>
                    <button
                      className="explain-button"
                      onClick={() =>
                        explainDocument({
                          variables: {
                            documentId: doc.id,
                            startPosition: line.start,
                            endPosition: line.end,
                          },
                        })
                      }
                    >
                      Breakdown
                    </button>
                  </div>
                ))}
              </div>
              {doc.explanations.items.length > 0 ? (
                <div className="explanations-container">
                  <h4>Breakdowns:</h4>
                  <ul>
                    {doc.explanations.items.map((b) => (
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
          );
        })
      )}
    </div>
  );
};

export default DocumentList;
