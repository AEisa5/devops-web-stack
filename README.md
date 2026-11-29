# 🚀 DevOps Web Stack

### Containerized Task Management Application with Reverse Proxy, Load Balancing, Network Isolation & Monitoring

A multi-container Task Management application deployed using Docker Compose. This project demonstrates practical DevOps concepts including containerization, service orchestration, reverse proxying, backend replication, network segmentation, persistent storage, health checks, resource management, and infrastructure monitoring.

The stack includes a frontend, a Node.js backend API, PostgreSQL database, Nginx reverse proxy, and a monitoring stack powered by Prometheus, Grafana, cAdvisor, and PostgreSQL Exporter.

---

## 📌 Project Overview

This project aims to build, deploy, and monitor a containerized web application while applying real-world DevOps practices.

The application is deployed using Docker Compose and designed with separated application, database, and monitoring networks.

### Key Features

- Multi-container application deployment using Docker Compose.
- Containerized frontend and backend services.
- Node.js and Express REST API.
- PostgreSQL 17 database with persistent storage.
- Nginx reverse proxy and load balancing.
- Two backend replicas for request distribution and service resilience.
- Isolated Docker networks.
- Internal database network.
- Health checks for service monitoring.
- CPU and memory resource limits and reservations.
- Persistent volumes for database and monitoring data.
- Prometheus metrics collection.
- Grafana dashboards and visualization.
- cAdvisor container monitoring.
- PostgreSQL Exporter for database metrics.
- Docker log rotation configuration.
- Automatic container restart policies.

---

# 🏗️ Architecture

## High-Level Architecture

The application follows a multi-tier architecture with dedicated application, database, and monitoring layers.

![High-Level Architecture](Screen%20Shots/architecture.png)

### Architecture Components

| Component | Responsibility |
|---|---|
| Nginx Proxy | Entry point, reverse proxy, and request routing |
| Frontend | Task management web interface |
| Backend API | REST API, application logic, and database interaction |
| Backend Replicas | Multiple backend instances for request distribution |
| PostgreSQL | Persistent relational database |
| Prometheus | Metrics collection and storage |
| Grafana | Monitoring dashboards and visualization |
| cAdvisor | Container resource monitoring |
| PostgreSQL Exporter | PostgreSQL metrics exporter |

---

## 🔄 Application Request Flow

1. The user accesses the application through the Nginx reverse proxy.
2. Nginx receives incoming HTTP requests on port `8080`.
3. Frontend requests are forwarded to the frontend service.
4. API requests are routed to the backend service.
5. Nginx distributes API traffic across the backend replicas.
6. Backend instances process requests and communicate with PostgreSQL.
7. PostgreSQL stores task data persistently.
8. Responses are returned to the user through Nginx.

---

# 🧩 Application Architecture

![Application Architecture](Screen%20Shots/application-architecture.png)

The application is divided into independent services:

### Frontend

- Static web application.
- Provides the task management interface.
- Communicates with the backend API.
- Containerized and isolated from the database network.

### Backend

- Built using Node.js and Express.js.
- Provides REST API endpoints.
- Handles task operations and application logic.
- Connects to PostgreSQL.
- Runs with two replicas.
- Exposes application metrics for Prometheus monitoring.

### Database

- PostgreSQL 17 Alpine.
- Stores task data.
- Uses Docker volumes for persistent storage.
- Accessible through the dedicated database network.

### Reverse Proxy

- Nginx Alpine.
- Central entry point for application traffic.
- Routes frontend and API requests.
- Distributes API traffic across backend instances.

---

# 🌐 Docker Network Architecture

![Docker Network Architecture](Screen%20Shots/network-architecture.png)

The project uses three dedicated Docker networks to implement network segmentation.

## 1. Edge Network — `edge-net`

Connects application-facing services.

Services:

- Proxy
- Frontend
- Backend

Purpose:

- Application traffic communication.
- Frontend access through Nginx.
- API routing to backend replicas.

## 2. Database Network — `db-net`

An internal Docker network used for database communication.

Services:

- Backend
- PostgreSQL
- PostgreSQL Exporter

Configuration:

```yaml
internal: true
```

Benefits:

- Isolated database communication.
- Database is not directly exposed to the host.
- Frontend and proxy cannot directly access the database network.
- Reduces unnecessary network connectivity.

## 3. Monitoring Network — `monitoring-net`

Connects monitoring components and services exposing metrics.

Services include:

- Prometheus
- Grafana
- cAdvisor
- Backend
- PostgreSQL Exporter

Purpose:

- Metrics collection.
- Monitoring communication.
- Service observability.

---

# ⚖️ Reverse Proxy & Load Balancing

Nginx acts as the main entry point for the application.

### Responsibilities

- Accept incoming HTTP traffic.
- Route frontend requests.
- Forward API requests to the backend.
- Distribute requests across backend replicas.
- Provide a centralized access point.

The application is exposed through:

