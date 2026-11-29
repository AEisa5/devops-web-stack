<div align="center">

# DevOps Web Stack

**A containerized, highly available task-management application with full-stack monitoring — orchestrated with Docker Compose and deployed on AWS EC2.**

![Docker Compose](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![Nginx](https://img.shields.io/badge/Nginx-Reverse%20Proxy-009639?logo=nginx&logoColor=white)
![Prometheus](https://img.shields.io/badge/Prometheus-2.53-E6522C?logo=prometheus&logoColor=white)
![Grafana](https://img.shields.io/badge/Grafana-11.1-F46800?logo=grafana&logoColor=white)
![AWS](https://img.shields.io/badge/AWS-EC2-FF9900)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [API Reference](#api-reference)
- [Monitoring & Observability](#monitoring--observability)
- [High Availability & Resilience](#high-availability--resilience)
- [Configuration Reference](#configuration-reference)
- [Screenshots](#screenshots)
- [Security Notes](#security-notes)
- [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)
- [Author](#author)

---

## Overview

**DevOps Web Stack** is a hands-on DevOps project built around a simple *DevOps Task Manager* web app. The application itself is intentionally small — the focus is on everything around it:

- a **multi-container architecture** (reverse proxy, static frontend, API, database),
- **network isolation** with three purpose-built Docker networks,
- **high availability** through two load-balanced API replicas with automatic failover,
- **observability** with Prometheus, Grafana, cAdvisor and a PostgreSQL exporter,
- **production-minded defaults**: health checks, restart policies, CPU/memory limits, log rotation and graceful shutdown.

The whole stack comes up with a single command: `docker compose up -d --build`.

## Architecture

The diagram below shows the reference architecture for the AWS deployment.

<p align="center">
  <img src="Architecture_Project/DevOps%20Web%20Stack%20AWS%20Architecture.png" alt="DevOps Web Stack — complete AWS architecture" width="100%">
</p>

### Container topology (what this repository deploys)

```mermaid
flowchart LR
    U(["Browser"]) -->|"HTTP :8080"| P["Nginx<br/>reverse proxy"]
    P -->|"/"| F["Frontend<br/>static Nginx"]
    P -->|"/api/* (round-robin + failover)"| B["Backend API x2<br/>Node.js / Express"]
    B -->|"SQL :5432"| D[("PostgreSQL 17")]

    PR["Prometheus :9090"] -->|"scrape /metrics"| B
    PR -->|"scrape"| C["cAdvisor"]
    PR -->|"scrape"| E["postgres-exporter"]
    E -->|"pg_stat_*"| D
    G["Grafana :3000"] -->|"PromQL"| PR
```

### Network design

| Network | Type | Members | Purpose |
|---|---|---|---|
| `edge-net` | bridge | proxy, frontend, backend | The user-facing request path |
| `db-net` | bridge, **`internal: true`** | backend, db, postgres-exporter | Database isolation — no outbound access, unreachable from the proxy and frontend |
| `monitoring-net` | bridge | backend, postgres-exporter, cadvisor, prometheus, grafana | Metrics scraping and dashboards |

Only three ports are published on the host: **8080** (application), **9090** (Prometheus) and **3000** (Grafana).

## Key Features

- **Task management** — create and list tasks through a clean web UI backed by a REST API.
- **Reverse proxy & load balancer** — Nginx serves the UI on `/` and balances `/api/` across all backend replicas.
- **High availability** — 2 backend replicas, health-checked start order, and automatic retry on `error`, `timeout`, `502`, `503`, `504`.
- **Network segmentation** — the database lives on an `internal` network that nothing outside the stack can reach.
- **Full observability** — custom application metrics (request rate, errors, latency, DB query time) plus container and database metrics.
- **Health & readiness endpoints** — `/health` and `/ready` on every backend instance, used by Docker health checks.
- **Resource governance** — CPU and memory limits/reservations on every container.
- **Operational hygiene** — log rotation, persistent named volumes, restart policies and graceful shutdown (`SIGTERM`/`SIGINT`).
- **Input validation** — titles are trimmed and must be 1–200 characters; request bodies are capped at 10 kB.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML, CSS, vanilla JavaScript served by Nginx (`nginx:alpine`) |
| Backend | Node.js 22, Express 5, `pg`, `prom-client` |
| Database | PostgreSQL 17 (`postgres:17-alpine`) with a persistent volume |
| Reverse proxy / LB | Nginx (`nginx:alpine`) |
| Monitoring | Prometheus 2.53, Grafana 11.1, cAdvisor, postgres-exporter 0.15 |
| Orchestration | Docker Compose |
| Cloud | AWS EC2 (Ubuntu) |

## Project Structure

```text
devops-web-stack/
├── docker-compose.yml            # 8 services, 3 networks, 3 named volumes
├── Back-End/
│   ├── Dockerfile                # node:22-alpine image
│   ├── package.json              # express, pg, prom-client
│   └── server.js                 # REST API, health checks, Prometheus metrics, graceful shutdown
├── Front-End/
│   ├── Dockerfile                # nginx:alpine static site
│   ├── default.conf              # Nginx site config (SPA fallback)
│   ├── index.html
│   ├── app.js                    # talks to /api/tasks
│   └── style.css
├── proxy/
│   └── nginx.conf                # reverse proxy, load balancing, failover, /nginx-health
├── monitoring/
│   └── prometheus/
│       └── prometheus.yml        # scrape jobs
├── Architecture_Project/         # architecture diagrams
├── Screen Shots/                 # deployment & monitoring screenshots
└── .gitignore                    # keeps .env out of version control
```

## Getting Started

### Prerequisites

- [Docker Engine](https://docs.docker.com/engine/install/) with **Docker Compose v2** (`docker compose`)
- Git
- Free host ports **8080**, **3000** and **9090**

### 1. Clone the repository

```bash
git clone https://github.com/AEisa5/devops-web-stack.git
cd devops-web-stack
```

### 2. Create the environment file

The database credentials are read from a `.env` file, which is git-ignored. Create it in the project root:

```bash
cat > .env <<'EOF'
POSTGRES_DB=webstack
POSTGRES_USER=webapp
POSTGRES_PASSWORD=change_me_to_a_strong_password
EOF
```

### 3. Build and start the stack

```bash
docker compose up -d --build
docker compose ps          # wait until every service reports "healthy"
```

### 4. Open the services

| Service | URL | Notes |
|---|---|---|
| Task Manager app | http://localhost:8080 | Through the Nginx reverse proxy |
| Grafana | http://localhost:3000 | Default login `admin` / `admin` — **change it** |
| Prometheus | http://localhost:9090 | Check **Status → Targets** |

> On an AWS EC2 instance, replace `localhost` with the instance's public IP and allow the ports above in the instance's security group (restrict `3000` and `9090` to your own IP).

### 5. Quick verification

```bash
curl -s http://localhost:8080/nginx-health     # -> healthy
curl -s http://localhost:8080/api/tasks        # -> [] on a fresh database

curl -s -X POST http://localhost:8080/api/tasks \
  -H 'Content-Type: application/json' \
  -d '{"title":"My first task"}'
```

Check the data directly in PostgreSQL:

```bash
docker compose exec db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT * FROM tasks;"'
```

### Useful commands

```bash
docker compose logs -f backend      # follow API logs (both replicas)
docker compose restart proxy        # restart a single service
docker compose down                 # stop and remove containers (volumes are kept)
docker compose down -v              # also delete volumes -> wipes ALL data
```

## API Reference

All public endpoints are served through the proxy at `http://localhost:8080`.

| Method | Endpoint | Description | Success | Errors |
|---|---|---|---|---|
| `GET` | `/api/tasks` | List all tasks, newest first | `200` — JSON array | `500` |
| `POST` | `/api/tasks` | Create a task. Body: `{ "title": "..." }` (1–200 characters) | `201` — the created task | `400` invalid title, `500` |

**Example response**

```json
{
  "id": 1,
  "title": "My first task",
  "completed": false,
  "created_at": "2026-11-26T12:00:00.000Z"
}
```

**Internal endpoints** — exposed by every backend instance on port `3000`. They are not routed through Nginx and are reachable only from inside the Docker networks.

| Endpoint | Purpose |
|---|---|
| `GET /health` | Liveness — returns `200` and the serving instance's hostname |
| `GET /ready` | Readiness — runs `SELECT 1`; returns `200` or `503` |
| `GET /metrics` | Prometheus metrics |

```bash
docker compose exec backend wget -qO- http://127.0.0.1:3000/health
```

The `tasks` table is created automatically when the API starts.

## Monitoring & Observability

Prometheus scrapes every **10 seconds** using four jobs:

| Job | Target | What it provides |
|---|---|---|
| `prometheus` | `localhost:9090` | Prometheus self-monitoring |
| `cadvisor` | `cadvisor:8080` | Per-container CPU, memory, network and disk |
| `backend-api` | DNS service discovery on `backend:3000` | Application metrics — **automatically discovers every replica** |
| `postgres-db` | `postgres-exporter:9187` | Connections, transactions, cache hit ratio |

### Custom application metrics

Exposed by `Back-End/server.js` (in addition to the default Node.js process metrics):

| Metric | Type | Labels | Description |
|---|---|---|---|
| `http_requests_total` | Counter | `method`, `route`, `status_code` | Request count and error rate |
| `http_request_duration_seconds` | Histogram | `method`, `route`, `status_code` | API latency |
| `db_query_duration_seconds` | Histogram | `operation` | PostgreSQL query latency as seen by the app |

### Setting up Grafana

1. Sign in at http://localhost:3000.
2. Go to **Connections → Data sources → Add data source → Prometheus**.
3. Set the URL to `http://prometheus:9090` (the service name — **not** `localhost`) and click **Save & test**.
4. Create dashboards, or import a community PostgreSQL-exporter dashboard.

### Example PromQL queries

```promql
# Requests per second, by route
sum by (route) (rate(http_requests_total[1m]))

# 5xx error ratio
sum(rate(http_requests_total{status_code=~"5.."}[1m])) / sum(rate(http_requests_total[1m]))

# p95 API latency
histogram_quantile(0.95, sum by (le, route) (rate(http_request_duration_seconds_bucket[5m])))

# p95 database query latency
histogram_quantile(0.95, sum by (le, operation) (rate(db_query_duration_seconds_bucket[5m])))

# Backend replicas currently being scraped successfully
count(up{job="backend-api"} == 1)
```

## High Availability & Resilience

| Mechanism | How it is implemented |
|---|---|
| **Replicated API** | `deploy.replicas: 2` for the `backend` service |
| **Load balancing** | Nginx upstream resolves the `backend` service name to all replica IPs and balances round-robin |
| **Automatic failover** | `proxy_next_upstream error timeout http_502 http_503 http_504` and `max_fails=3 fail_timeout=10s` |
| **Health checks** | Defined on every service; start order uses `depends_on: condition: service_healthy` (db → backend → proxy) |
| **Restart policies** | `always` (proxy, db), `unless-stopped` (frontend, monitoring), `on-failure:5` (backend) |
| **Graceful shutdown** | The API stops accepting connections, drains the PostgreSQL pool, and force-exits after 10 s |
| **Data persistence** | Named volumes: `postgres_data`, `prometheus_data`, `grafana_data` |
| **Log rotation** | `json-file` driver with `max-size` / `max-file` limits (logging is disabled for `postgres-exporter`) |

### Try the failover yourself

Kill one backend replica and keep sending requests — every call should still return `200`:

```bash
docker compose ps backend                       # find the replica container names
docker kill --signal=SIGKILL <backend-container-name>

for i in {1..20}; do
  curl -s -o /dev/null -w "%{http_code} " http://localhost:8080/api/tasks
done; echo
# 200 200 200 200 200 200 200 200 200 200 200 200 200 200 200 200 200 200 200 200
```

### Resource limits

| Service | CPU limit | Memory limit |
|---|---|---|
| proxy | 0.15 | 128 MiB |
| frontend | 0.10 | 128 MiB |
| backend (per replica) | 0.25 | 512 MiB |
| db | 0.50 | 1024 MiB |
| postgres-exporter | 0.05 | 128 MiB |
| cadvisor | 0.10 | 256 MiB |
| prometheus | 0.20 | 1024 MiB |
| grafana | 0.15 | 512 MiB |
| **Total** | **1.75 vCPU** | **≈ 4.1 GiB** |

The stack is sized to fit comfortably on a 2 vCPU / 8 GiB EC2 instance.

## Configuration Reference

**`.env` (project root, required)**

| Variable | Used by | Description |
|---|---|---|
| `POSTGRES_DB` | db, backend, postgres-exporter | Database name |
| `POSTGRES_USER` | db, backend, postgres-exporter | Database user |
| `POSTGRES_PASSWORD` | db, backend, postgres-exporter | Database password |

**Backend container environment** (set in `docker-compose.yml`)

| Variable | Value | Description |
|---|---|---|
| `PORT` | `3000` | API listening port |
| `DB_HOST` | `db` | PostgreSQL host (Docker service name) |
| `DB_PORT` | `5432` | PostgreSQL port |
| `DB_NAME` / `DB_USER` / `DB_PASSWORD` | from `.env` | Database credentials |

## Screenshots

<table>
  <tr>
    <td align="center" width="50%">
      <img src="Screen%20Shots/Screenshot%202026-11-24%20142304.png" alt="Task Manager UI"><br>
      <sub><b>Task Manager UI</b> — served through the Nginx proxy</sub>
    </td>
    <td align="center" width="50%">
      <img src="Screen%20Shots/Screenshot%202026-11-24%20140308.png" alt="All services healthy"><br>
      <sub><b>Full stack running</b> — every container reports healthy</sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="Screen%20Shots/Screenshot%202026-11-24%20140444.png" alt="Docker networks and volumes"><br>
      <sub><b>Network isolation</b> — three networks and three persistent volumes</sub>
    </td>
    <td align="center">
      <img src="Screen%20Shots/Screenshot%202026-11-24%20142359.png" alt="Tasks stored in PostgreSQL"><br>
      <sub><b>Data persistence</b> — tasks stored in PostgreSQL</sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="Screen%20Shots/Screenshot%202026-11-24%20144131.png" alt="Prometheus targets"><br>
      <sub><b>Prometheus targets</b> — both backend replicas discovered and UP</sub>
    </td>
    <td align="center">
      <img src="Screen%20Shots/Screenshot%202026-11-26%20121907.png" alt="Grafana PostgreSQL dashboard"><br>
      <sub><b>Grafana</b> — PostgreSQL database dashboard</sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="Screen%20Shots/Screenshot%202026-11-26%20212724.png" alt="Grafana full monitoring dashboard"><br>
      <sub><b>Grafana</b> — container resources, API latency, request rate and error rate</sub>
    </td>
    <td align="center">
      <img src="Screen%20Shots/Screenshot%202026-11-26%20212620.png" alt="High availability failover test"><br>
      <sub><b>Failover test</b> — one replica killed, all 20 requests still returned 200</sub>
    </td>
  </tr>
</table>

## Security Notes

This project is a learning/portfolio stack. Before exposing it to real traffic, harden the following:

- **Change Grafana's default credentials.** `docker-compose.yml` currently sets `admin` / `admin`; move the password to `.env`.
- **Restrict ports `9090` and `3000`** with a security group or firewall (or stop publishing them and reach them through the proxy / a VPN).
- **Use strong database credentials** and never commit `.env` (it is already in `.gitignore`).
- **Add TLS.** The proxy listens on HTTP only; terminate HTTPS at an Application Load Balancer or in Nginx.
- **cAdvisor runs `privileged`** with read-only host mounts to read container metrics. It is attached to `monitoring-net` only and publishes no host port.
- The database is on an `internal` network and is never published to the host.

## Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| `variable is not set` warnings, or `db` exits on start | `.env` is missing or incomplete — create it as shown in [Getting Started](#2-create-the-environment-file). |
| `bind: address already in use` | Another process uses `8080`, `3000` or `9090`. Change the left side of the `ports:` mapping. |
| A backend replica is `unhealthy` | Run `docker compose logs backend` and check the database credentials and that `db` is healthy. |
| Changed `POSTGRES_PASSWORD` but the old one still applies | PostgreSQL only reads these variables on first initialization. Run `docker compose down -v` (**deletes data**) and start again. |
| Grafana shows **No data** | Make sure the data source URL is `http://prometheus:9090`, then confirm targets are **UP** at http://localhost:9090/targets. |
| Scaled the backend but the new replica gets no traffic | Nginx resolves `backend` when it loads its config. Run `docker compose exec proxy nginx -s reload`. |

## Roadmap

- [ ] CI/CD pipeline (Jenkins + GitHub webhook) — shown in the architecture diagram, pipeline definition not yet in this repo
- [ ] HTTPS / TLS termination
- [ ] Alerting with Alertmanager (email / Slack)
- [ ] Task update and delete endpoints (the API currently supports create and list)
- [ ] Provision the Grafana data source and dashboards as code (`monitoring/grafana/`)
- [ ] Infrastructure as Code for the AWS layer (VPC, security groups, EC2, Route 53, ALB)

## Author

**AEisa5** — [github.com/AEisa5](https://github.com/AEisa5)

If you find this project useful, consider giving it a ⭐.
