import { gql } from "@apollo/client";

export const GET_DOCUMENTS = gql`
  query GetDocuments {
    documents {
      items {
        id
        title
        content
        createdAt
      }
    }
  }
`;
