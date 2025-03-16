import "./DocumentList.css";
import { useState } from "react";
import {
  useGetDocumentsQuery,
  useExplainSelectionMutation,
  useDeleteDocumentMutation,
  GetDocumentsDocument,
  useDeleteExplanationMutation,
} from "./generated/graphql";
import ReactMarkdown from "react-markdown";
import { assert } from "./utils";

const DocumentList = () => {
  const { loading, error, data } = useGetDocumentsQuery();
  const [explainDocument] = useExplainSelectionMutation();
  const [deleteDocument] = useDeleteDocumentMutation();
  const [deleteExplanation] = useDeleteExplanationMutation();
  const [prompt, setPrompt] = useState(
    "Translate this as if I am an English speaker beginning to learn Japanese. Break down each word.",
  );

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
        <>
          <label>
            Edit Prompt:
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={3}
              cols={50}
            />
          </label>
          {data.documents.items.map((doc) => {
            const linePositions = getLinePositions(doc.content);
            return (
              <div key={doc.id} data-id={doc.id} className="document-container">
                <h3>{doc.title}</h3>
                <button
                  className="delete-button"
                  onClick={() =>
                    deleteDocument({
                      variables: { id: doc.id },
                      refetchQueries: [{ query: GetDocumentsDocument }],
                    })
                  }
                >
                  Delete document
                </button>
                <div>
                  {linePositions.map((linePosition, index) => (
                    <div key={index}>
                      <p>{linePosition.text}</p>
                      <button
                        className="explain-button"
                        onClick={() =>
                          explainDocument({
                            variables: {
                              documentId: doc.id,
                              startPosition: linePosition.start,
                              endPosition: linePosition.end,
                              prompt,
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
                      {doc.explanations.items.map((e) => (
                        <li key={e.id}>
                          <ReactMarkdown>{e.content}</ReactMarkdown>
                          <button
                            onClick={() =>
                              deleteExplanation({
                                variables: { id: e.id },
                                refetchQueries: [
                                  { query: GetDocumentsDocument },
                                ],
                              })
                            }
                            className="delete-button"
                          >
                            Delete explanation
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p>No breakdowns available.</p>
                )}
              </div>
            );
          })}
        </>
      )}
    </div>
  );
};

export default DocumentList;
