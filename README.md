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
- **Docker & Docker Compose** (recommended for development)
- **npm** or **yarn**

### Quick Start with Docker (Recommended)

The easiest way to get started is using Docker Compose, which sets up PostgreSQL, Redis, and MQTT broker automatically.

```bash
# Start all infrastructure services
docker compose up -d

# Verify all containers are running
docker ps
```

This starts:
| Service | Port | Description |
|---------|------|-------------|
| PostgreSQL | 5432 | Database |
| Redis | 6379 | Job queue for scheduled rules |
| Mosquitto MQTT | 1883, 9001 | IoT device communication |

### Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env
```

Edit `.env` with your configuration:
```env
# Database (matches docker-compose)
DATABASE_URL="postgresql://rulex:rulex_dev@localhost:5432/rulex?schema=public"

# MQTT Broker
MQTT_BROKER_URL=mqtt://localhost:1883
MQTT_USERNAME=
MQTT_PASSWORD=

# Redis
REDIS_URL=redis://localhost:6379
```

Run database migrations:
```bash
npx prisma migrate deploy
```

Start the development server:
```bash
npm run dev
```

You should see:
```
INFO: Database connection established
INFO: Successfully connected to MQTT broker
INFO: Server running on port 3000
INFO: MQTT: connected
```

### MQTT Broker Setup

The MQTT broker (Eclipse Mosquitto) is configured for IoT device communication.

**Broker Details:**
- **Host:** localhost
- **MQTT Port:** 1883 (standard MQTT protocol)
- **WebSocket Port:** 9001 (for browser-based clients)
- **Authentication:** Anonymous access enabled (development only)

**Topic Structure:**
```
rulex/heating/{zone}/command   - Commands to heaters
rulex/heating/{zone}/status    - Status from heaters
rulex/sensors/{deviceId}/presence - Presence detection from ESP32
rulex/sensors/{deviceId}/status   - Sensor status updates
rulex/system/status            - System-wide status
rulex/system/heartbeat         - Heartbeat messages
```

**Testing MQTT Connection:**

1. Using mosquitto_sub (subscribe to all topics):
   ```bash
   docker exec rulex-mqtt mosquitto_sub -h localhost -t "rulex/#" -v
   ```

2. Using mosquitto_pub (publish a test message):
   ```bash
   docker exec rulex-mqtt mosquitto_pub -h localhost -t "rulex/heating/living_room/command" -m '{"action":"turn_on"}'
   ```

3. Test via API (presence detection):
   ```bash
   curl -X POST http://localhost:3000/api/sensors/presence \
     -H "Content-Type: application/json" \
     -d '{"device_id": "esp32_test", "zone": "living_room", "detected": true}'
   ```

**Configuration File:** `mqtt/config/mosquitto.conf`

### Manual Database Setup (Alternative)

If you prefer to run PostgreSQL locally without Docker:

1. **Install PostgreSQL** (if not already installed)
   - Windows: Download from https://www.postgresql.org/download/windows/
   - Mac: `brew install postgresql`
   - Linux: `sudo apt install postgresql`

2. **Start PostgreSQL service**
   ```bash
   # Mac
   brew services start postgresql
   # Linux
   sudo systemctl start postgresql
   ```

3. **Create the database**
   ```bash
   psql -U postgres
   CREATE DATABASE rulex;
   ```

4. **Update `.env`** with your local PostgreSQL credentials:
   ```env
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/rulex?schema=public"
   ```

### Useful Commands

```bash
# View database in Prisma Studio (GUI)
npx prisma studio

# Reset database (drop all data and re-migrate)
npx prisma migrate reset

# Generate Prisma client after schema changes
npx prisma generate

# View Docker container logs
docker compose logs -f mqtt
docker compose logs -f postgres

# Stop all Docker services
docker compose down
```

### Documentation

- [IoT DevKit Setup](docs/iot-devkit/README.md)

## Team

Group project for Integrative Development course.
