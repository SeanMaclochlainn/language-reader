import { describe, it, expect, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { render, screen } from "@testing-library/react";
import DocumentListContainer from "./DocumentListContainer";
import {
  useGetDocumentsQuery,
  useGetPromptsQuery,
  useExplainSelectionMutation,
  useDeleteDocumentMutation,
  useDeleteExplanationMutation,
} from "./generated/graphql";

vi.mock("./generated/graphql", () => ({
  useGetDocumentsQuery: vi.fn(),
  useGetPromptsQuery: vi.fn(),
  useExplainSelectionMutation: vi.fn(),
  useDeleteDocumentMutation: vi.fn(),
  useDeleteExplanationMutation: vi.fn(),
}));

describe("DocumentListContainer", () => {
  beforeEach(() => {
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
    vi.mocked(useDeleteDocumentMutation).mockReturnValue([
      vi.fn(),
      { loading: false, error: undefined, data: null } as ReturnType<
        typeof useDeleteDocumentMutation
      >[1],
    ]);
    vi.mocked(useDeleteExplanationMutation).mockReturnValue([
      vi.fn(),
      { loading: false, error: undefined, data: null } as ReturnType<
        typeof useDeleteExplanationMutation
      >[1],
    ]);
  });

  it("displays loading state for prompts", () => {
    vi.mocked(useGetPromptsQuery).mockReturnValue({
      loading: true,
      error: undefined,
      data: undefined,
    } as ReturnType<typeof useGetPromptsQuery>);

    vi.mocked(useGetDocumentsQuery).mockReturnValue({
      loading: true,
      error: undefined,
      data: undefined,
    } as ReturnType<typeof useGetDocumentsQuery>);

    render(<DocumentListContainer />);

    expect(screen.getByText("Loading prompts…")).toBeInTheDocument();
  });

  it("displays loading state for documents", () => {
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
      loading: true,
      error: undefined,
      data: undefined,
    } as ReturnType<typeof useGetDocumentsQuery>);

    render(<DocumentListContainer />);

    expect(screen.getByText("Loading documents…")).toBeInTheDocument();
  });

  it("renders explain buttons", () => {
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
              id: "3642f355-01a3-4ecc-a160-8de296f0a3c7",
              title: "Test Document",
              content: "Line 1\nLine 2",
              explanations: { items: [] },
            },
          ],
        },
      },
    } as unknown as ReturnType<typeof useGetDocumentsQuery>);

    const { container } = render(<DocumentListContainer />);

    expect(
      container.outerHTML.match(
        /<button class="explain-button">Explain<\/button>/g,
      ),
    ).toHaveLength(2);
  });

  it("calls explain mutation with start and end of line as arguments", async () => {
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
              id: "3642f355-01a3-4ecc-a160-8de296f0a3c7",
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
    userEvent.setup();

    render(<DocumentListContainer />);
    await userEvent.click(screen.getAllByText("Explain")[0]);
    await userEvent.click(screen.getAllByText("Explain")[1]);
    await userEvent.click(screen.getAllByText("Explain")[2]);

    expect(mockedExplainSelection).toHaveBeenCalledWith({
      variables: {
        documentId: "3642f355-01a3-4ecc-a160-8de296f0a3c7",
        startPosition: 1,
        endPosition: 6,
        promptId: "0d59f895-c267-46b3-8d79-7fb86e0253f1",
      },
    });
    expect(mockedExplainSelection).toHaveBeenCalledWith({
      variables: {
        documentId: "3642f355-01a3-4ecc-a160-8de296f0a3c7",
        startPosition: 15,
        endPosition: 20,
        promptId: "0d59f895-c267-46b3-8d79-7fb86e0253f1",
      },
    });
    expect(mockedExplainSelection).toHaveBeenCalledWith({
      variables: {
        documentId: "3642f355-01a3-4ecc-a160-8de296f0a3c7",
        startPosition: 15,
        endPosition: 20,
        promptId: "0d59f895-c267-46b3-8d79-7fb86e0253f1",
      },
    });
  });
});
