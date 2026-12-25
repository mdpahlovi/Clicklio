<p align="center">
  <img alt="Clicklio" src="./client/public/logo.png" width="96" />
</p>

<h1 align="center">Clicklio</h1>

<p align="center">
  <strong>An open-source, virtual collaborative whiteboard tool for real-time sketching and brainstorming.</strong>
</p>

<p align="center">
  <a href="https://clicklio.vercel.app">Live App</a>
</p>

<p align="center">
  <img alt="Clicklio collaborative whiteboard preview" src="./client/public/screenshot.jpg" width="100%" />
</p>

## Features

- **Infinite Canvas:** Zoom and pan without running out of room, with an adaptive grid, snap guides, and multi-selection. Supports undo/redo history, clipboard actions, and keyboard shortcuts.
- **Drawing and Styling:** Sketch with rectangles, diamonds, triangles, circles, freehand strokes, text, tables, images, and an eraser. Edit text inside shapes and table cells, and customize colors, strokes, corner radius, opacity, and fonts.
- **Smart Connectors:** Bind lines and arrows to shape connection points. Connected endpoints stay attached and update automatically as shapes are moved or resized.
- **Real-Time Collaboration:** Start a live session and share the link to draw together in real time. Syncs shapes, connections, active participants, and cursors across connected clients.
- **Offline and Local-First:** Autosave shapes and connections locally in IndexedDB, with a service worker caching the app for offline use. Offline edits are queued in an outbox and replayed on reconnect.
- **Export and Recording:** Export the canvas as a PNG image. Record the screen with audio, and add a draggable webcam overlay on the canvas.
- **Rooms and Auth:** Sign in with email and password or Google OAuth. Create and manage private rooms from a dashboard.

## Tech Stack

| Workspace             | Stack                                                                                                                                                       |
| :-------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`client/`](./client) | TypeScript, React, TanStack Router, Query & Form, Konva, `perfect-freehand`, Zustand, Tailwind CSS, Radix UI / shadcn, Socket.IO Client, Better Auth, `idb` |
| [`server/`](./server) | TypeScript, NestJS, Socket.IO, Drizzle ORM, PostgreSQL, Redis (`ioredis`), Better Auth, Nodemailer                                                          |

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) and [Docker](https://www.docker.com/)

### Run Backend with Docker Compose

Create a `.env` file at the project root:

```env
NODE_ENV=development
PORT=4000
APP_NAME=Clicklio
API_PREFIX=api
CLIENT=http://localhost:3000

DATABASE_URL=postgresql://postgres:postgres@localhost:5432/clicklio
REDIS_URL=redis://localhost:6379

BETTER_AUTH_URL=http://localhost:4000
BETTER_AUTH_SECRET=your-auth-secret

EMAIL_USER=you@gmail.com
EMAIL_PASS=your-gmail-app-password

GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
```

Start the services:

```bash
docker compose up -d --build
```

Once the database and backend are ready, run the migrations:

```bash
docker exec clicklio_backend npm run db:migrate
```

### Run Frontend

Create `client/.env` pointing to the backend:

```env
VITE_APP_SERVER=http://localhost:4000
```

Then install dependencies and start the app:

```bash
cd client
npm ci
npm run dev
```
