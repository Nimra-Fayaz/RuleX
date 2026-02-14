# Rulex - IoT Rule Automation Platform

An IFTTT-like platform for IoT rule automation. Create rules that connect triggers to actions across multiple services.

## Project Structure

```
rulex/
├── backend/          # Express.js API server
├── frontend/         # React application (coming soon)
├── docs/             # Documentation & architecture
```

## Services

- **Weather Service** - Fetches weather data, triggers on condition changes
- **Heating Service** - Controls heating via MQTT based on presence detection
- **Storage Service** - Logs data to CSV files

## Tech Stack

- **Backend:** Node.js, Express.js, PostgreSQL, Prisma
- **Frontend:** React (planned)
- **IoT:** MQTT for device communication
- **External APIs:** Weather API

## Getting Started

### Prerequisites

- **Node.js** v18+ 
- **PostgreSQL** v14+ (running locally or remote)
- **npm** or **yarn**

### Database Setup

1. **Install PostgreSQL** (if not already installed)
   - Windows: Download from https://www.postgresql.org/download/windows/
   - Mac: `brew install postgresql`
   - Linux: `sudo apt install postgresql`

2. **Start PostgreSQL service**
   ```bash
   # Windows (if installed as service, it starts automatically)
   # Mac
   brew services start postgresql
   # Linux
   sudo systemctl start postgresql
   ```

3. **Create the database** (optional - Prisma will create it automatically)
   ```bash
   # Connect to PostgreSQL
   psql -U postgres
   
   # Create database
   CREATE DATABASE rulex;
   ```

### Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env
```

Edit `.env` with your PostgreSQL credentials:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/rulex?schema=public"
```

Run database migrations:
```bash
# This creates the database (if needed) and all tables
npx prisma migrate dev

# (Optional) Seed the database with sample data
npm run db:seed
```

Start the development server:
```bash
npm run dev
```

### Useful Database Commands

```bash
# View database in Prisma Studio (GUI)
npx prisma studio

# Reset database (drop all data and re-migrate)
npx prisma migrate reset

# Generate Prisma client after schema changes
npx prisma generate
```

### Documentation

- [IoT DevKit Setup](docs/iot-devkit/README.md)

## Team

Group project for Integrative Development course.
