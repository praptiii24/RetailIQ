from fastapi import FastAPI,HTTPException, Request
from fastapi.responses import JSONResponse
from scripts.build_geography import normalize
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from fastapi.middleware.cors import CORSMiddleware
from database import engine
from datetime import date, timedelta
from pydantic import BaseModel, Field
import os
from pathlib import Path
from dotenv import load_dotenv
from google import genai
import json
import time

app=FastAPI(title="RetailIQ API")

# Load environment variables
load_dotenv(Path(__file__).resolve().parent / ".env")

# Configure Gemini
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if not GEMINI_API_KEY:
    raise RuntimeError("GEMINI_API_KEY not found in environment")

gemini_client = genai.Client(api_key=GEMINI_API_KEY)

GEMINI_MODEL = "gemini-3.5-flash-lite"
GEMINI_FALLBACK_MODEL = "gemini-3.8-flash"


def generate_gemini_response(prompt):

    models = [GEMINI_MODEL, GEMINI_FALLBACK_MODEL]

    for model in models:

        for attempt in range(2):

            try:
                print(f"Trying Gemini model: {model}")

                response = gemini_client.models.generate_content(
                    model=model,
                    contents=prompt
                )

                if not response.text:
                    raise ValueError("Empty response from Gemini")

                print(f"Successful Gemini model: {model}")
                return response.text.strip()

            except Exception as error:
                print(
                    f"Gemini attempt {attempt + 1} failed "
                    f"for {model}: {repr(error)}"
                )

                if attempt == 0:
                    time.sleep(2)

    raise RuntimeError("All Gemini models are currently unavailable.")


def generate_analyst_explanation(question, analysis_type, data):

    prompt = f"""
    You are RetailIQ, a friendly and intelligent retail business analyst.

    Your job is to explain business data in a way that ANYONE can
    understand, including people with no background in business,
    statistics, or data analytics.

    Original question: {question}

    Analysis type: {analysis_type}

    Database results:
    {json.dumps(data, ensure_ascii=False)}

    Instructions:

    1. Answer the user's question directly before adding any explanation.

    2. Use simple, everyday English. Avoid technical jargon and
       complicated business terminology.

    3. Explain what the numbers mean in practical terms rather than
       simply repeating the database results.

    4. When using a business term, briefly explain it in simple words.
       For example:
       - Revenue means the money earned from sales.
       - Average order value means the average amount spent per order.
       - Delivered orders means orders that successfully reached customers.

    5. Include the most relevant numerical values from the database.

    6. Format all monetary values in Brazilian Real using this format:
       R$ 1,258,681.34
       Use commas for thousands and periods for decimal places.

    7. Use the actual database results only. Never invent numbers,
       facts, explanations, causes, or business trends.

    8. Do not make unsupported comparisons or recommendations.

    9. Write naturally, as if explaining the results to a business owner
       who is seeing this information for the first time.

    10. Keep the response concise, normally 2-4 sentences.
        Use additional sentences only when needed to explain the result.

    11. Use plain text only. Do not use Markdown formatting,
        asterisks, backticks, headings, or bullet points.

    12. Respond in the same language as the user's question.

    Return only the final explanation.
    """

    try:
        answer = generate_gemini_response(prompt)

        if not answer:
            raise ValueError("Gemini returned an empty response.")

        return answer

    except Exception as error:
        print("GEMINI ANSWER ERROR:", repr(error))
        raise HTTPException(
            status_code=502,
            detail="Unable to generate the analyst explanation."
        )


class AnalystQuestion(BaseModel):
    question: str = Field(min_length=3, max_length=500)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
@app.get("/")
def home():
    return {
        "message": "Welcome to RetailIQ!",
        "status": "Backend is running"
    }

@app.get("/health")
def health():
    return{
        "status": "healthy"
    }

@app.get("/db-health")
def database_health():
    try:
        with engine.connect() as connection:
            result=connection.execute(
                text("SELECT current_database()")
            )
            database_name=result.scalar()

            return{
                "status": "connected",
                "database": database_name
            }
    except SQLAlchemyError:
        raise HTTPException(
            status_code=503,
            detail="Database connection failed"
        )


@app.get("/analytics/overview")
def get_analytics_overview():
    query = text("""
        SELECT
            COALESCE(SUM(oi.price), 0) AS total_revenue,
            COUNT(DISTINCT o.order_id) AS total_orders,
            COUNT(DISTINCT c.customer_unique_id) AS total_customers,
            ROUND(
                COALESCE(SUM(oi.price), 0) /
                NULLIF(COUNT(DISTINCT o.order_id), 0),
                2
            ) AS average_order_value,
            COUNT(DISTINCT CASE
                WHEN o.order_status = 'delivered'
                THEN o.order_id
            END) AS delivered_orders
        FROM orders o
        INNER JOIN customers c
            ON o.customer_id = c.customer_id
        LEFT JOIN order_items oi
            ON o.order_id = oi.order_id
    """)

    with engine.connect() as connection:
        result = connection.execute(query).mappings().one()

    return {
        "total_revenue": float(result["total_revenue"]),
        "total_orders": result["total_orders"],
        "total_customers": result["total_customers"],
        "average_order_value": float(result["average_order_value"]),
        "delivered_orders": result["delivered_orders"]
    }
