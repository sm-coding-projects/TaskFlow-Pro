# Claude Code Context for TaskFlow Pro

## Project Overview
TaskFlow Pro - A modern, real-time kanban board application optimized for local macOS development with minimal setup complexity.

## Current Stack
**Frontend**: React 18, TypeScript 5.x, Vite, Tailwind CSS, Framer Motion, React Beautiful DnD, Zustand, Socket.io-client
**Backend**: Node.js 20.x, Express 4, Socket.io, Prisma ORM, JWT, bcrypt
**Database**: SQLite (zero-config local database)
**Testing**: Vitest (frontend), Jest (backend), Playwright (E2E)

## Project Structure
```
taskflow-pro/
├── frontend/           # React TypeScript application
│   ├── src/
│   │   ├── components/ # React components
│   │   ├── stores/     # Zustand state management
│   │   └── lib/        # Utilities and helpers
│   └── tests/
├── backend/            # Node.js Express API
│   ├── src/
│   │   ├── routes/     # API endpoints
│   │   ├── prisma/     # Database ORM
│   │   └── socket/     # WebSocket handlers
│   └── tests/
└── database/           # SQLite database file
```

## Key Commands
```bash
npm run setup      # One-time setup (install + database)
npm run dev        # Start both frontend and backend
npm run test       # Run all tests
npm run db:reset   # Reset database with seed data
```

## Current Features
- 4-column kanban board (To Do, In Progress, In Review, Done)
- Drag-and-drop card management
- Real-time synchronization via WebSocket
- User authentication with JWT
- Card prioritization (low, medium, high, urgent)
- Search and filter functionality
- Dark/light theme support
- Keyboard shortcuts (n: new card, /: search, cmd+k: quick actions)

## API Endpoints
- POST /api/auth/login - User authentication
- GET /api/boards/:id - Get board with columns
- GET /api/boards/:id/cards - Get all cards
- POST /api/cards - Create new card
- PUT /api/cards/:id - Update card
- DELETE /api/cards/:id - Delete card
- POST /api/cards/:id/move - Move card

## WebSocket Events
- card:create/created - New card creation
- card:update/updated - Card modifications
- card:move/moved - Card position changes
- card:delete/deleted - Card removal
- column:rename/renamed - Column title changes
- user:joined/left - User presence

## Database Schema
- users (id, email, name, passwordHash, avatarColor)
- boards (id, name, createdAt)
- columns (id, boardId, title, position)
- cards (id, columnId, title, description, priority, assigneeId, position)

## Demo Accounts
- admin@demo.com (password: demo)
- alice@demo.com (password: demo)
- bob@demo.com (password: demo)

## Recent Changes
- Initial project setup with modern tech stack
- Implemented real-time WebSocket synchronization
- Added drag-and-drop with React Beautiful DnD
- Set up SQLite with Prisma ORM
- Created demo seed data

## Known Issues
None yet - initial implementation

## Testing Approach
1. Contract tests first (API schemas)
2. Integration tests (API + Database)
3. E2E tests (Playwright)
4. Component tests (Vitest + Testing Library)

## Performance Targets
- Real-time sync: < 1 second
- Drag animations: 60fps
- Initial load: < 2 seconds
- Card operations: < 200ms