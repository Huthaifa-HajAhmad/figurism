# Figurism

A modern web application built with a scholarly modern design system.

## Tech Stack
- **Web App**: Next.js 15 (App Router, TypeScript, Tailwind CSS v4)
- **API**: Python FastAPI
- **Database**: PostgreSQL (via Prisma ORM)
- **Cache**: Redis
- **Auth**: Auth.js with Google OAuth
- **Monorepo**: pnpm workspaces + Turborepo

## Prerequisites
- Node.js 20+
- pnpm 9+
- Python 3.12+
- Docker

## Quick Start

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd figurism
   ```

2. **Setup environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your actual values
   ```

3. **Start infrastructure**
   ```bash
   docker-compose up -d
   ```

4. **Install dependencies**
   ```bash
   pnpm install
   ```

5. **Generate Prisma client and push schema**
   ```bash
   pnpm db:generate
   pnpm db:push
   ```

6. **Start development servers**
   ```bash
   pnpm dev
   ```

## Project Structure
```
figurism/
├── apps/
│   ├── api/          # FastAPI backend
│   └── web/          # Next.js frontend
├── packages/         # Shared configurations and code
├── docker-compose.yml
├── pnpm-workspace.yaml
├── turbo.json
└── package.json
```

## Contributing
[Placeholder for contributing guidelines]