@app.get("/analytics/sales-trend")
def get_sales_trend(
    start_date: date | None = None,
    end_date: date | None = None
):
    # Validate the selected date range
    if start_date and end_date and start_date > end_date:
        raise HTTPException(
            status_code=400,
            detail="Start date cannot be later than end date"
        )

    query = text("""
        SELECT
            TO_CHAR(
                DATE_TRUNC('month', o.order_purchase_timestamp),
                'YYYY-MM'
            ) AS month,

            ROUND(SUM(oi.price), 2) AS monthly_sales,

            COUNT(DISTINCT o.order_id) AS total_orders

        FROM orders AS o

        INNER JOIN order_items AS oi
            ON o.order_id = oi.order_id

        WHERE
            (
                CAST(:start_date AS DATE) IS NULL
                OR o.order_purchase_timestamp >= CAST(:start_date AS DATE)
            )
            AND
            (
                CAST(:end_date AS DATE) IS NULL
                OR o.order_purchase_timestamp <
                    CAST(:end_date AS DATE) + INTERVAL '1 day'
            )

        GROUP BY DATE_TRUNC('month', o.order_purchase_timestamp)

        ORDER BY DATE_TRUNC('month', o.order_purchase_timestamp)
    """)

    with engine.connect() as connection:
        result = connection.execute(
            query,
            {
                "start_date": start_date,
                "end_date": end_date
            }
        ).mappings().all()

    return [
        {
            "month": row["month"],
            "monthly_sales": float(row["monthly_sales"]),
            "total_orders": row["total_orders"]
        }
        for row in result
    ]

@app.get("/analytics/product-performance")
def get_product_performance():

    query = text("""
        SELECT
            COALESCE(
                ct.product_category_name_english,
                p.product_category_name,
                'Unknown'
            ) AS category,

            COUNT(*) AS items_sold,

            COUNT(DISTINCT oi.order_id) AS total_orders,

            ROUND(SUM(oi.price), 2) AS total_sales

        FROM order_items AS oi

        INNER JOIN products AS p
            ON oi.product_id = p.product_id

        LEFT JOIN category_translation AS ct
            ON p.product_category_name = ct.product_category_name

        GROUP BY
            COALESCE(
                ct.product_category_name_english,
                p.product_category_name,
                'Unknown'
            )

        ORDER BY total_sales DESC

        LIMIT 10
    """)

    with engine.connect() as connection:
        result = connection.execute(query).mappings().all()

    return [
        {
            "category": row["category"],
            "items_sold": row["items_sold"],
            "total_orders": row["total_orders"],
            "total_sales": float(row["total_sales"])
        }
        for row in result
    ]

@app.get("/analytics/customer-insights")
def get_customer_insights():

    query = text("""
        SELECT
            c.customer_city,
            c.customer_state,

            COUNT(DISTINCT o.order_id) AS total_orders,

            COUNT(DISTINCT c.customer_unique_id)
                AS total_customers,

            ROUND(SUM(oi.price), 2) AS total_sales

        FROM customers AS c

        INNER JOIN orders AS o
            ON c.customer_id = o.customer_id

        INNER JOIN order_items AS oi
            ON o.order_id = oi.order_id

        GROUP BY
            c.customer_city,
            c.customer_state

        ORDER BY total_sales DESC

        LIMIT 10
    """)

    with engine.connect() as connection:
        result = connection.execute(query).mappings().all()

    return [
        {
            "city": row["customer_city"],
            "state": row["customer_state"],
            "total_orders": row["total_orders"],
            "total_customers": row["total_customers"],
            "total_sales": float(row["total_sales"])
        }
        for row in result
    ]


# City representatives are derived from matching Olist ZIP, city and state rows.
# The schema has no geolocation table. See scripts/build_geography.py.
CITY_COORDINATES = json.loads(
    (Path(__file__).resolve().parent / "city_coordinates.json").read_text(encoding="utf-8")
)


@app.exception_handler(SQLAlchemyError)
async def database_error_handler(request: Request, error: SQLAlchemyError):
    return JSONResponse(status_code=503, content={"detail": "Analytics database is unavailable."})


@app.get("/analytics/geographic")
def get_geographic_analytics():
    query = text("""
        SELECT c.customer_city AS city, c.customer_state AS state,
               COUNT(DISTINCT c.customer_unique_id) AS total_customers,
               COUNT(DISTINCT o.order_id) AS total_orders,
               ROUND(COALESCE(SUM(oi.price), 0), 2) AS total_sales
        FROM customers c
        JOIN orders o ON o.customer_id = c.customer_id
        JOIN order_items oi ON oi.order_id = o.order_id
        GROUP BY c.customer_city, c.customer_state
        ORDER BY total_sales DESC
    """)
    with engine.connect() as connection:
        rows = connection.execute(query).mappings().all()
    locations = []
    unlocated = {"cities": 0, "orders": 0, "sales": 0}
    for row in rows:
        key = f"{normalize(row['city'])}|{(row['state'] or '').strip().upper()}"
        coordinates = CITY_COORDINATES.get(key)
        if coordinates is None:
            unlocated["cities"] += 1
            unlocated["orders"] += row["total_orders"]
            unlocated["sales"] += float(row["total_sales"])
            continue
        locations.append({
            "city": row["city"], "state": row["state"],
            "latitude": coordinates[0], "longitude": coordinates[1],
            "total_customers": row["total_customers"],
            "total_orders": row["total_orders"],
            "total_sales": float(row["total_sales"]),
        })
    return {"locations": locations, "unlocated": unlocated}


