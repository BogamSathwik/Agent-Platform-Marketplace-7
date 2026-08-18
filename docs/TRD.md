# Technical Requirements Document (TRD) - AI Agent Platform

## 1. System Architecture
The platform follows a standard Client-Server architecture:
*   **Frontend**: Single Page Application (SPA) built with React and Vite.
*   **Backend**: RESTful API built with Node.js (Express).
*   **Database**: Dual-database architecture:
    *   **MySQL**: Relational data for industry categories, apps, and job roles.
    *   **MongoDB**: Document-based data for user authentication, expert profiles, and onboarding progress.
*   **AI Engine**: External Integration with Groq (Llama 3.1 model) for dynamic insight generation.

## 2. Technology Stack
*   **Backend**: Node.js, Express.js, MySQL2 (Driver), MongoDB Native Driver.
*   **Frontend**: React, Material UI (MUI), Axios, Lucide-React for iconography.
*   **Database**: MySQL 8.0+, MongoDB 6.0+.
*   **Authentication/Security**: API Key management for LLM providers stored in `API_KEY_MANAGER`.

## 3. Database Schema Information

### Table: `KF_CATEGORY` / `kf_doc_config`
Stores the industry classifications.
*   `ID` (int, PK): Unique identifier.
*   `MAIN_CATEGORY` (varchar): Top-level industry name.
*   `SUB_CATEGORY` (varchar): Specific niche.
*   `TYPE` (Enum): DOCUMENT or VENDOR.
*   `STATUS` (Enum): ACTIVE or INACTIVE.

### Table: `AIA_AGENT`
Stores the catalog of AI Agents.
*   `AIA_AGENT_ID` (int, PK): Unique identifier.
*   `AIA_AGENT_NAME` (varchar): Name of the agent.
*   `FUNCTIONALITY_DESCRIPTION` (text): Core capabilities.
*   `TYPICAL_COST_PER_MONTH_USD` (float): Operating cost.
*   `AIA_AGENT_TYPE` (varchar): Classification (e.g., RPA, Conversational, Analytic).
*   `USAGE` (text): How to deploy/use.

### Table: `aia_job_roles`
Stores manual job roles within an industry.
*   `job_role_id` (int, PK): Unique identifier.
*   `category_id` (int, FK): Reference to category.
*   `role_name` (varchar): Title of the manual role.
*   `manual_hours_per_week` (float): Time spent on manual tasks.
*   `average_monthly_salary_inr` (float): Benchmark salary.
*   `description` (text): Serialized JSON array storing the customized comparative SOP tasks and AI agent automation workflows.


### Table: `aia_job_role_ai_agents`
Mapping table between roles and suitable agents.
*   `job_role_ai_agent_id` (int, PK): Unique identifier.
*   `job_role_id` (int, FK): Reference to `aia_job_roles`.
*   `agent_id` (int, FK): Reference to `AIA_AGENT`.
*   `automation_impact_percent` (float): Expected efficiency gain.

### Table: `APPLICATION_MAIN_LIST`
Stores available software/applications for business automation.
*   `ID` (int, PK): Unique identifier.
*   `APP_NAME` (varchar): Name of the application.
*   `DESCRIPTION` (text): Purpose and features.
*   `GITHUB_LINK` (varchar): Open source repository link.
*   `BRD_DOC` (text): Embedded Business Requirement Document.
*   `TRD_DOC` (text): Embedded Technical Requirement Document.
*   `USE_CASES` (text): Key scenarios supported.
*   `USER_STORIES` (text): User requirements.
*   `INSTALL_INSTRUCTIONS` (text): How to deploy the software.

### Table: `CATEGORY_APP_MAPPING`
Mapping table between industry categories and recommended applications.
*   `ID` (int, PK): Unique identifier.
*   `CATEGORY_ID` (int, FK): Reference to `KF_CATEGORY`.
*   `APP_ID` (int, FK): Reference to `APPLICATION_MAIN_LIST`.

### Table: `aia_case_studies`
Stores implementation examples.
*   `case_study_id` (int, PK): Unique identifier.
*   `business_name` (varchar): Name of the client/subject.
*   `category_id` (int, FK): Reference to `KF_CATEGORY`.
*   `challenge_description` (text): The problem statement.
*   `solution_implemented` (text): AI tools and strategy used.
*   `num_ai_agents_used` (int): Count of agents deployed.
*   `primary_result_metric` (varchar): Key impact metric (e.g., "60% cost reduction").
*   `full_details` (text): Deep-dive into technical implementation.
*   `is_featured` (tinyint): Boolean flag for homepage/highlights.
*   `llm_insight` (text): AI-generated summary of the case.
*   `votes` (int): Upvote count to surface "Highly Voted" cases.
*   `user_stories` (text): Detailed user scenarios and narratives.

### Table: `API_KEY_MANAGER` (MySQL)
Manages credentials for LLM services.
*   `ID` (int, PK): Unique identifier.
*   `USERID`/`FIRMID`: Multi-tenant key tracking.
*   `LLM_PROVIDER`: Provider name (e.g., 'groq').
*   `API_KEY`: Encrypted or raw key.

### Collection: `kf_users` (MongoDB)
Stores authentication and basic profile data.
*   `email` (string): Primary identifier.
*   `password` (string): Hashed password.
*   `fullName` (string).
*   `role` (string): 'USER', 'EXPERT', 'ADMIN'.

### Collection: `kf_vendor` (MongoDB)
Multi-purpose document store for experts and contracts.
*   `RECORD_TYPE` (string): 'EXPERT' or 'CONTRACT'.
*   `name` (string): Expert or vendor name.
*   `experience_years` (int).
*   `onboarding_status` (string): 'VERIFICATION_PENDING', 'ONBOARDING_IN_PROGRESS', 'ONBOARDED'.
*   `onboarding_progress` (object):
    *   `online_test` (object): { status: 'NOT_STARTED'|'SUBMITTED'|'APPROVED', submittedAt }
    *   `machine_test` (object): { status: 'LOCKED'|'NOT_STARTED'|'SUBMITTED'|'APPROVED' }
    *   `dummy_projects` (array): [{ name, status, quality_score, time_taken }]



## 4. API Endpoints (Core)
*   `GET /categories`: Retrieve all active industries.
*   `GET /categories/{id}/job-roles`: List roles for a specific industry.
*   `POST /llm/job-roles/insert`: Generate new job roles using AI.
*   `POST /llm/case-study/generate`: Generate deep insights for a case study.
*   `GET /api/expert/profile`: Fetch current expert's onboarding progress and status.
*   `POST /api/expert/onboarding/update`: Expert submits a completed onboarding step or dummy project.
*   `POST /api/admin/experts/{id}/approve-step`: Admin approves or rejects a specific onboarding step for an expert.
*   `POST /api/admin/experts/{id}/verify`: Admin manually verifies a high-experience expert (5+ years).

## 5. Security & Deployment
*   **Infrastructure**: Deployed as a Systemd service on Linux (Ubuntu).
*   **SSL**: Handled via Nginx Reverse Proxy with Let's Encrypt.
*   **CORS**: Configured to allow specific frontend domains.
