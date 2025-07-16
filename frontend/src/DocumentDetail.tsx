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
  ExplanationStatus,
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
    refetch: documentsRefetch,
  } = useGetDocumentsQuery();
  const {
    loading: promptsLoading,
    error: promptsError,
    data: promptsData,
  } = useGetPromptsQuery();
  const [explainDocument] = useExplainSelectionMutation();
  const [deleteExplanation] = useDeleteExplanationMutation();
  const [selectedPromptId, setSelectedPromptId] = useState<string>("");
  const [processingExplanations, setProcessingExplanations] = useState<
    Set<string>
  >(new Set());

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

    setProcessingExplanations((prev) => new Set(prev).add(line.lineKey));
    startPolling(line.lineKey);
  };

  const startPolling = (lineKey: string) => {
    const pollInterval = setInterval(() => {
      documentsRefetch().then((result) => {
        assert(result.data);
        const updatedDoc = result.data.documents.items.find(
          (doc) => doc.id === id,
        );
        assert(updatedDoc);
        const [start, end] = lineKey.split("-").map(Number);
        const explanation = updatedDoc.explanations.items.find(
          (e) =>
            e.startPosition === start &&
            e.endPosition === end &&
            e.status === ExplanationStatus.Completed,
        );
        if (explanation) {
          clearInterval(pollInterval);
          setProcessingExplanations((prev) => {
            const newSet = new Set(prev);
            newSet.delete(lineKey);
            return newSet;
          });
        }
      });
    }, 2000);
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
          const isGenerating = processingExplanations.has(line.lineKey);

          return (
            <div key={index} className="line-container">
              <div className="line-content">
                <p className="line-text">{line.text}</p>
                <button
                  className="explain-button"
                  onClick={() => handleExplain(line)}
                  disabled={isGenerating}
                >
                  {isGenerating ? "Generating..." : "Explain"}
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