@app.post("/analyst/ask")
def ask_analyst(request: AnalystQuestion):

    question = request.question.lower().strip()
        # Ask Gemini to understand the user's question
    prompt = f"""
    You are the question classifier for RetailIQ, a retail analytics platform.

    Classify the user's question into exactly ONE of these categories:

    product: Questions about the highest-revenue product category.
    city: Questions about the highest-revenue customer city.
    month: Questions about the month with the highest sales.
    overview: Questions about overall revenue, total orders,
              total customers, or average order value.
    unsupported: Any question outside these supported analyses.

    Return ONLY the category name.
    Do not provide explanations.

    User question: {request.question}
    """

    try:
        intent = generate_gemini_response(prompt).lower()

    except Exception as error:
        print("GEMINI ERROR:", repr(error))
        raise HTTPException(
            status_code=502,
            detail="Unable to process the question using Gemini."
        )

    allowed_intents = {"product", "city", "month", "overview", "unsupported"}

    if intent not in allowed_intents:
        intent = "unsupported"
    # 1. Highest revenue product category
    if intent == "product" :

        query = text("""
            SELECT
                COALESCE(
                    ct.product_category_name_english,
                    p.product_category_name,
                    'Unknown'
                ) AS category,
                ROUND(SUM(oi.price), 2) AS total_sales
            FROM order_items oi
            INNER JOIN products p
                ON oi.product_id = p.product_id
            LEFT JOIN category_translation ct
                ON p.product_category_name = ct.product_category_name
            GROUP BY 1
            ORDER BY total_sales DESC
            LIMIT 1
        """)

        with engine.connect() as connection:
            result = connection.execute(query).mappings().one()

        return {
            "answer": generate_analyst_explanation(
                request.question,
                "Product category revenue",
                {
                    "category": result["category"],
                    "total_sales": float(result["total_sales"])
                }
            ),
            "source": "PostgreSQL product analytics",
            "data": {
                "category": result["category"],
                "total_sales": float(result["total_sales"])
            }
        }

    # 2. Highest revenue customer city
    elif intent == "city":

        query = text("""
            SELECT
                c.customer_city AS city,
                c.customer_state AS state,
                ROUND(SUM(oi.price), 2) AS total_sales
            FROM customers c
            INNER JOIN orders o
                ON c.customer_id = o.customer_id
            INNER JOIN order_items oi
                ON o.order_id = oi.order_id
            GROUP BY c.customer_city, c.customer_state
            ORDER BY total_sales DESC
            LIMIT 1
        """)

        with engine.connect() as connection:
            result = connection.execute(query).mappings().one()

        return {
            "answer": generate_analyst_explanation(
                request.question,
                "Customer city revenue",
                {
                    "city": result["city"],
                    "state": result["state"],
                    "total_sales": float(result["total_sales"])
                }
            ),
            "source": "PostgreSQL customer analytics",
            "data": {
                "city": result["city"],
                "state": result["state"],
                "total_sales": float(result["total_sales"])
            }
        }

    # 3. Highest sales month
    elif intent == "month":

        query = text("""
            SELECT
                TO_CHAR(
                    DATE_TRUNC('month', o.order_purchase_timestamp),
                    'YYYY-MM'
                ) AS month,
                ROUND(SUM(oi.price), 2) AS total_sales
            FROM orders o
            INNER JOIN order_items oi
                ON o.order_id = oi.order_id
            GROUP BY DATE_TRUNC('month', o.order_purchase_timestamp)
            ORDER BY total_sales DESC
            LIMIT 1
        """)

        with engine.connect() as connection:
            result = connection.execute(query).mappings().one()

        return {
            "answer": generate_analyst_explanation(
                request.question,
                "Monthly sales performance",
                {
                    "month": result["month"],
                    "total_sales": float(result["total_sales"])
                }
            ),
            "source": "PostgreSQL sales analytics",
            "data": {
                "month": result["month"],
                "total_sales": float(result["total_sales"])
            }
        }

    # 4. Overall business performance
    elif intent == "overview":
        result = get_analytics_overview()

        return {
            "answer": generate_analyst_explanation(
                request.question,
                "Overall business performance",
                result
            ),
            "source": "PostgreSQL overview analytics",
            "data": result
        }

    # 5. Unsupported question
    return {
        "answer": (
            "I can currently help with questions about revenue, orders, product categories, customer cities, and monthly sales. Please ask a question related to one of these areas."
        ),
        "source": "RetailIQ Analyst",
        "data": None
    }
