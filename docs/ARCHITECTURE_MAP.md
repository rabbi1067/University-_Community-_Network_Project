# UCN — Complete Backend Architecture Map & Viva Guide

Coding style matches your reference repository (`Noor-sir`): flat package per feature (`edu.ucn.<feature>`), simple constructor injection (DIP), small focused interfaces (ISP), Java `record` DTOs, and zero unnecessary boilerplate.

## 1. Complete 1-to-1 Feature Map (All Phases)

| Sidebar / Feature | Backend Package (`edu.ucn.*`) | Main Files | Key Endpoints | DB Tables | Future Frontend Module |
|---|---|---|---|---|---|
| **Platform (Shared)** | `edu.ucn.platform` | `SecurityConfig`, `GlobalExceptionHandler`, `ApiException`, `ProblemResponse`, `PageResponse`, `RequestIdFilter`, `HttpCachingConfig`, `RateLimitFilter`, `InMemoryRateLimiter`, `RateLimiter`, `AuditLogger`, `JpaAuditLogger`, `SafeUrl`, `MailSender`, `LoggingMailSender` | All `/api/v1/**` | `audit_logs` | `js/api.js`, `js/dom.js`, `css/*.css` |
| **Auth, Profile & Verification** | `edu.ucn.identity` | `AuthController`, `PasswordAndVerificationController`, `AuthTokenService`, `MeController`, `UserAdminController`, `UserManagementService`, `ScopeAuthorization`, `JdbcScopeAuthorization`, `User`, `StudentProfile` | `/auth/csrf\|register\|login\|logout`, `/me`, `PATCH /me/profile` (email FIXED), `/admin/verifications/**`, `/admin/users/**` (Admin/Super Admin edit all) | `users`, `student_profiles`, `roles`, `permissions`, `role_permissions`, `role_assignments` | `dashboard.html`, `js/dashboard.js`, `js/modules/profile.js`, `js/modules/users.js`, `js/modules/verifications.js` |
| **Live Public Search** | `edu.ucn.search` | `SearchController`, `SearchService`, `SearchProvider` (OCP/DIP), `PublicSearchProviders`, `SearchResultDto`, `SearchResponseDto` | `GET /public/search?q=...&limit=10` | public tables only | header live search |
| **Geography** | `edu.ucn.geography` | `GeographyController` | `GET /public/geography/areas` | `universities`, `geo_areas` | shared dropdowns |
| **Associations** | `edu.ucn.association` | `AssociationController`, `AssociationAdminController`, `AssociationService`, `Association`, `AssociationDto` | `GET /public/associations/**`, `PATCH/POST /admin/associations/**`, `POST /admin/associations/{id}/membership-intake` (admin open/close toggle) | `associations` | `js/modules/associations.js` |
| **Members** | `edu.ucn.membership` | `MemberController`, `MemberReader`, `MembershipWriter`, `MemberService`, `Membership`, `MembershipHistory` | `GET /associations/{id}/members`, `GET /me/memberships`, `POST /associations/{id}/memberships`, `POST /memberships/{id}/approve\|reject` (one-division lock + auto-withdraw competing `PENDING` requests) | `memberships`, `membership_history` | `js/modules/members.js` |
| **Committee** | `edu.ucn.committee` | `CommitteeController`, `CommitteeService` | `/associations/{id}/committee/terms/**`, `/appointments/*/end` | `committee_terms`, `committee_appointments` | `js/modules/committee.js` |
| **Notices** | `edu.ucn.notice` | `NoticeController`, `NoticeService` | `GET /public/notices`, `POST /notices/**`, `/read` | `notices`, `notice_reads` | `js/modules/notices.js` |
| **Events** | `edu.ucn.event` | `EventController`, `EventAdminController`, `EventService` | `GET /public/events`, `GET /me/event-registrations`, `POST/PATCH/DELETE /events/**`, `GET /events/{id}/registrations`, `POST/DELETE /events/{id}/registrations` | `events`, `event_registrations` | `js/modules/events.js` |
| **Campaigns** | `edu.ucn.campaign` | `CampaignController` | `GET /public/campaigns`, `POST/PATCH/DELETE /campaigns/**`, `GET /campaign-participants`, `POST /campaign-participants/{id}/approve\|reject`, `PATCH /campaign-participants/{id}` | `campaigns`, `campaign_participants` | `js/modules/campaigns.js` |
| **Volunteers** | `edu.ucn.volunteer` | `VolunteerController` | `PUT /me/volunteer-profile`, `GET/POST /volunteer-calls` (`ALL_ASSOCIATIONS` / `DIVISION_ONLY`), `POST /volunteer-calls/{id}/apply`, `GET /volunteer-applications`, `POST /volunteer-applications/{id}/approve\|reject`, `/volunteer-tasks/**` | `volunteer_profiles`, `volunteer_calls`, `volunteer_applications`, `volunteer_tasks` | `js/modules/volunteers.js` |
| **Welfare / Help** | `edu.ucn.welfare` | `WelfareController` | `POST /help-requests`, `GET /me/help-requests`, `GET /help-requests`, `POST /help-requests/{id}/resolve` | `help_requests` | `js/modules/help.js` |
| **Blood** | `edu.ucn.blood` | `BloodController` | `PUT/DELETE /me/blood-donor-profile`, `GET /public/urgent-blood-calls`, `GET /blood-requests/active` (cross-association university-wide feed), `POST /blood-requests/**`, `GET /blood-requests/{id}/responses` (owner/coordinator-only donor contact sharing) | `blood_donor_profiles`, `blood_requests`, `blood_request_responses` | `js/modules/blood.js` |
| **Community** | `edu.ucn.community` | `CommunityController` | `/posts/**`, `GET /posts/{id}/comments`, `DELETE /posts/{id}/reaction`, `/content-reports`, `GET /moderation/reports`, `/moderation/reports/*/resolve` | `posts`, `comments`, `reactions`, `content_reports` | `js/modules/community.js` |
| **Helpdesk & Groups** | `edu.ucn.helpdesk` | `HelpdeskController` | `/conversations/**`, `/group-links` | `conversations`, `messages`, `external_group_links` | `js/modules/helpdesk.js` |
| **Notifications** | `edu.ucn.notification` | `NotificationController` | `/notifications/**` | `notifications`, `outbox_events` | `js/modules/notifications.js` |
| **Finance (P1)** | `edu.ucn.finance` | `FinanceController`, `FinanceService` | `/finance/donations/**`, `/finance/expenses/**`, `/finance/reversals` | `donations`, `expenses`, `financial_reversals` | `js/modules/finance.js` |
| **Governance & Audit** | `edu.ucn.governance` | `GovernanceController`, `SiteSettingController` | `GET /admin/audit-logs` (with `actorName` & `associationName`), `POST /admin/role-assignments/**`, `GET /public/site-settings`, `PATCH /admin/site-settings` | `audit_logs`, `role_assignments`, `site_settings` | `js/modules/audit.js`, `js/modules/roles.js` |
| **Career (F31)** | `edu.ucn.career` | `CareerController` | `GET /public/careers`, `GET /me/saved-careers`, `POST/PATCH/DELETE /careers/**` (HTTPS-only URL, `is_public`, `skills`, `stipend`, cover) | `career_listings`, `career_saves` | `js/modules/career.js` |
| **Mentorship (F32)** | `edu.ucn.mentorship` | `MentorshipController` | `/mentors`, `/me/mentor-profile`, `/mentorship/requests/**` | `mentor_profiles`, `mentorship_requests` | `js/modules/mentorship.js` |
| **Research (F33)** | `edu.ucn.research` | `ResearchController` | `GET /public/research`, `/research/**` | `research_listings`, `research_requests` | `js/modules/research.js` |
| **Lost & Found (F34)** | `edu.ucn.lostfound` | `LostFoundController` | `GET /public/lost-found`, `POST/PATCH/DELETE /lost-found/**`, `POST /lost-found/{id}/resolve`, `GET/POST /lost-found/{id}/claims`, `POST /lost-found/claims/{id}/accept\|resolve` | `lost_found_listings`, `lost_found_claims` | `js/modules/lost-found.js` |
| **Housing (F35)** | `edu.ucn.housing` | `HousingController` | `GET /public/housing`, `POST/PATCH/DELETE /housing/**` (multi-photo JSON, house/road/floor, utilities, contact) | `housing_listings`, `housing_contact_requests`, `housing_saves` | `js/modules/housing.js` |
| **Alumni (F36)** | `edu.ucn.alumni` | `AlumniController` | `GET /public/alumni`, `PUT /me/alumni-profile` (Student→Alumni promotion request), `GET /admin/alumni/pending`, `POST /admin/alumni/*/verify\|reject`, `/alumni/connections/**` | `alumni_profiles`, `alumni_connections` | `js/modules/alumni.js` |
| **Blog & Memories** | `edu.ucn.blog` | `BlogController` | `GET /public/blog`, `POST /blog`, `PUT/DELETE /blog/{id}/like`, `GET/POST /blog/{id}/comments`, `DELETE /blog/{id}` | `blog_posts`, `blog_likes`, `blog_comments` | `js/modules/blog.js` |

