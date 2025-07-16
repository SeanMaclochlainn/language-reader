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
  Explanation,
  ExplanationStatus,
} from "./generated/graphql";

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useParams: vi.fn(),
  };
});

vi.mock("./generated/graphql", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./generated/graphql")>();
  return {
    ...actual,
    useGetDocumentsQuery: vi.fn(),
    useGetPromptsQuery: vi.fn(),
    useExplainSelectionMutation: vi.fn(),
    useDeleteExplanationMutation: vi.fn(),
  };
});

const { useParams } = await import("react-router-dom");
const mockUseParams = vi.mocked(useParams);

const renderDocumentDetail = () => {
  return render(
    <BrowserRouter>
      <DocumentDetail />
    </BrowserRouter>,
  );
};

const createMockPromptsData = (
  promptId = "c4cdf8e9-bead-4cbc-97c9-acef6e29c771",
) =>
  ({
    loading: false,
    error: undefined,
    data: {
      prompts: {
        items: [
          {
            id: promptId,
            title: "Test Prompt",
            text: "Explain this document",
          },
        ],
      },
    },
  }) as ReturnType<typeof useGetPromptsQuery>;

const createMockDocumentsData = (
  content = "Line 1",
  explanations: Explanation[] = [],
) =>
  ({
    loading: false,
    error: undefined,
    data: {
      documents: {
        items: [
          {
            id: "c2a14641-b5f8-4f74-ab30-278b3a206178",
            title: "Test Document",
            content,
            explanations: { items: explanations },
          },
        ],
      },
    },
    refetch: vi.fn().mockResolvedValue({}),
  }) as unknown as ReturnType<typeof useGetDocumentsQuery>;

describe("DocumentDetail", () => {
  beforeEach(() => {
    mockUseParams.mockReturnValue({
      id: "c2a14641-b5f8-4f74-ab30-278b3a206178",
    });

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
    vi.mocked(useGetPromptsQuery).mockReturnValue(
      createMockPromptsData("0d59f895-c267-46b3-8d79-7fb86e0253f1"),
    );
    vi.mocked(useGetDocumentsQuery).mockReturnValue(
      createMockDocumentsData("Line 1\nLine 2"),
    );

    renderDocumentDetail();

    expect(screen.getAllByRole("button", { name: "Explain" })).toHaveLength(2);
  });

  test("calls explain mutation with start and end of line as arguments", async () => {
    vi.mocked(useGetPromptsQuery).mockReturnValue(createMockPromptsData());
    vi.mocked(useGetDocumentsQuery).mockReturnValue(
      createMockDocumentsData("Line 1\nLine 2\nLine 3"),
    );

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
        documentId: "c2a14641-b5f8-4f74-ab30-278b3a206178",
        startPosition: 1,
        endPosition: 6,
        promptId: "c4cdf8e9-bead-4cbc-97c9-acef6e29c771",
      },
    });
    expect(mockedExplainSelection).toHaveBeenCalledWith({
      variables: {
        documentId: "c2a14641-b5f8-4f74-ab30-278b3a206178",
        startPosition: 8,
        endPosition: 13,
        promptId: "c4cdf8e9-bead-4cbc-97c9-acef6e29c771",
      },
    });
    expect(mockedExplainSelection).toHaveBeenCalledWith({
      variables: {
        documentId: "c2a14641-b5f8-4f74-ab30-278b3a206178",
        startPosition: 15,
        endPosition: 20,
        promptId: "c4cdf8e9-bead-4cbc-97c9-acef6e29c771",
      },
    });
  });

  test("When the explain button is clicked, the button should display 'generating' and be disabled", async () => {
    const mockedExplainSelection = vi.fn().mockResolvedValue({});
    vi.mocked(useGetPromptsQuery).mockReturnValue(createMockPromptsData());
    vi.mocked(useGetDocumentsQuery).mockReturnValue(createMockDocumentsData());
    vi.mocked(useExplainSelectionMutation).mockReturnValue([
      mockedExplainSelection,
      {} as ReturnType<typeof useExplainSelectionMutation>[1],
    ]);

    renderDocumentDetail();

    const explainButton = screen.getByRole("button", { name: "Explain" });
    expect(explainButton).not.toBeDisabled();

    await userEvent.setup().click(explainButton);

    expect(
      screen.getByRole("button", { name: "Generating..." }),
    ).toBeDisabled();
  });

  test("displays completed explanation and shows normal button state", () => {
    vi.mocked(useGetPromptsQuery).mockReturnValue(createMockPromptsData());
    vi.mocked(useGetDocumentsQuery).mockReturnValue(
      createMockDocumentsData("Line 1", [
        {
          id: "0b7ef975-9024-4fbd-8f08-074cdc8759ad",
          content: "This is the completed explanation",
          startPosition: 1,
          endPosition: 6,
          status: ExplanationStatus.Completed,
          prompt: {
            id: "c4cdf8e9-bead-4cbc-97c9-acef6e29c771",
            title: "Test Prompt",
            text: "Explain this document",
          },
        },
      ]),
    );

    renderDocumentDetail();

    expect(
      screen.getByText("This is the completed explanation"),
    ).toBeInTheDocument();

    expect(screen.getByRole("button", { name: "Explain" })).not.toBeDisabled();

    expect(screen.getByText("Explanations:")).toBeInTheDocument();
  });
});
