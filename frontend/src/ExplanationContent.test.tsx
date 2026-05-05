import { render, screen } from "@testing-library/react";

import { ExplanationContent } from "./ExplanationContent";
import { type Explanation } from "./generated/graphql";

test("renders breakdown explanation content", () => {
  render(
    <ExplanationContent
      content={
        {
          __typename: "BreakdownExplanationResult",
          entries: [
            {
              sourceText: "言葉",
              reading: "ことば",
              explanation: "This is the completed explanation",
            },
          ],
        } satisfies NonNullable<Explanation["content"]>
      }
    />,
  );

  expect(screen.getByText("言葉")).toContainHTML(
    "<ruby>言葉<rt>ことば</rt></ruby>",
  );
  expect(
    screen.getByText("This is the completed explanation"),
  ).toBeInTheDocument();
});

test("renders inline annotations as ruby text", () => {
  render(
    <ExplanationContent
      content={
        {
          __typename: "InlineAnnotationsResult",
          segments: [
            {
              text: "昨日",
              reading: "きのう",
            },
            {
              text: "は",
              reading: null,
            },
            {
              text: "雨",
              reading: "あめ",
            },
            {
              text: "でした。",
              reading: null,
            },
          ],
        } satisfies NonNullable<Explanation["content"]>
      }
    />,
  );

  expect(screen.getByText("昨日")).toContainHTML(
    "<ruby>昨日<rt>きのう</rt></ruby>",
  );
  expect(screen.getByText("雨")).toContainHTML("<ruby>雨<rt>あめ</rt></ruby>");
  expect(screen.getByText(/でした。/)).toBeInTheDocument();
});

test("renders plain explanation content with an optional note", () => {
  render(
    <ExplanationContent
      content={
        {
          __typename: "PlainExplanationResult",
          translation: "How are you?",
          note: "A casual greeting.",
        } satisfies NonNullable<Explanation["content"]>
      }
    />,
  );

  expect(screen.getByText("How are you?")).toBeInTheDocument();
  expect(screen.getByText("A casual greeting.")).toBeInTheDocument();
});

test("renders plain explanation content without a null note", () => {
  render(
    <ExplanationContent
      content={
        {
          __typename: "PlainExplanationResult",
          translation: "Thank you.",
          note: null,
        } satisfies NonNullable<Explanation["content"]>
      }
    />,
  );

  expect(screen.getByText("Thank you.")).toBeInTheDocument();
  expect(screen.queryByText("null")).not.toBeInTheDocument();
});
