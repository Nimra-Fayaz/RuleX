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

### Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your configuration
npm run dev
```

### Documentation

- [IoT DevKit Setup](docs/iot-devkit/README.md)

## Team

Group project for Integrative Development course.
