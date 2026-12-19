# RetailIQ – AI-Powered Retail Analytics Platform

RetailIQ is an AI-powered retail analytics platform designed to transform raw e-commerce data into meaningful business insights. It combines interactive dashboards, SQL-based analytics and Generative AI to help users understand sales performance, product trends and customer behaviour.

The platform also includes an AI Analyst that allows users to ask business-related questions in natural language and receive understandable answers based on actual database results.

## Project Overview

Retail businesses generate large amounts of data through orders, customers, products and transactions. Analysing this data manually can be time-consuming.

RetailIQ addresses this problem by providing:

- An interactive business analytics dashboard.
- Sales and revenue performance insights.
- Product category performance analysis.
- Customer insights and geographical analysis.
- An AI-powered natural-language business analyst.

## Features

### 1. Business Dashboard
- Total item revenue.
- Total orders.
- Total customers.
- Delivered orders.
- Average order value.
- Monthly sales trend.
- Date-based sales filtering.
- Key business insights.

### 2. Sales Analytics
Designed to provide deeper insights into sales performance and revenue trends.

### 3. Product Analytics
Designed to analyse product category performance and identify high-revenue categories.

### 4. Customer Analytics
Designed to explore customer distribution and purchasing-related insights.

### 5. AI Retail Analyst
- Accepts business questions in natural language.
- Uses Gemini AI to understand user questions.
- Retrieves relevant information through database queries.
- Generates simple, understandable business explanations.
- Supports questions about revenue, orders, product categories, customer cities and monthly sales.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | Next.js, React |
| Styling | CSS |
| Data Visualisation | Recharts |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| Data Analysis | SQL, Pandas |
| Generative AI | Google Gemini API |
| Version Control | Git and GitHub |

## Dataset

This project uses the Brazilian E-Commerce Public Dataset by Olist.

The dataset contains information about:
- Customers
- Orders
- Products
- Sellers
- Payments
- Order items
- Reviews
- Product category translations

The dataset contains approximately 100,000 orders and related e-commerce records.

Dataset source: https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce

Note: Raw dataset files are excluded from this repository to avoid committing large data files.

## Project Structure

```text
RetailIQ/
│
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── requirements.txt
│   └── test_gemini.py
│
├── database/
│   └── schema.sql
│
├── frontend/
│   ├── app/
│   │   ├── page.js
│   │   ├── layout.js
│   │   └── globals.css
│   ├── public/
│   ├── package.json
│   └── package-lock.json
│
├── data/
│   └── raw/
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

Install the following before running the project:

- Python 3.12+
- Node.js 20+
- PostgreSQL
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/praptiii24/RetailIQ.git
cd RetailIQ
```

### 2. Backend Setup

```bash
cd backend

python3 -m venv .venv
source .venv/bin/activate

pip install -r requirements.txt
```

Configure your environment variables in `backend/.env` according to the database configuration in `backend/database.py`.

Add your PostgreSQL connection settings and Gemini API key. Never commit this file to GitHub.

Start the backend:

```bash
uvicorn main:app --reload
```

Backend URL:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend

npm install
npm run dev
```

Open the application:

`http://localhost:3000`

### 4. Database Setup

Create a PostgreSQL database and configure its connection details in `backend/.env`.

Use the SQL schema provided in:

`database/schema.sql`

The Olist dataset must be obtained separately and loaded into the corresponding database tables before analytics queries can return results.

## AI Analyst Workflow

The AI Analyst follows this general workflow:

```text
User asks a business question
          |
          v
Gemini AI interprets the question
          |
          v
Backend selects the relevant analysis
          |
          v
SQL queries retrieve database results
          |
          v
Gemini generates a clear explanation
          |
          v
User receives business insights
```

The database provides the numerical results, while Gemini helps interpret the question and communicate the findings.

## Future Enhancements

- Complete dedicated Sales Analytics, Products and Customers pages.
- Improve responsive layouts for mobile and tablet screens.
- Add more advanced business intelligence metrics.
- Improve error handling and testing.
- Deploy the application for public access.

## Project Status

**Currently in Development**

The PostgreSQL database, backend analytics APIs, main dashboard and AI Analyst have been implemented. Additional analytics pages, UI refinements, testing and deployment are planned.

## Author

**Prapti Srivastava**

GitHub: https://github.com/praptiii24

---

*RetailIQ – Turning Retail Data into Business Insights.*