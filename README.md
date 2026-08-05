# Restaurant

Monorepo for the restaurant platform.

## Structure

| Folder            | Description                | Tech                    |
| ----------------- | -------------------------- | ----------------------- |
| `frontend/`       | Web application            | React, Vite, TypeScript |
| `backend/`        | Lambda functions           | TypeScript              |
| `infrastructure/` | AWS infrastructure as code | AWS CDK, TypeScript     |

## Prerequisites

- Node.js >= 22
- pnpm >= 11

## Getting started

```bash
pnpm install
```

## Commands

| Command                 | Description                   |
| ----------------------- | ----------------------------- |
| `pnpm run dev`          | Start frontend dev server     |
| `pnpm run build`        | Build all packages            |
| `pnpm run lint`         | Run ESLint                    |
| `pnpm run format`       | Format with Prettier          |
| `pnpm run format:check` | Check formatting              |
| `pnpm run synth`        | Synthesize CDK CloudFormation |

## Per-package commands

```bash
pnpm --filter frontend dev          # frontend dev server
pnpm --filter backend build         # compile Lambda functions to dist/
pnpm --filter infrastructure synth  # synthesize CDK app
pnpm --filter infrastructure deploy # deploy stacks to AWS (requires AWS credentials + bootstrap)
```

## CI

GitHub Actions (`.github/workflows/ci.yml`) runs install, lint, format check, build, and CDK synth on every push to `main` and on pull requests.
