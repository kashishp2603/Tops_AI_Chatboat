
import os
from pathlib import Path
from dotenv import load_dotenv
from google import genai

BASE_DIR = Path(__file__).resolve().parent

load_dotenv(BASE_DIR / ".env")

api_key = (
    os.getenv("GOOGLE_API_KEY")
    or os.getenv("GEMINI_API_KEY")
)

if not api_key:
    print("API key not found in .env")

else:
    try:
        print("Connecting to Gemini...")

        client = genai.Client(api_key=api_key)

        print("Sending request...")

        response = client.interactions.create(
            model="gemini-3.5-flash-lite",
            input="Reply with only the word OK."
        )

        print("Gemini response:", response.output_text)

    except Exception as e:
        print("Error:", repr(e))
