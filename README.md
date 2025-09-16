# TaskFlow Pro

A modern, real-time kanban board application built with React and Node.js.

## Features

- 🎯 **Real-time collaboration** - Multiple users can work simultaneously with WebSocket synchronization
- 🎨 **Drag & Drop** - Intuitive card management with React Beautiful DnD
- 🔒 **User Authentication** - Secure JWT-based authentication system
- 🎭 **Dark/Light Theme** - Toggle between themes for comfortable viewing
- ⚡ **Fast Performance** - Optimized for 60fps animations and sub-200ms operations
- 🔍 **Search & Filter** - Quick card discovery with advanced filtering
- ⌨️ **Keyboard Shortcuts** - Power user features (n: new card, /: search, cmd+k: quick actions)
- 📱 **Responsive Design** - Works seamlessly on desktop and mobile

## Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for fast development and building
- **Tailwind CSS** for styling
- **Framer Motion** for animations
- **React Beautiful DnD** for drag and drop
- **Zustand** for state management
- **Socket.io Client** for real-time communication

### Backend
- **Node.js 20** with Express
- **Socket.io** for WebSocket communication
- **Prisma ORM** with SQLite database
- **JWT** for authentication
- **bcrypt** for password hashing

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up the database**
   ```bash
   cd backend && npm run init-db
   ```

3. **Start development servers**
   ```bash
   npm run dev
   ```

4. **Access the application**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:3001

## Demo Accounts

Try the app with these pre-configured accounts:
- **admin@demo.com** / demo
- **alice@demo.com** / demo
- **bob@demo.com** / demo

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

## Available Scripts

- `npm run dev` - Start both frontend and backend in development mode
- `npm run test` - Run all tests
- `npm run build` - Build for production
- `npm run db:reset` - Reset database with fresh seed data

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login

### Boards & Cards
- `GET /api/boards/:id` - Get board with columns
- `GET /api/boards/:id/cards` - Get all cards
- `POST /api/cards` - Create new card
- `PUT /api/cards/:id` - Update card
- `DELETE /api/cards/:id` - Delete card
- `POST /api/cards/:id/move` - Move card between columns

## Real-time Events

The application uses WebSocket for real-time synchronization:
- `card:create/created` - New card creation
- `card:update/updated` - Card modifications
- `card:move/moved` - Card position changes
- `card:delete/deleted` - Card removal
- `user:joined/left` - User presence updates

## Performance Targets

- ⚡ Real-time sync: < 1 second
- 🎬 Drag animations: 60fps
- 🚀 Initial load: < 2 seconds
- ⚡ Card operations: < 200ms

## License

MIT License - see LICENSE file for details.