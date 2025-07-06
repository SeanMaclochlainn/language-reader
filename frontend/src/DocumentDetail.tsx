import { useParams, Link } from "react-router-dom";
import { useState } from "react";
import parse from "html-react-parser";
import { FaTrashAlt, FaArrowLeft } from "react-icons/fa";
import {
  useGetDocumentsQuery,
  useGetPromptsQuery,
  useExplainSelectionMutation,
  useDeleteExplanationMutation,
  GetDocumentsDocument,
} from "./generated/graphql";
import { assert } from "./utils";
import "./DocumentDetail.css";

interface Line {
  text: string;
  start: number;
  end: number;
}

const DocumentDetail = () => {
  const { id } = useParams<{ id: string }>();
  const {
    loading: documentsLoading,
    error: documentsError,
    data: documentsData,
  } = useGetDocumentsQuery();
  const {
    loading: promptsLoading,
    error: promptsError,
    data: promptsData,
  } = useGetPromptsQuery();
  const [explainDocument] = useExplainSelectionMutation();
  const [deleteExplanation] = useDeleteExplanationMutation();
  const [selectedPromptId, setSelectedPromptId] = useState<string>("");

  if (documentsLoading || promptsLoading) return <p>Loading…</p>;
  if (documentsError)
    return <p>Error loading document: {documentsError.message}</p>;
  if (promptsError) return <p>Error loading prompts: {promptsError.message}</p>;
  assert(documentsData);
  assert(promptsData);

  const document = documentsData.documents.items.find((doc) => doc.id === id);
  if (!document) throw new Error(`Document with id ${id} not found`);

  if (!selectedPromptId && promptsData.prompts.items.length > 0) {
    setSelectedPromptId(promptsData.prompts.items[0].id);
  }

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
    <div className="document-detail-page">
      <div className="document-header">
        <Link to="/" className="back-link">
          <FaArrowLeft /> Back to Documents
        </Link>
        <h1>{document.title}</h1>

        <div className="prompt-selector">
          <label>
            Select Prompt:
            <select
              value={selectedPromptId}
              onChange={(e) => setSelectedPromptId(e.target.value)}
            >
              {promptsData.prompts.items.map((prompt) => (
                <option key={prompt.id} value={prompt.id}>
                  {prompt.title}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="document-content">
        {getLines(document.content).map((line, index) => {
          const explanations = document.explanations.items.filter(
            (e) => e.startPosition === line.start && e.endPosition === line.end,
          );
          return (
            <div key={index} className="line-container">
              <div className="line-content">
                <p className="line-text">{line.text}</p>
                <button
                  className="explain-button"
                  onClick={() =>
                    explainDocument({
                      variables: {
                        documentId: document.id,
                        startPosition: line.start,
                        endPosition: line.end,
                        promptId: selectedPromptId,
                      },
                      refetchQueries: [{ query: GetDocumentsDocument }],
                    })
                  }
                  disabled={!selectedPromptId}
                >
                  Explain
                </button>
              </div>
              {explanations.length > 0 && (
                <div className="explanations-container">
                  <h4>Explanations:</h4>
                  {explanations.map((explanation) => (
                    <div key={explanation.id} className="explanation-box">
                      {parse(explanation.content)}
                      <button
                        onClick={() =>
                          deleteExplanation({
                            variables: { id: explanation.id },
                            refetchQueries: [{ query: GetDocumentsDocument }],
                          })
                        }
                        className="delete-explanation-button"
                        title="Delete explanation"
                      >
                        <FaTrashAlt size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DocumentDetail;
