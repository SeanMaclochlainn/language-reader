# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a full-stack language learning application that allows users to upload documents, select text passages, and get AI-powered explanations using customizable prompts. The application consists of:

- **Backend**: Django with GraphQL API using a PostgreSQL database
- **Frontend**: React with TypeScript, Vite, and Apollo Client for GraphQL
- **AI Integration**: OpenAI GPT-4o for text explanations

## Architecture

### Backend (Django)
- **Models**: Document, Prompt, Explanation with UUID-based identification
- **GraphQL API**: Custom GraphQL schema with queries and mutations
- **Explainer Pattern**: Abstract base class with OpenAI implementation
- **Database**: PostgreSQL with Django ORM

### Frontend (React + TypeScript)
- **GraphQL Client**: Apollo Client for data fetching
- **Code Generation**: GraphQL Code Generator for TypeScript types
- **UI Components**: DocumentPage, DocumentListContainer, DocumentUploader
- **Styling**: CSS modules and component-specific stylesheets

## Development Commands

### Backend (from `/backend` directory)
```bash
# Setup virtual environment and install dependencies
make env

# Run development server (starts both backend and frontend in tmux)
make run

# Stop development servers
make stop

# Code formatting and linting
make fixup    # Auto-fix imports, format with black
make lint     # Check code quality (isort, black, flake8, mypy)

# Manual Django commands
direnv exec . django-admin runserver
direnv exec . django-admin migrate
direnv exec . django-admin shell
```

### Frontend (from `/frontend` directory)
```bash
# Development server
npm run dev

# Build for production
npm run build

# Testing
npm run test

# Code quality
npm run lint
npm run prettier

# GraphQL code generation
npm run graphql:generate-types
```

## Key Files and Patterns

### Backend
- `models.py`: Core data models with UUID natural keys
- `views/graphql.py`: GraphQL schema and resolvers
- `explainer.py`: AI explanation service abstraction
- `fixtures/`: JSON fixtures for development data

### Frontend
- `generated/graphql.ts`: Auto-generated GraphQL types and TypedDocumentNodes (no generated React hooks)
- `graphql/`: GraphQL queries and mutations
- Component pattern: Each component has its own CSS file

## Database and Fixtures

- Uses Django's natural key system for consistent UUID-based fixtures
- Fixtures are managed via `sync_fixtures` management command
- Development database runs in a docker postgres container

## Code Quality Standards

- **Python**: Black formatting (100 char line length), isort, mypy type checking
- **TypeScript**: ESLint with strict TypeScript rules, Prettier formatting
- **Testing**: Vitest for frontend, Django test framework for backend

## GraphQL Integration

The application uses the graphql_core pip package
- Document CRUD operations
- Prompt management
- Text explanation generation with position tracking
- Real-time explanation creation via mutations

## AI Integration

Text explanations are generated using OpenAI's GPT-4o model through the `OpenAIExplainer` class. The system supports:
- Customizable prompts for different explanation types
- Text selection with start/end positions
- Explanation persistence with document relationships

## Development tips

- Use `direnv exec . django-admin <command>` for all Django management commands

## Coding style

- Use absolute imports rather than relative imports
- Only add comments when its not obvious what the code is doing
- Code should be written concisely
- Always use pytest for python tests
- Don't use test case classes
- Don't overtest - when writing a test for something, a single test that fails without the code change is generally sufficient. Use the existing tests as inspiration for how the test should be written/formatted


## Elastic Beanstalk

- The Elastic Beanstalk CLI binary (eb) is in the virtual environment in the backend directory. To run eb commands you need to append --profile AdministratorAccess-475822812687 to each command
