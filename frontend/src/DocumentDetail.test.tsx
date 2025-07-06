import { render, screen } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { vi } from "vitest";
import userEvent from "@testing-library/user-event";
import DocumentDetail from "./DocumentDetail";
import {
  useGetDocumentsQuery,
  useGetPromptsQuery,
  useExplainSelectionMutation,
  useDeleteExplanationMutation,
} from "./generated/graphql";

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useParams: vi.fn(),
  };
});

vi.mock("./generated/graphql", () => ({
  useGetDocumentsQuery: vi.fn(),
  useGetPromptsQuery: vi.fn(),
  useExplainSelectionMutation: vi.fn(),
  useDeleteExplanationMutation: vi.fn(),
  GetDocumentsDocument: {},
}));

const { useParams } = await import("react-router-dom");
const mockUseParams = vi.mocked(useParams);

const renderDocumentDetail = () => {
  return render(
    <BrowserRouter>
      <DocumentDetail />
    </BrowserRouter>,
  );
};

describe("DocumentDetail", () => {
  beforeEach(() => {
    mockUseParams.mockReturnValue({ id: "test-doc-id" });

    vi.mocked(useGetDocumentsQuery).mockReturnValue({
      loading: false,
      error: undefined,
      data: undefined,
    } as ReturnType<typeof useGetDocumentsQuery>);

    vi.mocked(useGetPromptsQuery).mockReturnValue({
      loading: false,
      error: undefined,
      data: undefined,
    } as ReturnType<typeof useGetPromptsQuery>);

    vi.mocked(useExplainSelectionMutation).mockReturnValue([
      vi.fn(),
      { loading: false, error: undefined, data: null } as ReturnType<
        typeof useExplainSelectionMutation
      >[1],
    ]);

    vi.mocked(useDeleteExplanationMutation).mockReturnValue([
      vi.fn(),
      { loading: false, error: undefined, data: null } as ReturnType<
        typeof useDeleteExplanationMutation
      >[1],
    ]);
  });

  test('shows "Loading…" when prompts are being loaded', () => {
    vi.mocked(useGetPromptsQuery).mockReturnValue({
      loading: true,
      error: undefined,
      data: undefined,
    } as ReturnType<typeof useGetPromptsQuery>);

    renderDocumentDetail();

    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  test('shows "Loading…" when documents are being loaded', () => {
    vi.mocked(useGetDocumentsQuery).mockReturnValue({
      loading: true,
      error: undefined,
      data: undefined,
    } as ReturnType<typeof useGetDocumentsQuery>);

    renderDocumentDetail();

    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  test("renders explain buttons for each line", () => {
    vi.mocked(useGetPromptsQuery).mockReturnValue({
      loading: false,
      error: undefined,
      data: {
        prompts: {
          items: [
            {
              id: "0d59f895-c267-46b3-8d79-7fb86e0253f1",
              title: "Test Prompt",
              text: "Explain this document",
            },
          ],
        },
      },
    } as ReturnType<typeof useGetPromptsQuery>);

    vi.mocked(useGetDocumentsQuery).mockReturnValue({
      loading: false,
      error: undefined,
      data: {
        documents: {
          items: [
            {
              id: "test-doc-id",
              title: "Test Document",
              content: "Line 1\nLine 2",
              explanations: { items: [] },
            },
          ],
        },
      },
    } as unknown as ReturnType<typeof useGetDocumentsQuery>);

    renderDocumentDetail();

    expect(screen.getAllByRole("button", { name: "Explain" })).toHaveLength(2);
  });

  test("calls explain mutation with start and end of line as arguments", async () => {
    vi.mocked(useGetPromptsQuery).mockReturnValue({
      loading: false,
      error: undefined,
      data: {
        prompts: {
          items: [
            {
              id: "0d59f895-c267-46b3-8d79-7fb86e0253f1",
              title: "Test Prompt",
              text: "Explain this document",
            },
          ],
        },
      },
    } as ReturnType<typeof useGetPromptsQuery>);

    vi.mocked(useGetDocumentsQuery).mockReturnValue({
      loading: false,
      error: undefined,
      data: {
        documents: {
          items: [
            {
              id: "test-doc-id",
              title: "Test Document",
              content: "Line 1\nLine 2\nLine 3",
              explanations: { items: [] },
            },
          ],
        },
      },
    } as unknown as ReturnType<typeof useGetDocumentsQuery>);

    const mockedExplainSelection = vi.fn();
    vi.mocked(useExplainSelectionMutation).mockReturnValue([
      mockedExplainSelection,
      {} as ReturnType<typeof useExplainSelectionMutation>[1],
    ]);

    const user = userEvent.setup();

    renderDocumentDetail();

    const explainButtons = screen.getAllByRole("button", { name: "Explain" });
    await user.click(explainButtons[0]);
    await user.click(explainButtons[1]);
    await user.click(explainButtons[2]);

    expect(mockedExplainSelection).toHaveBeenCalledWith({
      variables: {
        documentId: "test-doc-id",
        startPosition: 1,
        endPosition: 6,
        promptId: "0d59f895-c267-46b3-8d79-7fb86e0253f1",
      },
      refetchQueries: [{ query: {} }],
    });
    expect(mockedExplainSelection).toHaveBeenCalledWith({
      variables: {
        documentId: "test-doc-id",
        startPosition: 8,
        endPosition: 13,
        promptId: "0d59f895-c267-46b3-8d79-7fb86e0253f1",
      },
      refetchQueries: [{ query: {} }],
    });
    expect(mockedExplainSelection).toHaveBeenCalledWith({
      variables: {
        documentId: "test-doc-id",
        startPosition: 15,
        endPosition: 20,
        promptId: "0d59f895-c267-46b3-8d79-7fb86e0253f1",
      },
      refetchQueries: [{ query: {} }],
    });
  });
});
