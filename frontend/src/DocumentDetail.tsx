import { useParams, Link } from "react-router-dom";
import { useState, type JSX } from "react";
import parse from "html-react-parser";
import { FaTrashAlt, FaArrowLeft } from "react-icons/fa";
import { useQuery, useMutation } from "@apollo/client/react";
import {
  GetDocumentsDocument,
  GetPromptsDocument,
  ExplainSelectionDocument,
  DeleteExplanationDocument,
  RetryExplanationDocument,
  ExplanationStatus,
  type GetDocumentsQuery,
  type GetDocumentsQueryVariables,
  type GetPromptsQuery,
  type GetPromptsQueryVariables,
  type ExplainSelectionMutation,
  type ExplainSelectionMutationVariables,
  type DeleteExplanationMutation,
  type DeleteExplanationMutationVariables,
  type RetryExplanationMutation,
  type RetryExplanationMutationVariables,
} from "./generated/graphql";
import { assert } from "./utils";
import "./styles/delete-icon-button.css";
import "./styles/navigation.css";
import "./DocumentDetail.css";

class Line {
  constructor(
    public text: string,
    public start: number,
    public end: number,
  ) {}

  get lineKey(): string {
    return `${this.start}-${this.end}`;
  }
}

const DocumentDetail = (): JSX.Element => {
  const { id } = useParams<{ id: string }>();
  const {
    loading: documentsLoading,
    error: documentsError,
    data: documentsData,
  } = useQuery<GetDocumentsQuery, GetDocumentsQueryVariables>(
    GetDocumentsDocument,
    { pollInterval: 2000 },
  );
  const {
    loading: promptsLoading,
    error: promptsError,
    data: promptsData,
  } = useQuery<GetPromptsQuery, GetPromptsQueryVariables>(GetPromptsDocument);
  const [explainDocument] = useMutation<
    ExplainSelectionMutation,
    ExplainSelectionMutationVariables
  >(ExplainSelectionDocument);
  const [deleteExplanation] = useMutation<
    DeleteExplanationMutation,
    DeleteExplanationMutationVariables
  >(DeleteExplanationDocument);
  const [retryExplanation] = useMutation<
    RetryExplanationMutation,
    RetryExplanationMutationVariables
  >(RetryExplanationDocument);
  const [selectedPromptId, setSelectedPromptId] = useState<string>("");
  const [expandedPromptIds, setExpandedPromptIds] = useState<
    Record<string, boolean>
  >({});

  if ((documentsLoading && !documentsData) || (promptsLoading && !promptsData))
    return <p>Loading…</p>;
  if (documentsError) return <p>Error loading document. Please try again</p>;
  if (promptsError) return <p>Error loading prompts. Please try again</p>;
  assert(documentsData);
  assert(promptsData);

  const document = documentsData.documents.items.find((doc) => doc.id === id);
  if (!document) throw new Error(`Document with id ${id} not found`);

  if (!selectedPromptId && promptsData.prompts.items.length > 0) {
    setSelectedPromptId(promptsData.prompts.items[0].id);
  }

  const getLines = (content: string): Line[] => {
    let currentPosition = 1;
    return content.split("\n").map((lineText) => {
      const start = currentPosition;
      const end = start + lineText.length - 1;
      currentPosition = end + "\n".length + 1;
      return new Line(lineText, start, end);
    });
  };

  const handleExplain = async (line: Line) => {
    await explainDocument({
      variables: {
        documentId: document.id,
        startPosition: line.start,
        endPosition: line.end,
        promptId: selectedPromptId,
      },
    });
  };

  const togglePromptVisibility = (id: string) => {
    setExpandedPromptIds((current) => ({ ...current, [id]: !current[id] }));
  };

  return (
    <div className="document-detail-page">
      <div className="document-toolbar">
        <div className="document-toolbar-main">
          <Link to="/documents" className="back-link">
            <FaArrowLeft /> Documents
          </Link>
          <h1>{document.title}</h1>
        </div>

        <div className="prompt-selector">
          <label
            className="prompt-selector-label"
            htmlFor="document-prompt-select"
          >
            Prompt
          </label>
          <select
            id="document-prompt-select"
            value={selectedPromptId}
            onChange={(e) => setSelectedPromptId(e.target.value)}
          >
            {promptsData.prompts.items.map((prompt) => (
              <option key={prompt.id} value={prompt.id}>
                {prompt.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="document-content">
        {getLines(document.content).map((line, index) => {
          const explanations = document.explanations.items.filter(
            (e) => e.startPosition === line.start && e.endPosition === line.end,
          );
          const completedExplanations = explanations.filter(
            (e) => e.status === ExplanationStatus.Completed,
          );
          const hasPendingExplanation = explanations.some(
            (e) => e.status === ExplanationStatus.Generating,
          );
          const failedExplanation = explanations.find(
            (e) => e.status === ExplanationStatus.Failed,
          );

          return (
            <div key={index} className="line-container">
              <div className="line-content">
                <p className="line-text">{line.text}</p>
                <button
                  className="explain-button"
                  onClick={() => handleExplain(line)}
                  disabled={hasPendingExplanation}
                >
                  {hasPendingExplanation ? "Generating..." : "Generate"}
                </button>
              </div>
              {failedExplanation && (
                <div className="explanation-error">
                  Failed to generate explanation.
                  <button
                    className="retry-button"
                    onClick={() =>
                      retryExplanation({
                        variables: { id: failedExplanation.id },
                      })
                    }
                  >
                    Retry
                  </button>
                </div>
              )}
              {completedExplanations.length > 0 && (
                <div className="explanations-container">
                  {completedExplanations.map((explanation) => (
                    <div key={explanation.id} className="explanation-box">
                      <div className="explanation-prompt">
                        <p className="explanation-prompt-label">Prompt</p>
                        <p className="explanation-prompt-title">
                          {explanation.prompt.title}
                        </p>
                        <button
                          type="button"
                          className="prompt-toggle-button"
                          onClick={() => togglePromptVisibility(explanation.id)}
                        >
                          {expandedPromptIds[explanation.id]
                            ? "Hide prompt"
                            : "Show prompt"}
                        </button>
                      </div>
                      {expandedPromptIds[explanation.id] && (
                        <p className="explanation-prompt-text">
                          {explanation.prompt.text}
                        </p>
                      )}
                      {explanation.content && (
                        <div className="explanation-content">
                          {parse(explanation.content)}
                        </div>
                      )}
                      <button
                        onClick={() =>
                          deleteExplanation({
                            variables: { id: explanation.id },
                            refetchQueries: [{ query: GetDocumentsDocument }],
                          })
                        }
                        className="delete-icon-button delete-explanation-button"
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
