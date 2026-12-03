
import os
from dotenv import load_dotenv
from langchain_google_genai import ChatGoogleGenerativeAI

load_dotenv()

api_key = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")

if not api_key:
    print("API key not found!")
else:
    print("Testing Gemini API...")

    try:
        llm = ChatGoogleGenerativeAI(
            model="gemini-3.8-flash",
            google_api_key=api_key,
            max_retries=0
        )

        response = llm.invoke("Reply only with OK.")

        print("Gemini response:", response.content)

    except Exception as e:
        print("Gemini API Error:", repr(e))
