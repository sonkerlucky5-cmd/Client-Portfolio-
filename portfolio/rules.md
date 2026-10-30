# Workspace Rules & Strict Instructions

## 🚨 STRICT INSTRUCTION: GitHub Push Policy
- **DO NOT PUSH TO GITHUB WITHOUT EXPLICIT USER INSTRUCTION.**
- Never execute `git push` under any circumstances unless the user explicitly types and commands it in the chat (e.g., "code push karo", "push to github").
- Local modifications and builds are allowed, but remote Git pushes are strictly prohibited until the user explicitly requests it.

---

## 🗄️ Database & Backend Architecture
- All portfolio items (thumbnails, posters, social media, print media, AI designs) are stored and managed via the **real PostgreSQL database** (`portfolio_items` table).
- The main backend server is located in `/backend` (at root level).
- No duplicate backend folder inside `portfolio/`.
- No extra or obsolete JSON data files (`data.json` removed).
- All sensitive credentials and database connection strings reside exclusively in `backend/.env`.

