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
import "./styles/delete-icon-button.css";
import "./styles/navigation.css";
import "./DocumentDetail.css";

type TextSpan = {
  start: number;
  end: number;
  text: string;
};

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
  if (!documentsData || !promptsData) {
    throw new Error("Expected documents and prompts data to be loaded");
  }

  const document = documentsData.documents.items.find((doc) => doc.id === id);
  if (!document) throw new Error(`Document with id ${id} not found`);
  const promptId = selectedPromptId || promptsData.prompts.items[0].id;

  const textSpans: TextSpan[] = [];
  const unitDelimiters = new Set(["。", "！", "？", ".", "!", "?", "\n"]);
  let unitStartOffset = 0;

  for (let i = 0; i < document.content.length; i += 1) {
    const character = document.content[i];
    if (!unitDelimiters.has(character)) continue;

    const textEndOffset = character === "\n" ? i : i + 1;
    const text = document.content.slice(unitStartOffset, textEndOffset);
    if (text.length > 0) {
      const start = unitStartOffset + 1;
      const end = textEndOffset;
      textSpans.push({ text, start, end });
    }
    unitStartOffset = i + 1;
  }

  const remainingText = document.content.slice(unitStartOffset);
  if (remainingText.length > 0) {
    const start = unitStartOffset + 1;
    const end = document.content.length;
    textSpans.push({ text: remainingText, start, end });
  }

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
            value={promptId}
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
        {textSpans.map((textSpan) => {
          const explanations = document.explanations.items.filter(
            (e) =>
              e.startPosition === textSpan.start &&
              e.endPosition === textSpan.end,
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
            <div
              key={`${textSpan.start}-${textSpan.end}`}
              className="line-container"
            >
              <div className="line-content">
                <p className="line-text">{textSpan.text}</p>
                <button
                  className="explain-button"
                  onClick={() =>
                    explainDocument({
                      variables: {
                        documentId: document.id,
                        startPosition: textSpan.start,
                        endPosition: textSpan.end,
                        promptId,
                      },
                    })
                  }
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
                          onClick={() =>
                            setExpandedPromptIds((current) => ({
                              ...current,
                              [explanation.id]: !current[explanation.id],
                            }))
                          }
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
