# Galaxy ITT Customer Management System (CMS)

## Project Overview
The Galaxy ITT CMS is a comprehensive application designed to manage customer interactions, service requests, and internal workflows for Galaxy ITT. It facilitates the delivery of software and network services by connecting customers with the appropriate departments and staff.

### Key Features
*   **Role-Based Access Control**:
    *   **Admin**: Full system control, user management, and oversight.
    *   **Department Head**: Manages department-specific requests and staff.
    *   **Staff/Engineer**: Handles assigned service requests and tickets.
    *   **Customer**: Submits requests, tracks status, and views history.
*   **Service Request Lifecycle**: From submission to logic-based assignment (Sales -> Department Head -> Staff) and completion.
*   **Billing & Invoicing**:
    *   *Note*: The database schema (`invoices`, `payments`) is fully implemented and ready. Verification logic and automated invoice generation are currently pending implementation in the application layer.
*   **Notifications**: Automated email and in-app notifications for request updates.

## Tech Stack
### Backend
*   **Runtime**: Node.js
*   **Framework**: Express.js
*   **Database**: PostgreSQL
*   **ORM**: Sequelize
*   **Authentication**: JWT (JSON Web Tokens)
*   **Email Service**: Nodemailer

### Frontend
*   **Framework**: React (Vite)
*   **UI Library**: Material UI (MUI)
*   **HTTP Client**: Axios
*   **Charting**: Recharts

## Prerequisites
*   **Node.js**: v16 or higher
*   **PostgreSQL**: v14 or higher
*   **npm**: v8 or higher

## Installation & Setup

### 1. Database Setup
1.  Open valid PostgreSQL client (e.g., pgAdmin).
2.  Create a new database named `galaxyitt_cms`.
3.  Open the Query Tool for the new database.
4.  Run the contents of the `database/setup.sql` file. This script creates all necessary tables, roles, and initial seed data.

### 2. Backend Configuration
1.  Navigate to the backend directory:
    ```bash
    cd backend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Create a `.env` file in the root of the backend directory (copy from `.env.example`).
    Ensure your database credentials match your local setup:
    ```env
    PORT=5000
    DB_USER=postgres
    DB_PASSWORD=your_password
    DB_NAME=galaxyitt_cms
    JWT_SECRET=your_jwt_secret
    SMTP_USER=your_email@gmail.com
    SMTP_PASS=your_app_password
    ```
4.  Start the backend server:
    ```bash
    npm run dev
    ```
    The server should run on `http://localhost:5000`.

### 3. Frontend Configuration
1.  Navigate to the frontend directory:
    ```bash
    cd frontend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Start the development server:
    ```bash
    npm start
    ```
    Or if using Vite directly:
    ```bash
    npm run dev
    ```
    The frontend will run on `http://localhost:5173` (or the port specified by Vite) and automatically connect to `http://localhost:5000/api`.

    *Note: If you need to point to a different backend URL, create a `.env` file in the frontend directory with `VITE_API_URL=your_backend_url`.*

## Admin Account Management
The project includes scripts to manage the main System Admin account.

*   **Create Default Admin**:
    Resets or creates the default admin account (`admin@galaxyitt.com`).
    ```bash
    cd backend
    npm run create:admin
    ```

*   **Delete Admin**:
    Removes the default admin account.
    ```bash
    cd backend
    npm run delete:admin
    ```

## Usage
### Default Login
*   **Email**: `admin@galaxyitt.com`
*   **Password**: `Admin123!` (Case sensitive)

### Running Tests
Currently, automated tests are not configured. Manual testing is recommended by following the user flows:
1.  **Customer**: Register -> Login -> Create Service Request.
2.  **Admin/Dept Head**: Login -> View Request -> Assign to Staff.
3.  **Staff**: Login -> Update Request Status -> Complete Request.

## Deployment
*   **Backend**: Can be deployed to any Node.js compatible host (Render, Heroku, AWS).
*   **Frontend**: Build for production using `npm run build` and deploy the `dist` folder to a static host (Netlify, Vercel).
