# Heat-Pulse AI - Project To-Do List (Vibecoding Edition)

This task list is designed so that Frontend and Backend can be developed simultaneously, focusing on rapid prototyping, mock connections, and "vibecoding" (leveraging AI tools heavily).

## General Setup
- [x] Read through `HeatPulseAI_PRD_v3.docx` and `HeatPulseAI_DashboardDesignDoc.docx` to extract exact requirements.

---

## 🎨 Frontend (Dashboard Vibecoding)
*Goal: Build a beautiful, responsive, mock-driven dashboard layout first. Do not wait for the real backend.*

### Phase 1: Skeleton & Layout
- [x] Scaffold the project using Next.js/Vite or equivalent fast modern framework.
- [x] Install styling (Tailwind CSS) and UI components (e.g., shadcn/ui).
- [x] Build the shell of the Dashboard (Navigation, Header, Main Content Area) based on the Design Doc.

### Phase 2: Mock Features
- [x] Define the shape of the data needed to display dashboard widgets (JSON).
- [x] Create mock JSON server or hardcoded dummy data for rapid UI iteration.
- [x] Build key components (Charts, Tables, Indicators) and populate with mock data.
- [x] Implement responsive behavior and smooth animations/transitions.

### Phase 3: Integration (Once Backend is ready)
- [x] Swap mock data functions for real `fetch` / Axios API calls.
- [ ] Handle loading and error states for network operations.
- [ ] Verify functionality against backend API endpoints.

---

## ⚙️ Backend (API & AI Integration)
*Goal: Build robust endpoints and data flow that the frontend can eventually hook into. Use predefined mock payloads for the frontend dev team to use immediately.*

### Phase 1: Setup & API Design
- [x] Scaffold backend app (e.g., FastAPI, Express.js, Node.js).
- [x] Define exactly what JSON the frontend expects (from the PRD / Frontend Phase 2).
- [x] Set up routing and basic API endpoints returning static test data.
- [x] *Hand-off: Provide the frontend team with the API specs and test JSON early.*

### Phase 2: Database & Core Logic
- [ ] Model the database schema (e.g., Users, Pulse Data, Reports).
- [ ] Connect ORM and set up the local database (PostgreSQL/SQLite).
- [ ] Build CRUD operations for core entities.

### Phase 3: AI/Heat-Pulse Core Integration
- [ ] Integrate external AI service, local LLM, or Heat-Pulse specific ML logic.
- [ ] Build endpoints to trigger and stream AI inference.
- [ ] Secure endpoints and add basic authentication/authorization.
