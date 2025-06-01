import "./DocumentList.css";
import parse from "html-react-parser";
import React from "react";
import { useState } from "react";
import {
  useGetDocumentsQuery,
  useExplainSelectionMutation,
  useDeleteDocumentMutation,
  GetDocumentsDocument,
  useDeleteExplanationMutation,
} from "./generated/graphql";
import { assert } from "./utils";
import { FaTrashAlt } from "react-icons/fa";

interface Line {
  text: string;
  start: number;
  end: number;
}

export const DEFAULT_PROMPT = `
Translate this as if I am an English speaker beginning to learn Japanese. Break down and explain each word.

Output only a valid HTML fragment.
Do not include <html>, <head>, or <body> tags.
Use <ruby> and <rt> tags for furigana and use hiragana in the <rt>.

Output a single <ul>.
For each word, use one <li> containing a <ruby> tag and a plain text explanation.
Do not nest <ul> tags inside list items.

Do not include Markdown code blocks.`;

const DocumentList = () => {
  const { loading, error, data } = useGetDocumentsQuery();
  const [explainDocument] = useExplainSelectionMutation();
  const [deleteDocument] = useDeleteDocumentMutation();
  const [deleteExplanation] = useDeleteExplanationMutation();
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  if (loading) return <p>Loading documents...</p>;
  if (error) return <p>Error loading documents: {error.message}</p>;
  assert(data);

  const getLines = (content: string): Line[] => {
    let currentPosition = 1;
    return content.split("\n").map((line) => {
      const start = currentPosition;
      const end = start + line.length - 1;
      currentPosition = end + "\n".length + 1;
      return { text: line, start, end };
    });
  };
  return (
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
              {getLines(doc.content).map((line, index) => {
                const explanations = doc.explanations.items.filter(
                  (e) =>
                    e.startPosition === line.start &&
                    e.endPosition === line.end,
                );
                return (
                  <React.Fragment key={index}>
                    <p>{line.text}</p>
                    <button
                      className="explain-button"
                      onClick={() =>
                        explainDocument({
                          variables: {
                            documentId: doc.id,
                            startPosition: line.start,
                            endPosition: line.end,
                            prompt,
                          },
                        })
                      }
                    >
                      Explain
                    </button>
                    {explanations.length > 0 && (
                      <div className="explanations-container">
                        <h4>Explanations:</h4>
                        {explanations.map((e) => (
                          <React.Fragment key={e.id}>
                            <div className="explanation-box">
                              {parse(e.content)}
                              <button
                                onClick={() =>
                                  deleteExplanation({
                                    variables: { id: e.id },
                                    refetchQueries: [
                                      { query: GetDocumentsDocument },
                                    ],
                                  })
                                }
                                className="delete-explanation-button"
                              >
                                <FaTrashAlt
                                  size={14}
                                  title="Delete explanation"
                                />
                              </button>
                            </div>
                          </React.Fragment>
                        ))}
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        );
      })}
    </>
  );
};

export default DocumentList;