```text
http://SERVER-IP:8080
```

The backend is configured with two replicas to demonstrate service replication and request distribution.

> Backend replication improves request distribution and application-level resilience. However, this project does not provide complete production-grade High Availability because the database and other infrastructure components may still represent single points of failure.

---

# 🗄️ PostgreSQL Database

The application uses PostgreSQL 17 Alpine.

### Features

- Persistent database storage.
- Dedicated internal Docker network.
- Database health check.
- Backend database connectivity.
- Environment-based configuration.

### Persistent Volume

```text
postgres_data
```

The volume is mounted to:

```text
/var/lib/postgresql/data
```

This ensures database data survives container recreation.

---

# 📊 Monitoring & Observability

The project implements a monitoring stack to observe application behavior, container performance, and database health.

## Monitoring Architecture

![Monitoring Architecture](Screen%20Shots/monitoring-architecture.png)

---

## Prometheus

Prometheus collects and stores metrics from configured monitoring targets.

### Monitoring Targets

- Prometheus
- Backend API
- cAdvisor
- PostgreSQL Exporter

### Features

- Periodic metric scraping.
- Time-series metrics storage.
- Application metrics monitoring.
- Container monitoring.
- Database monitoring.

Access Prometheus:

```text
http://SERVER-IP:9090
```

Targets page:

```text
http://SERVER-IP:9090/targets
```

---

## Grafana

Grafana provides dashboards for visualizing metrics collected by Prometheus.

### Dashboard Monitoring

- HTTP request metrics.
- Request rates.
- HTTP status codes.
- API performance.
- Backend health.
- Container CPU usage.
- Container memory usage.
- PostgreSQL metrics.
- Monitoring target status.

Access Grafana:

```text
http://SERVER-IP:3000
```

### Default Development Credentials

```text
Username: admin
Password: admin
```

> Change default credentials before deploying the application in a publicly accessible or production environment.

---

## cAdvisor

cAdvisor monitors container-level resource consumption.

Metrics include:

- Container CPU usage.
- Container memory usage.
- Resource utilization.
- Container performance statistics.

---

## PostgreSQL Exporter

PostgreSQL Exporter exposes PostgreSQL metrics for Prometheus.

It provides visibility into:

- Database connections.
- Database activity.
- PostgreSQL statistics.
- Database performance metrics.

---

# ⚙️ Resource Management

The Docker Compose configuration defines CPU and memory resource limits and reservations for services.

This demonstrates:

- CPU allocation.
- Memory allocation.
- Resource limits.
- Resource reservations.
- Container resource planning.
- Prevention of uncontrolled resource consumption.

Example:

```yaml
deploy:
  resources:
    limits:
      cpus: "0.25"
      memory: 512M
    reservations:
      cpus: "0.05"
      memory: 128M
```

Resource configurations are customized based on the requirements of each service.

---

# 🩺 Health Checks & Restart Policies

Health checks are configured to verify the operational status of important services.

Examples:

| Service | Health Check |
|---|---|
| Frontend | HTTP response |
| Backend | `/health` endpoint |
| PostgreSQL | `pg_isready` |
| Nginx | Proxy health endpoint |
| Prometheus | Prometheus health endpoint |
| Grafana | Grafana health API |
| cAdvisor | `/healthz` |
| PostgreSQL Exporter | Metrics endpoint |

Restart policies are configured to improve service recovery when containers unexpectedly stop.

---

# 💾 Persistent Storage

Docker named volumes are used to persist important service data.

| Volume | Purpose |
|---|---|
| `postgres_data` | PostgreSQL database persistence |
| `prometheus_data` | Prometheus metrics storage |
| `grafana_data` | Grafana configuration and data persistence |

Persistent volumes allow data to survive container recreation.

> Removing Docker volumes will permanently delete the data stored in them.

---

# 🛠️ Technologies Used

| Category | Technology |
|---|---|
| Containerization | Docker |
| Orchestration | Docker Compose |
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js |
| API Framework | Express.js |
| Database | PostgreSQL 17 |
| Reverse Proxy | Nginx |
| Monitoring | Prometheus |
| Visualization | Grafana |
| Container Monitoring | cAdvisor |
| Database Monitoring | PostgreSQL Exporter |
| Networking | Docker Bridge Networks |
| Operating System | Linux |
| Version Control | Git & GitHub |

---

# 📁 Project Structure

```text
devops-web-stack/
│
├── Back-End/
│   ├── Dockerfile
│   ├── server.js
│   └── package.json
│
├── Front-End/
│   ├── Dockerfile
│   ├── index.html
│   ├── app.js
│   └── style.css
│
├── monitoring/
│   └── prometheus/
│       └── prometheus.yml
│
├── proxy/
│   └── nginx.conf
│
├── Screen Shots/
│   ├── architecture.png
│   ├── application-architecture.png
│   ├── network-architecture.png
│   └── monitoring-architecture.png
│
├── docker compose.yaml
└── README.md
```

