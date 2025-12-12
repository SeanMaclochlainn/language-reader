import { useParams, Link } from "react-router-dom";
import { useState } from "react";
import parse from "html-react-parser";
import { FaTrashAlt, FaArrowLeft } from "react-icons/fa";
import { useQuery, useMutation } from "@apollo/client/react";
import {
  GetDocumentsDocument,
  GetPromptsDocument,
  ExplainSelectionDocument,
  DeleteExplanationDocument,
  ExplanationStatus,
  type GetDocumentsQuery,
  type GetDocumentsQueryVariables,
  type GetPromptsQuery,
  type GetPromptsQueryVariables,
  type ExplainSelectionMutation,
  type ExplainSelectionMutationVariables,
  type DeleteExplanationMutation,
  type DeleteExplanationMutationVariables,
} from "./generated/graphql";
import { assert } from "./utils";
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

const DocumentDetail = () => {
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
  const [selectedPromptId, setSelectedPromptId] = useState<string>("");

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
            (e) =>
              e.startPosition === line.start &&
              e.endPosition === line.end &&
              e.status === ExplanationStatus.Completed,
          );
          const hasPendingExplanation = document.explanations.items.some(
            (e) =>
              e.startPosition === line.start &&
              e.endPosition === line.end &&
              e.status === ExplanationStatus.Generating,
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
                  {hasPendingExplanation ? "Generating..." : "Explain"}
                </button>
              </div>
              {explanations.length > 0 && (
                <div className="explanations-container">
                  <h4>Explanations:</h4>
                  {explanations.map((explanation) => (
                    <div key={explanation.id} className="explanation-box">
                      {explanation.content && parse(explanation.content)}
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
