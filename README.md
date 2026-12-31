# UCN — University Community Network

> **One campus. Eight divisions. One unified community platform.**  
> A full-stack, security-first community platform built for **Southeast University (SEU)** connecting students, executive committees, division associations, alumni, and administrators across all eight divisions of Bangladesh.

- **Live Frontend (Vercel):** https://ucn-seu.vercel.app
- **Live Backend API (Render):** https://university-community-network-backend.onrender.com
- **Repository:** https://github.com/rabbi1067/University-_Community-_Network_Project

---

## Table of Contents

1. [Overview & Goals](#overview--goals)
2. [Tech Stack](#tech-stack)
3. [System Architecture](#system-architecture)
4. [Complete Feature Matrix](#complete-feature-matrix)
5. [Roles & Access Control (RBAC)](#roles--access-control-rbac)
6. [Database Design (Flyway V001–V024)](#database-design-flyway-v001v024)
7. [Security Architecture](#security-architecture)
8. [Project Structure](#project-structure)
9. [Environment Variables](#environment-variables)
10. [Deployment Guide (Vercel + Render + Supabase)](#deployment-guide-vercel--render--supabase)
11. [Local Development](#local-development)
12. [API Surface Overview](#api-surface-overview)

---

## Overview & Goals

University student associations typically operate across scattered social media groups, spreadsheets, and chat threads—making blood coordination, welfare campaigns, event registration, committee verification, and alumni mentorship hard to track and audit.

**UCN (University Community Network)** solves this in one fast, responsive platform:
- Unites all **8 official Bangladesh divisions** (**Dhaka, Rajshahi, Chattogram, Khulna, Rangpur, Barishal, Sylhet, Mymensingh**) under one university charter.
- Enforces **One-Division Policy** per student with verified admin approval workflows.
- Separates **public discovery** from **authenticated, association-scoped workspaces**.
- Includes an **Interactive Demo Sandbox** on the login page so reviewers can explore every role safely without ever polluting the real production database (resets cleanly on refresh or logout).

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Backend Runtime** | Java **25 LTS** (`eclipse-temurin:25-jre-alpine` non-root container) |
| **Backend Framework** | **Spring Boot `4.0.10`** (Modular Monolith, Virtual Threads enabled) |
| **Security & Auth** | Spring Security, **BCrypt (cost 12)**, **Spring Session JDBC**, CSRF (`X-XSRF-TOKEN`) |
| **Database & Migrations** | **PostgreSQL (Supabase)**, HikariCP, **Flyway (`V001–V024`)**, Spring Data JPA + `JdbcClient` |
| **Frontend** | Pure **HTML5 + CSS3 + Vanilla JS ES Modules** (zero framework overhead, zero `.innerHTML`) |
| **Hosting & Proxy** | **Vercel** CDN + `/api/*` rewrite proxy → **Render** Docker Web Service |
| **Media Strategy** | Static brand/division landmark assets on CDN + DB-overridable URLs (`cover_image_url`, `site_settings`, Cloudinary-ready) |
| **Observability** | Spring Boot Actuator (`/actuator/health/readiness`, `/actuator/info`) |

---

## System Architecture

```mermaid
flowchart LR
    U["Browser / Mobile Web"] --> V["Vercel CDN + Edge"]
    V -->|"Static HTML/CSS/JS/SVG"| U
    V -->|"/api/* Reverse Proxy (vercel.json)"| R["Render Docker Web Service"]
    R --> S["Spring Boot 4.0.10 API (Java 25)"]
    S -->|"Session + Auth + RBAC"| DB[("Supabase PostgreSQL\nFlyway V001–V024\nSPRING_SESSION JDBC")]
    S -->|"Optional Media URLs"| C["Cloudinary / DB site_settings"]
```

### Performance Highlights
- **Parallel Public Hydration:** `public.js` fetches all 7 public feeds concurrently via `Promise.allSettled` (instead of sequential blocking calls).
- **Instant Stale-While-Revalidate Cache:** `sessionStorage` caches live public API responses for 60s for sub-5ms repeat renders while refreshing silently in the background.
- **Persistent Multi-Replica Sessions:** Sessions live in PostgreSQL (`SPRING_SESSION` / `SPRING_SESSION_ATTRIBUTES`), surviving server restarts and scaling horizontally without requiring an external Redis server.
- **Graceful Media Fallbacks:** Every card uses `coverMedia(url, fallbackSvg)`—if a DB URL is missing or fails to load, crisp built-in SVG artwork renders automatically.

---

## Complete Feature Matrix

### 1. Public Portal (`index.html`, `explore.html`)
- **Brand Identity:** Custom geometric SVG emblem (`assets/ucn-logo.svg`) and favicon across all pages.
- **Live Global Search:** Instant debounced search across associations, events, notices, blood calls, and careers.
- **All 8 Division Associations:** Filterable (`All` / `Active`) cards displaying official division landmark covers (DB-overridable), status (`ACTIVE` / `ONBOARDING`), and membership intake state (`OPEN` / `CLOSED`).
- **Association Detail Hub (`explore.html#<slug>`):** Mission, Vision, Goals, Responsibilities, Upcoming Events, and Active Campaigns (*Notices remain login-gated for security*).
- **Latest-First Sections with `See more / Show less`:**
  - Upcoming Activities (live countdown timers + seat progress bar)
  - Active Campaigns (target progress + service area)
  - Urgent Blood Calls (blood group filter chips + instant search)
  - Official Notices (urgent badge + formatted publish date & time)
  - Featured Careers & Internships (public summaries; applying requires sign-in)
  - Campus Memories & Blog (auto-sliding multi-image carousel up to 15 photos + lightbox modal)
- **Professional Empty States:** When any database section is empty, a centered status card displays cleanly with zero broken layouts or fake demo records.

### 2. Authentication & Onboarding (`login.html`)
- **Student-Only Public Registration:** Hardcodes `STUDENT_ROLE_ID` server-side; routes join request to the selected home **Division / District / Upazila**.
- **Duplicate Prevention (App + DB Double Lock):** Normalizes Bangladesh phone numbers (`+880`/`01...`) and rejects duplicate email or phone with `409 Conflict`.
- **Continue with Google:** Backend endpoint (`POST /api/v1/auth/google`) verifies Google ID tokens server-side (fails closed when `GOOGLE_CLIENT_ID` is unset).
- **Mandatory 7-Day Onboarding Gate:** Newly registered / Google users without **Phone + Division + Blood Group + Present Address** receive a daily reminder banner and have workspace navigation locked after 7 days until completed.
- **Forgot / Reset Password:** Single-use SHA-256 hashed tokens (`30 min` TTL) with generic `202 Accepted` responses (zero account enumeration). *(Local fallback logs mail queue; plug in SMTP/Resend `MailSender` for live inbox delivery.)*
- **Interactive Demo Sandbox:** All roles available on `login.html` for full interactive preview (**add, edit, delete**); purely **in-memory** so refreshing (`F5`) or logging out resets cleanly without touching Supabase.

### 3. Role-Based Workspace (`dashboard.html`)
- **Topbar Profile Dropdown:** Avatar, name, email, role pill, association badge, My Profile, Notices, and Logout.
- **My Association:** Overview, Mission/Vision/Goals, Districts, Executive Committee hierarchy (President, VP, GS, Treasurer, Secretaries), Official Groups, and Association Blog.
- **Activities Hub:** Events CRUD, guest/highlight details, registrations, and Welfare Campaigns with fundraising targets.
- **Campus Memories & Blog:** Multi-image gallery posts (up to 15 photos), search, category tags, likes, and comment like/dislike reactions.
- **Welfare & Blood:** Cross-division urgent blood calls, donor responses, confidential private help requests, and volunteer drives.
- **Student Services (F31–F36):** Career & Internships, Mentorship bootcamps (request-to-unlock playlists), Research collaboration, Lost & Found (with contact & claim resolution), Housing (mess/hostel/sublet with amenity filters), and Alumni Directory (promotion approval workflow).
- **Finance (Maker-Checker):** Donations, sponsorships, expenses, receipts, approval/rejection workflow, and audit linkage.
- **User & Role Management:** KPI summary, role filter tags, search, Edit (email editable by `SUPER_ADMIN` & `CENTRAL_ADMIN` only), Role assignment, Suspend, Block, and soft-Delete with required audit reason.
- **Governance & Audit Logs:** Append-only audit trail recording every sensitive state change, actor, target, timestamp, and reason.

---

## Roles & Access Control (RBAC)

| Role | Scope | Key Permissions |
|---|---|---|
| `STUDENT` | Self + Own Association | Apply/join one division, edit own profile (**email immutable**), register events, blood/help/housing/lost-found/alumni requests |
| `COMMITTEE_MEMBER` | Assigned Association | Assist events, tasks, community moderation, view association members |
| `ASSOCIATION_ADMIN` | Assigned Association | Approve/reject members, manage own association committee/events/campaigns/cover (**strictly scoped — cannot edit other divisions**) |
| `CENTRAL_ADMIN` | University-wide | Moderate platform-wide, manage users & emails, appoint association/committee/alumni/student roles (**cannot touch `SUPER_ADMIN` / `CENTRAL_ADMIN`**) |
| `SUPER_ADMIN` | Global | Full governance, appoint `CENTRAL_ADMIN`, manage all 8 divisions, global `site_settings`, audit logs |
| `ALUMNI` | Verified Alumni | Verified directory card, mentorship & networking, view-only access to student events |

---

## Database Design (Flyway V001–V024)

PostgreSQL schema is strictly version-controlled via **24 sequential Flyway migrations** (`backend/src/main/resources/db/migration/`):

| Migrations | Domain / Purpose |
|---|---|
| `V001–V003` | Core university (`universities`), Bangladesh geography (`geo_areas`), identity & RBAC (`users`, `roles`, `permissions`, `role_assignments`), associations & memberships |
| `V004` | Official baseline seed: **Southeast University**, **8 divisions**, **8 associations** (`dhaka` & `rajshahi` `ACTIVE`, 6 `ONBOARDING`), core roles & permissions (**zero demo users**) |
| `V005–V007` | Verification permissions, committee, notices, community feed, helpdesk, events, campaigns, volunteers, welfare & blood calls |
| `V008–V010` | Student services (`F31–F36`: career, mentorship, research, lost & found, housing, alumni), auth tokens (SHA-256 hashed), search indexes |
| `V011` | **Unique normalized phone index (`uq_student_profiles_phone`)** & optional student ID |
| `V012–V015` | Membership open/close toggle, media cover columns, blog stories & gallery, district/upazila routing, `site_settings` table |
| `V016–V019` | Event guests/highlights, campaign details, committee hierarchy, finance targets/sponsorships/audit routes |
| `V020–V022` | Association-scoped roles, blog comment reactions, mandatory profile **blood group & present address** columns |
| `V023` | **`SPRING_SESSION` & `SPRING_SESSION_ATTRIBUTES`** tables for persistent JDBC HTTP sessions |
| `V024` | `login_hero_image_url` setting in `site_settings` for DB-driven login hero override |

### Critical Data Integrity Constraints
- `users.normalized_email` → `UNIQUE`
- `student_profiles.phone` → partial `UNIQUE` index (`uq_student_profiles_phone`)
- Soft-delete on users (`status = 'DEACTIVATED'` + active `role_assignments` revoked) to preserve historical audit, event, and finance foreign keys.
- All Flyway scripts are strictly idempotent and contain **zero fake user accounts, passwords, or dummy transactions**.

---

## Security Architecture

- **Opaque Server-Side Sessions:** `UCN_SESSION` cookie with `HttpOnly`, `Secure` (prod), `SameSite=Lax`. **Zero access/refresh tokens stored in `localStorage`.**
- **Session Fixation Protection:** `sessionFixation().changeSessionId()` rotates session ID on login.
- **CSRF Protection:** `CookieCsrfTokenRepository` + `X-XSRF-TOKEN` header validated on state-changing authenticated requests.
- **Strict CORS Allowlist:** Exact origins from `APP_ALLOWED_ORIGINS` (never wildcard with credentials).
- **Authorization & BOLA/IDOR Prevention:** Deny-by-default Spring Security chain + `ScopeAuthorization` permission checks scoped by `association_id` on every admin/mutation route.
- **Safe URL & XSS Defense:** Pure DOM API (`el()` / `textContent`) across the entire frontend (**zero `.innerHTML`**); backend `SafeUrl.requireHttps()` rejects `javascript:` and non-HTTPS URLs.
- **Security Headers:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`.
- **Secrets Hygiene:** `.gitignore` and `.dockerignore` strictly exclude `.env*`, `application-local.yml`, keys, keystores, and unused demo media. First `SUPER_ADMIN` is created idempotently at startup via `BOOTSTRAP_ADMIN_*` env vars.

---

## Project Structure

```text
UCN/
├── Dockerfile                    # Root multi-stage Java 25 build for Render
├── .dockerignore                 # Excludes secrets, frontend, infra from image
├── .gitignore                    # Blocks secrets, local configs & demo assets
├── backend/
│   ├── pom.xml                   # Spring Boot 4.0.10, Java 25, JPA, Flyway, Session JDBC
│   ├── Dockerfile                # Standalone backend Dockerfile
│   └── src/
│       ├── main/java/edu/ucn/
│       │   ├── alumni/           # Alumni directory & promotion approval
│       │   ├── association/      # Division associations & cover management
│       │   ├── blog/             # Campus memories, multi-photo gallery & reactions
│       │   ├── blood/            # Urgent cross-division blood coordination
│       │   ├── campaign/         # Welfare campaigns & progress
│       │   ├── career/           # Career & internship listings
│       │   ├── committee/        # Executive committee hierarchy
│       │   ├── community/        # Community feed & moderation reports
│       │   ├── event/            # Events, countdowns & registrations
│       │   ├── finance/          # Maker-checker ledger, donations & sponsorships
│       │   ├── geography/        # Divisions & districts API
│       │   ├── governance/       # Governance, audit logs & site_settings
│       │   ├── helpdesk/         # Private help & official groups
│       │   ├── housing/          # Mess, hostel & sublet listings
│       │   ├── identity/         # Auth, Google OAuth, Me, Profile Gate, Admin Users, Bootstrap
│       │   ├── lostfound/        # Lost & found items + claims
│       │   ├── membership/       # One-division membership workflow
│       │   ├── mentorship/       # Bootcamps & request-to-unlock playlists
│       │   ├── notice/           # Official & association-scoped notices
│       │   ├── notification/     # In-app notifications
│       │   ├── platform/         # Security, CORS, CSRF, Audit, Mail, RateLimit, SafeUrl, Errors
│       │   ├── research/         # Research collaboration posts
│       │   ├── search/           # Global search endpoint
│       │   ├── volunteer/        # Volunteer drives
│       │   └── welfare/          # Student welfare services
│       ├── main/resources/
│       │   ├── application.yml
│       │   ├── application-prod.yml
│       │   └── db/migration/     # Flyway V001–V024 SQL migrations
│       └── test/java/edu/ucn/    # JUnit 5 unit & security tests
├── frontend/
│   ├── index.html                # Public portal homepage
│   ├── explore.html              # All 8 division associations hub
│   ├── login.html                # Auth portal + Interactive Demo Sandbox
│   ├── dashboard.html            # Shared role-adaptive workspace shell
│   ├── vercel.json               # /api/* reverse proxy rewrite to Render
│   ├── assets/
│   │   ├── ucn-logo.svg          # Custom geometric brand logo & favicon
│   │   ├── ucn-campus-login.jpg  # Login hero artwork (DB-overridable)
│   │   └── ucn-assoc-*.jpg       # 8 official division landmark covers (DB-overridable)
│   ├── css/                      # tokens, base, layout, components, dashboard
│   └── js/
│       ├── api.js, auth.js, config.js, dashboard.js, demo-data.js, dom.js
│       ├── explore.js, icons.js, media.js, public.js, store.js, theme.js
│       └── modules/              # 25+ modular workspace views
├── infra/
│   ├── render.yaml               # Render blueprint
│   ├── docker-compose.yml        # Local PostgreSQL & stack
│   ├── docker-compose.lb.yml     # Nginx load-balancer topology
│   ├── nginx.conf
│   └── .env.example              # Safe env template (no real secrets)
└── docs/
    └── ARCHITECTURE_MAP.md
```

---

## Environment Variables

Configure these strictly in **Render → Environment** (never commit real values):

| Variable | Required | Example / Notes |
|---|---|---|
| `SPRING_PROFILES_ACTIVE` | Yes | `prod` |
| `PORT` | Yes | `8080` |
| `DB_POOL_MAX` | No | `8` (default) |
| `DATABASE_URL` | Yes | `jdbc:postgresql://<HOST>:5432/postgres?sslmode=require` *(use Supabase **Session Pooler** port `5432` for Flyway)* |
| `DATABASE_USERNAME` | Yes | `postgres.<project-ref>` |
| `DATABASE_PASSWORD` | Yes | Your Supabase DB password |
| `APP_PUBLIC_URL` | Yes | `https://ucn-seu.vercel.app` *(no trailing slash)* |
| `APP_ALLOWED_ORIGINS` | Yes | `https://ucn-seu.vercel.app` |
| `BOOTSTRAP_ADMIN_EMAIL` | Recommended | Initial Super Admin email |
| `BOOTSTRAP_ADMIN_PASSWORD` | Recommended | Strong initial Super Admin password |
| `BOOTSTRAP_ADMIN_NAME` | No | `UCN Super Admin` |
| `GOOGLE_CLIENT_ID` | Optional | Enables server-verified Google Sign-In |
| `CLOUDINARY_CLOUD_NAME` / `API_KEY` / `API_SECRET` | Optional | For managed media uploads |

> **No `REDIS_URL` needed:** Production sessions run cleanly on Supabase PostgreSQL via `spring-boot-starter-session-jdbc`.

---

## Deployment Guide (Vercel + Render + Supabase)

1. **Database (Supabase):**
   - Create a PostgreSQL project → copy **Session Pooler (port `5432`)** host and username.
2. **Backend (Render):**
   - Connect this GitHub repo as a **Docker** Web Service (root `Dockerfile` builds `backend/` automatically with Java 25 + Maven).
   - Set the environment variables above and deploy. Flyway automatically runs `V001–V024`, seeds Southeast University + all 8 divisions + roles/permissions, and bootstraps the first `SUPER_ADMIN`.
3. **Frontend (Vercel):**
   - Import the **same** GitHub repo.
   - Set **Root Directory** to `frontend`, **Framework Preset** to `Other`, leave Build & Output commands empty.
   - `frontend/vercel.json` automatically proxies `/api/*` to the Render backend.

---

## Local Development

```bash
# Frontend static preview (Node.js)
npx serve frontend -l 5500

# Backend (requires JDK 25 LTS, Maven, and PostgreSQL)
cd backend
mvn spring-boot:run
```

> Use `infra/.env.example` as a reference for local environment variables, and keep any local override inside `backend/src/main/resources/application-local.yml` (gitignored).

---

## API Surface Overview

All routes are versioned under `/api/v1`:

| Group | Example Endpoints | Access |
|---|---|---|
| **Public** | `GET /public/associations`, `/public/events`, `/public/campaigns`, `/public/notices`, `/public/urgent-blood-calls`, `/public/careers`, `/public/blog`, `/public/site-settings`, `/public/search?q=` | Public |
| **Auth** | `POST /auth/register` (`STUDENT` only), `/auth/login`, `/auth/logout`, `/auth/google`, `/auth/password/forgot`, `/auth/password/reset`, `GET /auth/csrf` | Public / Session |
| **Self (`/me`)** | `GET /me`, `PATCH /me/profile` (email immutable), `GET /me/blood-stats`, `PUT /me/alumni-profile` | Authenticated |
| **Core Modules** | `/events`, `/campaigns`, `/notices`, `/blog`, `/blood-calls`, `/volunteer-calls`, `/careers`, `/mentors`, `/research`, `/housing`, `/lost-found`, `/alumni`, `/committee`, `/finance` | RBAC + Scope |
| **Admin** | `GET/PATCH/DELETE /admin/users/{id}`, `POST /admin/users/{id}/role`, `POST /admin/users/{id}/{activate\|suspend\|block}`, `/admin/verifications`, `/admin/site-settings`, `/audit-logs` | `ADMIN` / `SUPER_ADMIN` |

---

*Built for **Southeast University** — University Community Network (UCN).*
