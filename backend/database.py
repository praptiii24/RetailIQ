import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine,text
from sqlalchemy.engine import URL

BASE_DIR=Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

DATABASE_URL=URL.create(
    drivername="postgresql+psycopg",
    username=os.getenv("DB_USER"),
    password=os.getenv("DB_PASSWORD"),
    host=os.getenv("DB_HOST"),
    port=int(os.getenv("DB_PORT","5432")),
    database=os.getenv("DB_NAME"),
)

engine=create_engine(DATABASE_URL)

def test_connection():
    with engine.connect() as connection:
        result=connection.execute(text("SELECT current_database(),current_user"))
        print("Database connection successful!")
        print(result.fetchone())

if __name__=="__main__":
    test_connection()
