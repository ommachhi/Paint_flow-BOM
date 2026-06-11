# PaintFlow AI

PaintFlow AI is an AI-powered paint billing and inventory management system with a React/Vite frontend, Express/TypeScript backend, and FastAPI AI service.

## Structure

- `frontend/` - React 18, Vite, Tailwind CSS, shadcn-style UI, routing, charts, forms, and local state management
- `backend/` - Node.js, Express, TypeScript, Mongoose models, billing, inventory, reporting, analytics, and scanner APIs
- `ai-service/` - FastAPI OCR, matching, and description generation service

## Run locally

1. Start MongoDB if you want persistence.
2. Set environment variables.
3. Install dependencies in each package.
4. Run the backend, AI service, and frontend in separate terminals.

### Backend

- `PORT=5000`
- `MONGODB_URI=mongodb://127.0.0.1:27017/paintflow_ai`
- `AI_SERVICE_URL=http://localhost:8000`

Run:

```bash
cd backend
npm install
npm run dev
```

### AI service

Run:

```bash
cd ai-service
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Frontend

Run:

```bash
cd frontend
npm install
npm run dev
```

## Notes

- The frontend defaults to dark mode and opens on the dashboard.
- The backend ships with in-memory fallback seed data if `MONGODB_URI` is not provided.
- The scanner page works with the AI service when available and falls back to local OCR data when it is not.
