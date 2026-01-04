# Adisyon App

A comprehensive POS (Point of Sale) and restaurant management system tailored for adisyon processes. This application manages orders, users (cashiers, waiters, managers, admins), branches, and reports.

## Features

- **Role-Based Access Control**:
  - **Admin**: Full system control, branch management, employee management, global reporting.
  - **Branch Manager**: Manage specific branch products, tables, and staff.
  - **Cashier**: Process payments, view dashboard, handle returns.
  - **Waiter**: Take orders, view table status.
  - **Kitchen**: View incoming orders (if applicable).
- **Multi-Branch Support**: Scalable architecture supporting multiple restaurant branches.
- **Real-time Order Management**: Efficient flow from table to kitchen to cashier.
- **Reporting**: Daily Z-reports, sales tracking, and historical data analysis.
- **Modern UI**: Built with React and Tailwind CSS for a responsive user experience.

## Tech Stack

- **Frontend**: React (Vite), Tailwind CSS
- **Backend**: Node.js, Express.js
- **Database**: PostgreSQL
- **Authentication**: JWT (JSON Web Tokens)

## Project Structure

```
adisyon/
├── backend/            # Express.js backend API
│   ├── config/         # DB configuration
│   ├── controllers/    # Route logic
│   ├── db/             # Database initialization (init.js)
│   ├── middleware/     # Auth and error handling
│   ├── routes/         # API routes
│   └── index.js        # Entry point
├── client/             # React frontend (Vite)
│   ├── src/
│   │   ├── components/ # Reusable UI components
│   │   ├── contexts/   # React Context (Auth, Cart)
│   │   ├── pages/      # Application pages
│   │   └── services/   # API calls
├── scripts/            # Utility and test scripts
│   ├── list_users.js   # List all users in DB
│   ├── test_flow.js    # Test order flow
│   └── test_report.js  # Test report generation
└── README.md           # Project documentation
```

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- PostgreSQL
- git

### Installation

1.  **Clone the repository**
    ```bash
    git clone <repository-url>
    cd adisyon
    ```

2.  **Install Dependencies**
    
    *Backend:*
    ```bash
    cd backend
    npm install
    ```

    *Frontend:*
    ```bash
    cd ../client
    npm install
    ```

3.  **Configuration**
    
    Create a `.env` file in the `backend` directory with your database credentials:
    ```env
    DB_USER=your_db_user
    DB_HOST=localhost
    DB_NAME=adisyon_db
    DB_PASSWORD=your_db_password
    DB_PORT=5432
    JWT_SECRET=your_jwt_secret
    ```

4.  **Database Setup**
    
    Initialize the database schema:
    ```bash
    cd backend
    node db/init.js
    ```

### Running the Application

1.  **Start the Backend**
    ```bash
    cd backend
    npm run dev
    ```

2.  **Start the Frontend**
    ```bash
    cd client
    npm run dev
    ```

    The application will be available at `http://localhost:5173`.

## Contributing

1. Fork the project
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

Distributed under the ISC License.
