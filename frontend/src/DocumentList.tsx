import {
  useGetDocumentsQuery,
  useTranslateDocumentMutation,
} from "./generated/graphql";
import { assert } from "./utils";

const DocumentList = () => {
  const { loading, error, data } = useGetDocumentsQuery();
  const [translateDocument] = useTranslateDocumentMutation();

  if (loading) return <p>Loading documents...</p>;
  if (error) return <p>Error loading documents: {error.message}</p>;
  assert(data);
  return (
    <div>
      <h2>Documents</h2>
      {data.documents.items.length === 0 ? (
        <p>No documents found.</p>
      ) : (
        data.documents.items.map((doc) => (
          <div
            key={doc.id}
            style={{
              border: "1px solid #ccc",
              padding: "10px",
              marginBottom: "10px",
            }}
          >
            <h3>{doc.title}</h3>
            <p>{doc.content}</p>
            <small>
              Created at: {new Date(doc.createdAt).toLocaleString()}
            </small>
            <button
              onClick={() =>
                translateDocument({ variables: { documentId: doc.id } })
              }
            >
              Breakdown
            </button>
          </div>
        ))
      )}
    </div>
  );
};

export default DocumentList;
