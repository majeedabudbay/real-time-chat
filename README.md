# Real-Time Chat Application

A simplified real-time chat application built with Node.js, Vue.js, and WebSocket technology.

## Features

- JWT-based authentication with pre-defined users
- Real-time messaging using Socket.IO
- Single public chat room
- Message persistence in MongoDB
- Dockerized setup for easy development

## Tech Stack

- **Backend**: Node.js + Express + Socket.IO + MongoDB
- **Frontend**: Vue 3 + Vite + Pinia
- **Database**: MongoDB
- **Containerization**: Docker + Docker Compose

## Quick Start (Docker)

1. Clone the repository
2. Make sure you have Docker and Docker Compose installed
3. Run the application:
   ```bash
   docker-compose up --build
   ```
4. Wait for all services to start (this may take a few minutes on first run)
5. Access the application:
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:3000
   - MongoDB: localhost:27017
   - Mongo Express (DB UI): http://localhost:8081 (admin/admin)

### Useful Docker commands

```bash
# Start only backend (brings up mongo via depends_on)
docker-compose up -d backend

# Rebuild/start backend after code changes
docker-compose up -d --build backend

# Start DB UI
docker-compose up -d mongo-express

# Tail logs
docker-compose logs -f backend

# Stop everything
docker-compose down

# Stop and remove everything (including volumes)
docker-compose down -v
```

## Development Setup

### Prerequisites
- Docker and Docker Compose
- Node.js 18+ (for local development)

## Local Development (Optional)
If you prefer to run services locally instead of Docker:

#### Backend
```bash
cd backend
npm install
:: copy env file and configure
:: Windows (cmd)
copy env.example .env
npm run dev
```

#### Frontend
```bash
cd frontend
npm install
:: create .env (or .env.local)
:: Vite exposes only VITE_* variables
:: Example:
::   VITE_API_URL=http://localhost:3000
::   VITE_WS_URL=ws://localhost:3000
npm run dev
```

#### MongoDB
Make sure MongoDB is running locally on port 27017

## Pre-defined Users

- **Username**: alice, **Password**: password123
- **Username**: bob, **Password**: password123

## Architecture

```
┌─────────────┐    WebSocket    ┌─────────────┐    HTTP/JSON    ┌─────────────┐
│   Vue.js    │ ◄──────────────► │  Node.js    │ ◄──────────────► │  MongoDB    │
│  Frontend   │                 │  Backend    │                 │  Database   │
│             │                 │ (Express +  │                 │             │
│             │                 │  Socket.IO) │                 │             │
└─────────────┘                 └─────────────┘                 └─────────────┘
```

## Development

- Backend runs on port 3000
- Frontend runs on port 5173 (Vite dev server)
- MongoDB runs on port 27017
 - Mongo Express runs on port 8081

## Troubleshooting

### Common Issues

1. **Port already in use**: Make sure ports 3000, 5173, and 27017 are available
2. **MongoDB connection failed**: Wait for MongoDB container to fully start
3. **Frontend can't connect to backend**: Check if backend service is running
4. **Authentication errors**: Verify JWT_SECRET is set (backend .env or compose)

### Reset Everything
```bash
# Stop and remove all containers, networks, and volumes
docker-compose down -v

# Remove all images
docker-compose down --rmi all

# Start fresh
docker-compose up --build
```

## Next Steps (Future Enhancements)

- User registration system
- Multiple chat channels
- Private messaging
- File and Image uploads
- Message search