> **Excluded per `START_HERE.md`:** Project Showcase is NOT included.

## 2. SOLID Principles (Matches `Noor-sir/Solid`)
- **S (SRP):** Controllers = HTTP only; Services = rules & transactions; Repositories = DB; `GlobalExceptionHandler` = errors.
- **O (OCP):** Every new feature adds its own package (`edu.ucn.<feature>`) + migration + route entry without touching existing modules.
- **L (LSP):** Any `RateLimiter` / `AuditLogger` / `ScopeAuthorization` implementation plugs in cleanly.
- **I (ISP):** `MemberReader` vs `MembershipWriter` (small focused interfaces).
- **D (DIP):** Constructor injection everywhere (just like `Switch(Bulb bulb)` in `Noor-sir`).

## 3. Flyway Migrations
- `V001` Universities & Geography
- `V002` Identity & RBAC
- `V003` Associations, Memberships, History, Audit Logs
- `V004` Seed Southeast University, 8 Divisions (Dhaka & Rajshahi ACTIVE), 5 Role Groups
- `V005` Admin Verification & User Management Permissions
- `V006` Committee, Notices, Community, Helpdesk & Official Groups
- `V007` Events, Campaigns, Volunteers, Welfare, Blood, Notifications, Outbox, Finance
- `V008` Student Services `F31–F36`
- `V009` Complete Permissions Matrix
- `V010` Single-use Hashed `auth_tokens` & Live Search Indexes
- `V011` Unique Normalized BD Phone (`uq_student_profiles_phone`) & Optional Student Number
- `V012` Admin-Controlled Association Membership Intake (`membership_open`)
- `V013` Profile Avatars, Editable Cover Images & Alumni Promotion Workflow
- `V014` Blog, Photo Stories & Event Memories (`blog_posts`, `blog_likes`, `blog_comments`)
- `V015` Registration District/Upazila Routing + Editable Explore Hero Banner (`site_settings`)
- `V016` Events/Campaigns CRUD, Campaign Participant Approvals, Volunteer Calls Visibility (`ALL_ASSOCIATIONS` / `DIVISION_ONLY`), Lost & Found Resolved History & Contacts, Housing Multi-Photo/Details, and Career v2 Metadata

## 4. Remaining Production Infra Add-ons (Before Live Launch)
These require external services/credentials or separate deployment wiring:
- Redis-backed `RateLimiter` bean (Bucket4j / Lua atomic script) for multi-replica production
- Supabase Storage signed URL upload/download adapter (`media`)
- Email delivery worker (`outbox_events` polling job) + MFA + password reset token emails
- OpenAPI (`springdoc`) + Testcontainers integration tests

## 5. Run Commands (Once JDK 25 & Maven are installed)
```powershell
docker compose -f infra/docker-compose.yml up -d
cd backend
mvn test
mvn spring-boot:run -Dspring-boot.run.profiles=local
```
