# PRNexus — AI-Powered Platform

A full-stack AI platform offering multiple intelligent tools under one roof. Built with **FastAPI**, **React 19**, **PostgreSQL**, **ChromaDB**, and **OpenAI**.

Live at → **[prnexus.site](https://prnexus.site)**

---

## Services

### QueryNest — AI Document Q&A
Ask questions from any PDF or webpage and receive streamed, cited answers.

- Upload a PDF or paste any URL
- Embedded with HuggingFace sentence-transformers (`all-MiniLM-L6-v2`)
- Chunks stored in ChromaDB for semantic retrieval (RAG pipeline)
- Answers streamed token-by-token via SSE using OpenAI
- Source excerpts shown with every answer; each document is indexed once and reused for follow-up questions
- Hybrid retrieval: semantic vectors + BM25 keywords, fused with reciprocal rank fusion

### Chatraze — Persistent AI Chat
A ChatGPT-style persistent chat with memory, document support, and auto-compaction.

- Full conversation history stored in PostgreSQL
- Sidebar grouped by Today / Yesterday / Last 7 days / Older
- Attach a PDF to any conversation — RAG context injected automatically per message
- **Auto-compact**: when a conversation exceeds ~15k tokens, older messages are summarised by the LLM and replaced with a compact summary (transparent banner shown to user)
- Rename / delete conversations inline
- Streamed responses with markdown rendering

### MediScript *(Coming Soon)*
Decode prescriptions and medical notes into plain English with dosage alerts and drug interaction warnings.

---

## Architecture

```
Browser (React 19 + Vite)
    │
    ├── Public pages: Home, Pricing, Terms, Privacy
    └── Protected pages (JWT required): QueryNest, Chatraze, Products, Settings
            │
            ▼
    FastAPI (Python 3.11, Uvicorn)
            │
            ├── /api/v1/users      — Auth (register, login, logout, refresh, /me)
            ├── /api/v1/rag        — QueryNest RAG pipeline
            ├── /api/v1/chatraze   — Chatraze conversations + chat
            └── /api/v1/billing    — Razorpay payment & plan management
                    │
                    ├── PostgreSQL 16   — users, conversations, messages, billing
                    ├── ChromaDB        — vector store for document embeddings
                    └── OpenAI API      — LLM completions (streaming)
```

### Docker Compose (local)

```
db        → PostgreSQL 16 (port 5433)
backend   → FastAPI on port 8000
frontend  → React/nginx on port 80 (proxies /api/ → backend)
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, React Router v7 |
| UI components | PrimeReact, ReactMarkdown, GSAP (CardSwap / TextType animations) |
| Backend | FastAPI, SQLAlchemy 2, Uvicorn, Python 3.11 |
| Auth | Custom JWT (HS256, access + refresh tokens, blacklist table) |
| AI / LLM | OpenAI (`gpt-4o-mini` by default, configurable) |
| Embeddings | HuggingFace `sentence-transformers/all-MiniLM-L6-v2` |
| Vector store | ChromaDB (persistent, local) |
| Database | PostgreSQL 16 |
| Payments | Razorpay (orders + signature verification) |
| Email / jobs | Resend (OTP + plan emails), APScheduler (plan expiry, token cleanup) |
| Deployment | Railway (backend + frontend + DB as separate services) |
| Domain | prnexus.site (Spaceship → Railway custom domain) |

---

## Plans & Limits

| Plan | Daily AI Queries | Price |
|---|---|---|
| **Free** | 3 / day | $0 |
| **Premium** | 50 / day | Paid |
| **Elite** | 100 / day | Paid |

Query limits are shared across QueryNest and Chatraze. Limits reset at midnight daily. SuperAdmin accounts are exempt from limits.

---

## RAG Pipeline (QueryNest & Chatraze)

```
1. User uploads PDF  →  pypdf extracts text
   User pastes URL   →  LangChain WebBaseLoader fetches content

2. Text is split into overlapping chunks
   (chunk_size=1000, overlap=200)

3. Each chunk is embedded with HuggingFace sentence-transformer

4. Chunks + embeddings stored in ChromaDB
   (namespaced per user for QueryNest, per conversation for Chatraze)

5. User's question is embedded → top-4 nearest chunks retrieved

6. Chunks injected as context into OpenAI prompt → streamed answer

7. Frontend receives SSE events: metadata → token → token → done
```

---

## Auto-Compact (Chatraze)

When a Chatraze conversation's total token count exceeds ~15k tokens:

```
1. All messages except the 4 most recent are collected
2. OpenAI summarises them into a concise third-person summary
3. Old messages are deleted; summary saved as a system message (is_summary=true)
4. Conversation marked is_compacted=true
5. Frontend shows a subtle banner: "Earlier messages were summarised"
```

This mirrors Claude's compaction behaviour — seamless and transparent.

---

## Authentication Flow

```
POST /api/v1/users/signup    →  creates user (bcrypt hashed password), emails a 6-digit OTP
POST /api/v1/users/verify-otp →  verifies the email
POST /api/v1/users/login     →  returns access_token (30 min) + refresh_token (7 days)
POST /api/v1/users/refresh-token →  returns new access_token
POST /api/v1/users/logout    →  blacklists access_token
GET  /api/v1/users/me        →  returns user profile + plan
```

All protected endpoints require `Authorization: Bearer <access_token>`.

---

## Database Migrations

Migrations run automatically on startup from `fastapi-ai-project/migrations/*.sql`.

| File | Description |
|---|---|
| `001_add_signup_user_fields.sql` | User table (username, email, password_hash, names) |
| `002_add_plan_and_usage_fields.sql` | Plan, daily_query_count, last_query_date |
| `003_add_token_blacklist.sql` | JWT blacklist table |
| `004_add_stripe_customer_id.sql` | Legacy Stripe customer ID column |
| `005_chatraze_tables.sql` | chatraze_conversations, chatraze_messages, chatraze_documents |

---

## Local Development

### Prerequisites
- Docker + Docker Compose
- Node.js 20+
- Python 3.11+

### Backend

```bash
cd fastapi-ai-project
cp .env.example .env          # fill in OPENAI_API_KEY, JWT_SECRET_KEY, STRIPE_* etc.
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd react-ai-project
cp .env.example .env          # set VITE_API_BASE_URL=http://127.0.0.1:8000
npm install
npm run dev
```

### Docker (full stack)

```bash
docker compose up --build
# Frontend → http://localhost
# Backend  → http://localhost:8000
# Docs     → http://localhost:8000/docs
```

---

## Environment Variables

### Backend (`.env`)

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET_KEY` | Secret for signing JWTs |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Default: 30 |
| `REFRESH_TOKEN_EXPIRE_DAYS` | Default: 7 |
| `OPENAI_API_KEY` | OpenAI API key |
| `OPENAI_MODEL` | Default: `gpt-4o-mini` |
| `HUGGINGFACE_EMBEDDING_MODEL` | Default: `sentence-transformers/all-MiniLM-L6-v2` |
| `HUGGINGFACEHUB_API_TOKEN` | HuggingFace token (optional for public models) |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Razorpay credentials |
| `RAZORPAY_PREMIUM_AMOUNT` / `RAZORPAY_ELITE_AMOUNT` | Plan prices in paise |
| `RESEND_API_KEY` / `FROM_EMAIL` | Transactional email |
| `CHROMA_DB_DIR` | Vector store path. On Railway, mount a Volume and point this at it, or vectors are lost on redeploy |
| `MAX_UPLOAD_MB` | PDF upload limit (default 10, keep in sync with `client_max_body_size` in nginx.conf) |

### Frontend (`.env`)

| Variable | Description |
|---|---|
| `VITE_API_BASE_URL` | Backend base URL (empty string in production when nginx proxies) |

---

## Project Structure

```
ai_nexus/
├── docker-compose.yml
├── fastapi-ai-project/
│   ├── main.py                        # App entry, middleware, startup
│   ├── database.py                    # SQLAlchemy engine + migration runner
│   ├── middleware.py                  # Response wrapper, error handlers
│   ├── migrations/                    # SQL migration files (auto-applied)
│   ├── models/
│   │   ├── user_model.py              # User + PLAN_LIMITS
│   │   ├── token_blacklist_model.py
│   │   └── chatraze_model.py          # Conversation, Message, Document
│   ├── schemas/
│   │   ├── user_schema.py
│   │   └── rag_schema.py
│   ├── services/
│   │   ├── auth_services.py           # JWT, password hashing, usage limits
│   │   ├── rag_services.py            # PDF/URL extraction, embeddings, ChromaDB, streaming
│   │   ├── chatraze_services.py       # Chat, RAG injection, auto-compact
│   │   ├── payment_services.py        # Razorpay orders + verification
│   │   ├── email_service.py           # Resend emails
│   │   └── scheduler_service.py       # Plan expiry + token cleanup jobs
│   └── api/v1/endpoints/
│       ├── user_endpoint.py
│       ├── rag_endpoint.py
│       ├── chatraze_endpoint.py
│       └── billing_endpoint.py
└── react-ai-project/
    ├── src/
    │   ├── pages/
    │   │   ├── HomePage.tsx            # Public landing page
    │   │   ├── LoginPage.tsx
    │   │   ├── SignupPage.tsx
    │   │   ├── ProductsPage.tsx        # Service catalogue
    │   │   ├── QueryNestPage.tsx       # RAG Q&A tool
    │   │   ├── ChatrazePage.tsx        # Persistent AI chat
    │   │   ├── UpgradePage.tsx         # Pricing (public, read-only for guests)
    │   │   ├── SettingsPage.tsx
    │   │   ├── TermsPage.tsx
    │   │   └── PrivacyPage.tsx
    │   ├── components/
    │   │   ├── common/
    │   │   │   ├── Navbar.tsx
    │   │   │   ├── Footer.tsx
    │   │   │   ├── PublicLayout.tsx    # Navbar + Footer + animated background
    │   │   │   ├── ChatrazeLayout.tsx  # Full-screen layout (background only)
    │   │   │   └── LoginBackground.tsx
    │   │   ├── CardSwap.tsx            # GSAP 3D card animation (ReactBits)
    │   │   └── TextType.tsx            # Typewriter effect (ReactBits)
    │   ├── routes/
    │   │   ├── routes.ts
    │   │   └── AppRoutes.tsx
    │   └── common/
    │       ├── apiService.ts
    │       └── utils.ts
    └── nginx.conf                      # SPA routing + /api/ proxy to backend
```
