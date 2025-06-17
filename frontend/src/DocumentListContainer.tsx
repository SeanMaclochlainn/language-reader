import { useGetPromptsQuery } from "./generated/graphql";
import DocumentList from "./DocumentList";
import { assert } from "./utils";

const DocumentListContainer = () => {
  const { loading, error, data } = useGetPromptsQuery();

  if (loading) return <p>Loading prompts…</p>;
  if (error) return <p>Error: {error.message}</p>;
  assert(data);

  return <DocumentList prompts={data.prompts.items} />;
};

export default DocumentListContainer;
