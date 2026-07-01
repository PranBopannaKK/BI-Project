# Sales Analytics Management System

A professional Sales Analytics Management System built with **Next.js 14**, **Tailwind CSS**, **Prisma**, and **MySQL**.

## 🚀 Features

*   **Secure Dashboard**: Protected dashboard with JWT-based admin authentication.
*   **KPI Tracking**: Real-time cards for Total Sales, Total Profit, Total Orders, and Profit Margin.
*   **Interactive Charts**: 
    *   Monthly Sales Trend (Area Chart)
    *   Category Performance (Bar Chart)
    *   Regional Distribution (Donut Chart)
*   **Comprehensive Sales Management**:
    *   Manual entry form with auto-profit calculation.
    *   Management table with Inline Edit and Delete functions.
    *   Global search across transactions.
*   **Advanced Filtering**: Filter by date range, category, and region.
*   **Dynamic Insights**: AI-ready insights identifying peak sales months, best-sellers, and loss-makers.
*   **Bonus Systems**:
    *   Bulk CSV Import for large datasets.
    *   Glassmorphism modern UI.
    *   Full Dark Mode support.

## 🛠 Setup

1.  **MySQL Database**: Ensure a MySQL server is running on `localhost:3306`.
2.  **Environment Variables**: Check `.env` for your database configuration.
    ```env
    DATABASE_URL="mysql://root:@localhost:3306/sales_analytics"
    JWT_SECRET="your-secret-key"
    ```
3.  **Create Database**: Create a database named `sales_analytics`.
4.  **Install Dependencies**:
    ```bash
    npm install
    ```
5.  **Initialize Database**:
    ```bash
    npx prisma db push
    npx prisma db seed
    ```
6.  **Run Development Server**:
    ```bash
    npm run dev
    ```

## 👩‍💻 Demo Admin Login
*   **Email**: admin@example.com
*   **Password**: admin123

## 🏗 Technology Stack
*   **Frontend**: Next.js (App Router), Tailwind CSS, Framer Motion
*   **Backend**: Next.js API Routes, Server-side Cookie Auth
*   **Database**: MySQL with Prisma ORM
*   **Visuals**: Recharts
