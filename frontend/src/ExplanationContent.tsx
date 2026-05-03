import { Fragment, type JSX } from "react";

import { type GetDocumentQuery } from "./generated/graphql";

type ExplanationContentData = NonNullable<
  GetDocumentQuery["document"]["explanations"]["items"][number]["content"]
>;

type ExplanationContentProps = {
  content: ExplanationContentData;
};

const AnnotatedText = ({
  text,
  reading,
}: {
  text: string;
  reading: string | null;
}): JSX.Element => {
  if (!reading) return <>{text}</>;

  return (
    <ruby>
      {text}
      <rt>{reading}</rt>
    </ruby>
  );
};

export const ExplanationContent = ({
  content,
}: ExplanationContentProps): JSX.Element => {
  if (content.__typename === "InlineAnnotationsResult") {
    return (
      <p>
        {content.segments.map((segment, index) => (
          <Fragment key={index}>
            <AnnotatedText text={segment.text} reading={segment.reading} />
          </Fragment>
        ))}
      </p>
    );
  }

  return (
    <>
      {content.entries.length > 0 && (
        <dl className="breakdown-explanation-list">
          {content.entries.map((entry, index) => (
            <div className="breakdown-explanation-entry" key={index}>
              <dt>
                <AnnotatedText
                  text={entry.sourceText}
                  reading={entry.reading}
                />
              </dt>
              <dd>{entry.explanation}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
};
