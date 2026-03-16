# Heat-Pulse AI - Project To-Do List (Vibecoding Edition)

This task list is designed so that Frontend and Backend can be developed simultaneously, focusing on rapid prototyping, mock connections, and "vibecoding" (leveraging AI tools heavily).

## General Setup
- [ ] Read through `HeatPulseAI_PRD_v3.docx` and `HeatPulseAI_DashboardDesignDoc.docx` to extract exact requirements.

---

## 🎨 Frontend (Dashboard Vibecoding)
*Goal: Build a beautiful, responsive, mock-driven dashboard layout first. Do not wait for the real backend.*

### Phase 1: Skeleton & Layout
- [ ] Scaffold the project using Next.js/Vite or equivalent fast modern framework.
- [ ] Install styling (Tailwind CSS) and UI components (e.g., shadcn/ui).
- [ ] Build the shell of the Dashboard (Navigation, Header, Main Content Area) based on the Design Doc.

### Phase 2: Mock Features
- [ ] Define the shape of the data needed to display dashboard widgets (JSON).
- [ ] Create mock JSON server or hardcoded dummy data for rapid UI iteration.
- [ ] Build key components (Charts, Tables, Indicators) and populate with mock data.
- [ ] Implement responsive behavior and smooth animations/transitions.

### Phase 3: Integration (Once Backend is ready)
- [ ] Swap mock data functions for real `fetch` / Axios API calls.
- [ ] Handle loading and error states for network operations.
- [ ] Verify functionality against backend API endpoints.

---

## ⚙️ Backend (API & AI Integration)
*Goal: Build robust endpoints and data flow that the frontend can eventually hook into. Use predefined mock payloads for the frontend dev team to use immediately.*

### Phase 1: Setup & API Design
- [ ] Scaffold backend app (e.g., FastAPI, Express.js, Node.js).
- [ ] Define exactly what JSON the frontend expects (from the PRD / Frontend Phase 2).
- [ ] Set up routing and basic API endpoints returning static test data.
- [ ] *Hand-off: Provide the frontend team with the API specs and test JSON early.*

### Phase 2: Database & Core Logic
- [ ] Model the database schema (e.g., Users, Pulse Data, Reports).
- [ ] Connect ORM and set up the local database (PostgreSQL/SQLite).
- [ ] Build CRUD operations for core entities.

### Phase 3: AI/Heat-Pulse Core Integration
- [ ] Integrate external AI service, local LLM, or Heat-Pulse specific ML logic.
- [ ] Build endpoints to trigger and stream AI inference.
- [ ] Secure endpoints and add basic authentication/authorization.