---

# 🚀 Deployment Guide

## Prerequisites

Ensure the following tools are installed:

- Linux server
- Docker
- Docker Compose
- Git

Verify Docker installation:

```bash
docker --version
```

Verify Docker Compose:

```bash
docker compose version
```

---

## 1. Clone the Repository

```bash
git clone https://github.com/AEisa5/devops-web-stack.git
```

Navigate to the project directory:

```bash
cd devops-web-stack
```

---

## 2. Configure Environment Variables

Create the environment configuration file:

```bash
vim .env
```

Example configuration:

```env
POSTGRES_DB=tasksdb
POSTGRES_USER=webapp
POSTGRES_PASSWORD=CHANGE_ME_TO_A_STRONG_PASSWORD
```

Configure the variables according to the environment variables referenced in the Compose file.

> Do not commit your `.env` file or real credentials to GitHub.

---

## 3. Build and Start the Application

```bash
docker compose -f "docker compose.yaml" up -d --build
```

This command:

- Builds application images.
- Creates required Docker networks.
- Creates persistent volumes.
- Starts the application services.
- Starts the monitoring stack.

---

## 4. Verify the Deployment

Check running containers:

```bash
docker compose -f "docker compose.yaml" ps
```

Check container health:

```bash
docker ps
```

Check logs:

```bash
docker compose -f "docker compose.yaml" logs
```

Follow logs:

```bash
docker compose -f "docker compose.yaml" logs -f
```

View a specific service:

```bash
docker compose -f "docker compose.yaml" logs -f backend
```

---

# 🌍 Access Services

| Service | URL |
|---|---|
| Task Management Application | `http://SERVER-IP:8080` |
| Prometheus | `http://SERVER-IP:9090` |
| Grafana | `http://SERVER-IP:3000` |

Replace `SERVER-IP` with the server's IP address.

---

# 🔌 API Endpoints

The backend provides REST API endpoints for task management.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Health check |
| GET | `/ready` | Readiness check |
| GET | `/tasks` | Retrieve tasks |
| POST | `/tasks` | Create a task |

## Retrieve Tasks

```bash
curl http://localhost:8080/api/tasks
```

## Create a Task

```bash
curl -X POST http://localhost:8080/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Learn Docker Compose"}'
```

## Health Check

```bash
curl http://localhost:8080/health
```

> API routing paths may depend on the Nginx configuration. Use the corresponding API prefix when requests are routed through the proxy.

---

# 🧪 Testing & Troubleshooting

## Check Running Containers

```bash
docker compose -f "docker compose.yaml" ps
```

## Monitor Container Resource Usage

```bash
docker stats
```

## Inspect Docker Networks

```bash
docker network ls
```

## Inspect a Network

```bash
docker network inspect edge-net
```

## Test Application

```bash
curl -I http://localhost:8080
```

## Test API

```bash
curl http://localhost:8080/api/tasks
```

## Check Prometheus Targets

Open:

```text
http://SERVER-IP:9090/targets
```

Verify that the monitoring targets are reporting healthy status.

---

# 🛑 Stopping the Stack

Stop the containers and remove the Compose-managed containers and networks:

```bash
docker compose -f "docker compose.yaml" down
```

Stop the stack and remove persistent volumes:

```bash
docker compose -f "docker compose.yaml" down -v
```

> **Warning:** The `-v` option deletes named volumes, including PostgreSQL, Prometheus, and Grafana data.

---

# 📸 Screenshots

The repository includes screenshots demonstrating the application architecture, deployment, and monitoring environment.

These screenshots provide visual documentation of the implemented DevOps stack.

---

# 🎯 Learning Objectives

This project demonstrates practical experience with:

- Docker containerization.
- Docker Compose orchestration.
- Multi-container application architecture.
- Docker networking.
- Network isolation.
- Reverse proxy configuration.
- Load balancing.
- Backend replication.
- PostgreSQL integration.
- Persistent storage.
- Health checks.
- Restart policies.
- Resource limits and reservations.
- Prometheus metrics collection.
- Grafana dashboards.
- cAdvisor container monitoring.
- PostgreSQL monitoring.
- Linux server administration.
- Container troubleshooting.
- Git and GitHub workflows.

---

# 🔮 Future Improvements

Potential future enhancements:

- CI/CD pipeline using GitHub Actions.
- Automated Docker image build and publishing.
- HTTPS/TLS configuration.
- Centralized logging.
- Alerting and notification integration.
- Secrets management.
- Automated database backups.
- Infrastructure as Code using Terraform.
- Automated deployment pipeline.
- Container image vulnerability scanning.
- Kubernetes deployment.
- High Availability database architecture.

---

# 👨‍💻 Author

**Ahmed Eisa**

Engineering Student | DevOps & Cloud Computing Enthusiast

GitHub: [AEisa5](https://github.com/AEisa5)

---

⭐ If you find this project useful, feel free to star the repository.
