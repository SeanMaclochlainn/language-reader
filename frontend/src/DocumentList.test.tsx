import { describe, it, expect, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { render, screen } from "@testing-library/react";
import DocumentList from "./DocumentList";
import {
  useGetDocumentsQuery,
  useExplainSelectionMutation,
  useDeleteDocumentMutation,
  useDeleteExplanationMutation,
} from "./generated/graphql";

vi.mock("./generated/graphql", () => ({
  useGetDocumentsQuery: vi.fn(),
  useExplainSelectionMutation: vi.fn(),
  useDeleteDocumentMutation: vi.fn(),
  useDeleteExplanationMutation: vi.fn(),
}));

describe("DocumentList", () => {
  it("displays loading state", () => {
    vi.mocked(useGetDocumentsQuery).mockReturnValue({
      loading: true,
      error: undefined,
      data: undefined,
    } as ReturnType<typeof useGetDocumentsQuery>);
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

    render(<DocumentList />);

    expect(screen.getByText("Loading documents...")).toBeInTheDocument();
  });

  it("renders explain buttons", () => {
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

    const { container } = render(<DocumentList />);

    expect(
      container.outerHTML.match(
        /<button class="explain-button">Breakdown<\/button>/g,
      ),
    ).toHaveLength(2);
  });

  it("calls explain mutation with start and end of line as arguments", async () => {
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

    render(<DocumentList />);
    await userEvent.click(screen.getAllByText("Breakdown")[0]);
    await userEvent.click(screen.getAllByText("Breakdown")[1]);
    await userEvent.click(screen.getAllByText("Breakdown")[2]);

    expect(mockedExplainSelection).toHaveBeenCalledWith({
      variables: {
        documentId: "3642f355-01a3-4ecc-a160-8de296f0a3c7",
        startPosition: 1,
        endPosition: 6,
        prompt:
          "Translate this as if I am an English speaker beginning to learn Japanese. Break down each word.",
      },
    });
    expect(mockedExplainSelection).toHaveBeenCalledWith({
      variables: {
        documentId: "3642f355-01a3-4ecc-a160-8de296f0a3c7",
        startPosition: 9,
        endPosition: 14,
        prompt:
          "Translate this as if I am an English speaker beginning to learn Japanese. Break down each word.",
      },
    });
    expect(mockedExplainSelection).toHaveBeenCalledWith({
      variables: {
        documentId: "3642f355-01a3-4ecc-a160-8de296f0a3c7",
        startPosition: 17,
        endPosition: 22,
        prompt:
          "Translate this as if I am an English speaker beginning to learn Japanese. Break down each word.",
      },
    });
  });
});
