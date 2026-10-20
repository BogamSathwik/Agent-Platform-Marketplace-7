# AI Agent Platform - Comprehensive System Documentation

## 1. Business Requirements Document (BRD)

### 1.1 Project Overview
The **AI Agent Platform** is a strategic B2B tool designed to help businesses transition from manual operations to AI-driven automation. It enables users to discover, analyze, and implement AI Agent solutions tailored to specific industry roles, quantifying potential cost savings and efficiency gains.

### 1.2 Business Objectives
* **Cost Reduction**: Demonstrate how AI can reduce operational costs by up to 60% by automating repetitive manual tasks.
* **Efficiency Enhancement**: Identify job roles that can be augmented or replaced by AI to increase throughput and 24/7 availability.
* **Knowledge Hub**: Provide a comprehensive marketplace and case study library to educate business owners on AI possibilities.
* **Decision Support**: Offer data-driven insights and financial projections (INR savings) to justify AI investments.

### 1.3 Target Audience
* **Business Owners / MSME Owners**: Looking to modernize their operations.
* **Operational Managers**: Seeking to optimize department productivity.
* **HR Specialists**: Evaluating the impact of automation on job roles and talent acquisition.
* **Solution Providers / Vendors**: Showcasing their AI agents via the platform marketplace.

### 1.4 Key Features
* **Industry Categorization**: Structured exploration of AI impact across various sectors (e.g., Marketing, HR, Finance).
* **Job Role ROI Calculator**: Dynamic calculation of savings based on manual hours and monthly salaries.
* **Interactive Marketplace**: A searchable directory of pre-verified AI agents with real-time media showcase (images, videos with captions), client-only feedback, and 5-star ratings.
* **Industry Application Recommendations**: A specialized module that suggests specific software (POS, CRM, etc.) for each business category, complete with GitHub links, BRDs, TRDs, and installation guides.
* **AI-Generated Insights**: Leverage LLMs (Llama 3.1) to generate live insights for specific business challenges and role configurations.
* **Case Study Library**: Real-world evidence of AI implementation and its measurable impact.

---

## 2. Technical Requirements & Architecture (TRD)

### 2.1 System Architecture
The platform follows a standard Client-Server architecture:
* **Frontend**: Single Page Application (SPA) built with React 19 and Vite 6.
* **Backend**: RESTful API built with Node.js & Express.
* **Database Architecture**:
  * **MySQL**: Relational data for industry categories, apps, job roles, and SOP comparisons.
  * **MongoDB**: Document-based data for user authentication, expert profiles, and contract tracking.
* **AI Engine**: External Integration with Groq (Llama 3.1 model) for dynamic insight generation.

### 2.2 Technology Stack
* **Backend**: Node.js, Express.js, MySQL2, MongoDB Native Driver, Multer, Groq SDK, bcryptjs, jsonwebtoken.
* **Frontend**: React, Material UI (MUI), Axios, Lucide-React for modern iconography.
* **Infrastructure**: Deployed on Linux (Ubuntu), Nginx Reverse Proxy with Let's Encrypt SSL.

### 2.3 Core Database Entities & Schemas

#### Table: `KF_CATEGORY` / `kf_doc_config`
Stores industry classifications (`ID`, `MAIN_CATEGORY`, `SUB_CATEGORY`, `TYPE`, `STATUS`).

#### Table: `AIA_AGENT`
Stores AI Agents catalog (`AIA_AGENT_ID`, `AIA_AGENT_NAME`, `FUNCTIONALITY_DESCRIPTION`, `TYPICAL_COST_PER_MONTH_USD`, `AIA_AGENT_TYPE`, `USAGE`).

#### Table: `aia_job_roles`
Stores manual job roles (`job_role_id`, `category_id`, `role_name`, `manual_hours_per_week`, `average_monthly_salary_inr`, `description`).

#### Table: `aia_job_role_ai_agents`
Mapping table between roles and suitable agents (`job_role_ai_agent_id`, `job_role_id`, `agent_id`, `automation_impact_percent`).

#### Table: `APPLICATION_MAIN_LIST`
Stores available applications (`ID`, `APP_NAME`, `DESCRIPTION`, `GITHUB_LINK`, `BRD_DOC`, `TRD_DOC`, `USE_CASES`, `USER_STORIES`, `INSTALL_INSTRUCTIONS`).

#### Table: `aia_case_studies`
Stores implementation examples (`case_study_id`, `business_name`, `category_id`, `challenge_description`, `solution_implemented`, `num_ai_agents_used`, `primary_result_metric`, `full_details`, `is_featured`, `llm_insight`, `votes`, `user_stories`).

#### Collection: `kf_users` (MongoDB)
Stores authentication (`email`, `password`, `fullName`, `role`).

#### Collection: `kf_vendor` (MongoDB)
Stores expert onboarding details and contracts.

---

## 3. Use Cases

### UC 1: Industry Cost Optimization Analysis
**Actor**: Business Owner
**Objective**: Determine potential savings by implementing AI in their specific industry.
1. User logs in and selects an industry category (e.g. HR, Retail).
2. User reviews manual roles, hours, and benchmark salaries.
3. System displays estimated savings and recommendations for AI agents.

### UC 2: Dynamic Role Discovery for Niche Industries
**Actor**: Operational Consultant
**Objective**: Generate job role lists for specialized industries using LLM prompts.

### UC 3: Learning from Real-World Case Studies
**Actor**: Manager / Decision Maker
**Objective**: Inspect competitor benchmarks and click "Generate AI Insight" to view tailored solutions.

### UC 4: Vendor Marketplace & Agent Engagement
**Actor**: Client / User
**Objective**: Explore AI Agents, view uploaded media demos, submit comments, or provide verified client feedback and 5-star ratings.

### UC 5: Industry Application Recommendations
**Actor**: Small Business Owner
**Objective**: Discover open-source software (POS, CRM, ERP) suited for their industry with setup documentation.

---

## 4. User Stories

### Discovery & Analysis
* **US 1.1**: As a Business Owner, I want to see a list of industries to find the one relevant to my business.
* **US 1.2**: As a Manager, I want to see manual job roles and salaries to understand current operational costs.
* **US 1.3**: As a User, I want a visual chart of potential savings to quickly grasp financial benefits.

### AI Intelligence (LLM)
* **US 2.1**: As a User, I want to generate job roles using AI if my industry is missing from the default database.
* **US 2.2**: As a Business Owner, I want tailored AI recommendations for my business challenges.

### Marketplace & Agent Engagement
* **US 3.1**: As a Technical Manager, I want to browse verified AI agents with media demonstrations.
* **US 3.2**: As Any User, I want to post questions and comments under an agent's details modal.
* **US 3.3**: As a Verified Client, I want to rate an agent (1 to 5 stars) and submit structured feedback (improvements, problem areas).

---

## 5. User Manual & Operations

1. **Dashboard Navigation**: Explore industry trends, manual operational costs, and visual ROI projections.
2. **AI Insights**: Use the "Generate Job Roles with AI" tool or drill into case studies for AI-generated summaries.
3. **Marketplace & Engagement**:
   - Access the Marketplace from the top navigation bar.
   - Click **Details** on any agent card to view its description, capabilities, and multimedia gallery.
   - Use the inline **Comments** tab to post community questions.
   - As a Client, access the **Feedback** tab to submit constructive improvement points or the **Ratings** tab to assign 1 to 5 stars.
4. **ROI Calculator**: Calculate custom time/cost savings based on department headcount and manual task allocations.
