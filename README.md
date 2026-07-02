# Multi-Tenant Feature Flag Management System

This is a SaaS-style feature flag system built to fulfill the assignment requirements from Byepo Technologies. The application consists of a Node.js Express backend using SQLite (persistent storage) and three distinct frontend portals: Super Admin, Organization Admin, and End User.

---

## 📋 PDF Requirements Verification

Below is a detailed verification table showing how this project satisfies every technical constraint and system role requirement in the assignment PDF:

| Requirement Category | PDF Constraint / Requirement | Implementation Detail & Verification | Status |
| :--- | :--- | :--- | :--- |
| **Backend** | Node.js with any framework | Node.js Express API. See [index.js](file:///c:/Users/venka/feature-flag-system/backend/src/index.js). | ✅ Met |
| **Frontend** | Three separate frontends (HTML/JS) | Plain HTML/CSS/JS applications served statically under `/super-admin`, `/admin`, and `/user`. | ✅ Met |
| **Database** | Persistent storage (SQL/NoSQL) | SQLite database with tables for `organizations`, `users`, and `feature_flags`. | ✅ Met |
| **Authentication** | Custom implementation only (no Auth0, etc.) | Custom token-based auth using custom JWT signatures and bcrypt password hashing. See [auth.js (routes)](file:///c:/Users/venka/feature-flag-system/backend/src/routes/auth.js). | ✅ Met |
| **Super Admin** | Config-based static login, create/list orgs | Authenticates using credentials in `.env`, can create/list organizations. See [superAdmin.js](file:///c:/Users/venka/feature-flag-system/backend/src/routes/superAdmin.js). | ✅ Met |
| **Org Admin** | Scoped to one organization; sign up, login, CRUD flags | Signs up with Organization ID, creates/edits/deletes flags scoped to their organization. See [featureFlags.js](file:///c:/Users/venka/feature-flag-system/backend/src/routes/featureFlags.js). | ✅ Met |
| **End User** | Check whether specific feature is enabled | Submits feature key to check if it's enabled/disabled for their organization. See `/api/feature-flags/check`. | ✅ Met |

---

## 🔑 Portals & Seeded Dummy Credentials

The three portals are served statically from the backend. Below are the URLs and the pre-seeded credentials for all dummy organizations:

### 1. Super Admin Portal
*   **URL**: `http://localhost:3000/super-admin`
*   **Type**: Static Config
*   **Credentials**:
    *   **Email**: `superadmin@byepo.com`
    *   **Password**: `superadmin123`
*   **Capabilities**: Create and view organizations.

### 2. Tenant Organizations & Users (Pre-seeded)
All seeded organization users share the password **`password123`**:

| Organization (ID) | Role | Portal URL | Credentials | Seeded Feature Flags |
| :--- | :--- | :--- | :--- | :--- |
| **Acme Corp** (ID: `1`) | **Org Admin** | `http://localhost:3000/admin` | **Email**: `admin@acme.com` | `dark_mode` (ENABLED)<br>`new_dashboard` (DISABLED) |
| | **End User** | `http://localhost:3000/user` | **Email**: `user@acme.com` | |
| **Beta Labs** (ID: `2`) | **Org Admin** | `http://localhost:3000/admin` | **Email**: `admin@betalabs.com` | `beta_feature` (ENABLED)<br>`dark_mode` (DISABLED) |
| | **End User** | `http://localhost:3000/user` | **Email**: `user@betalabs.com` | |
| **Gamma Soft** (ID: `3`) | **Org Admin** | `http://localhost:3000/admin` | **Email**: `admin@gammasoft.com` | `experimental_ui` (ENABLED) |
| | **End User** | `http://localhost:3000/user` | **Email**: `user@gammasoft.com` | |

> [!NOTE]
> Additional Org Admins and End Users can sign up dynamically through the `/admin` and `/user` portals using any Organization ID. New organizations can be created inside the Super Admin portal.

---

## 🚀 Quick Start

### 1. Installation
Navigate to the `backend` directory and ensure packages are installed:
```bash
cd backend
npm install
```

### 2. Environment Configuration
The backend reads from a `.env` file for credentials and security keys. The default config contains:
```env
PORT=3000
JWT_SECRET=dev-secret-key-change-in-production
SUPER_ADMIN_EMAIL=superadmin@byepo.com
SUPER_ADMIN_PASSWORD=superadmin123
```

### 3. Run the Project
Start the backend server:
```bash
node src/index.js
```
The server will print the URLs in the console:
- **Super Admin UI**: `http://localhost:3000/super-admin`
- **Admin UI**: `http://localhost:3000/admin`
- **User UI**: `http://localhost:3000/user`

---

## 📂 Project Architecture

```
feature-flag-system/
├── backend/
│   ├── data/                 # SQLite Database storage
│   ├── src/
│   │   ├── db/               # Database initialization & Schema
│   │   ├── middleware/       # Custom Role & Token verification
│   │   ├── routes/           # REST endpoints (Super Admin, Auth, Feature Flags)
│   │   └── index.js          # Main application file & static server
│   ├── package.json
│   └── .env
├── frontend-super-admin/     # Super Admin application (HTML/CSS/JS)
├── frontend-admin/           # Org Admin application (HTML/CSS/JS)
└── frontend-user/            # End User application (HTML/CSS/JS)
```

---

## 🗄️ Database Schema & Isolation

The SQLite schema is defined in [schema.js](file:///c:/Users/venka/feature-flag-system/backend/src/db/schema.js):
*   **organizations**: Primary identifier for each tenant.
*   **users**: Belongs to an organization via foreign key `organization_id` and has role `ORG_ADMIN` or `END_USER`.
*   **feature_flags**: Scoped via `(organization_id, feature_key)` unique constraint. Multi-tenancy is enforced at the database query level by scoping flag checks, lists, updates, and deletes to the authenticated user's `organizationId` from the JWT token.

---

## 🔄 End-to-End Walkthrough

To test the multi-tenant isolation flow:
1. **Create Organization**:
   - Go to `http://localhost:3000/super-admin` and login using Super Admin credentials.
   - Create a new organization (e.g. "Beta Labs"). Note down the generated Organization ID (e.g. `2`).
2. **Sign up Org Admin**:
   - Go to `http://localhost:3000/admin` and select the **Sign up** tab.
   - Enter Organization ID `2`, and sign up with a new admin email (e.g., `admin@betalabs.com`).
   - Create a feature flag with the key `beta_feature` and set it to **Enabled**.
3. **Sign up End User**:
   - Go to `http://localhost:3000/user` and select the **Sign up** tab.
   - Enter Organization ID `2`, and sign up with a new user email (e.g., `user@betalabs.com`).
   - In the "Check Feature" input, enter `beta_feature` and click **Check status**. It will return **ENABLED**.
4. **Tenant Isolation Check**:
   - Navigate back to the user portal (`http://localhost:3000/user`) and log in as `user@acme.com` (from Organization ID `1`).
   - Query the key `beta_feature`.
   - It will return **DISABLED** (or "flag does not exist") because `beta_feature` is isolated under Organization `2` (Beta Labs).
