
from google import genai
from dotenv import load_dotenv
from pathlib import Path
import os

# Load environment variables from backend/.env
load_dotenv(Path(__file__).resolve().parent / ".env")

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise ValueError("GEMINI_API_KEY not found in .env")

client = genai.Client(api_key=api_key)

response = client.models.generate_content(
    model="gemini-3.8-flash",
    contents="Introduce yourself as the AI assistant for RetailIQ in one sentence."
)

print("Gemini connection successful!")
print(response.text)

client.close()
