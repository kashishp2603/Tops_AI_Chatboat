
import sys
import json
from pathlib import Path

import requests
from fastmcp import FastMCP
import os


# Project root folder
BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))

# Existing FastAPI backend
BACKEND_URL = os.getenv(
    "BACKEND_URL",
    "http://127.0.0.1:8000"
).rstrip("/")

# MCP Server
mcp = FastMCP("TOPS Admission Assistant")


def format_result(data):
    return json.dumps(data, indent=2, ensure_ascii=False)


@mcp.tool()
def get_all_courses(category: str = "") -> str:
    """
    Get all available TOPS courses.
    If category is provided, filter courses by category.
    Example: IT, Non-IT.
    """
    try:
        response = requests.get(
            f"{BACKEND_URL}/courses",
            timeout=15
        )
        response.raise_for_status()

        courses = response.json()

        if isinstance(courses, dict):
            courses = courses.get("data", courses.get("courses", []))

        if category:
            search_category = category.lower().replace("-", " ").strip()

            courses = [
                course for course in courses
                if search_category in str(
                    course.get("category", "")
                ).lower().replace("-", " ")
            ]

        if not courses:
            return "No courses found for the requested category."

        return format_result(courses)

    except requests.RequestException as error:
        return f"Could not fetch courses: {str(error)}"


@mcp.tool()
def get_course_details(course_id: int) -> str:
    """
    Get complete details of one specific course using its course ID.
    Returns course name, category, duration, fees and modules.
    """
    try:
        response = requests.get(
            f"{BACKEND_URL}/courses/{course_id}",
            timeout=15
        )
        response.raise_for_status()

        return format_result(response.json())

    except requests.RequestException as error:
        return f"Could not fetch course details: {str(error)}"


@mcp.tool()
def ask_company_knowledge(question: str) -> str:
    """
    Answer questions about TOPS Technologies using the official
    company PDF knowledge base through the existing RAG system.
    """
    try:
        from rag import ask_question

        result = ask_question(question)

        return format_result(result)

    except Exception as error:
        return f"Knowledge search failed: {str(error)}"


@mcp.tool()
def register_student(
    full_name: str,
    email: str,
    phone: str,
    course_id: int
) -> str:
    """
    Register a student who has explicitly submitted the registration form.
    Required details: full_name, email, phone and course_id.
    Returns student_id and registration_id.
    Do not call until the student has submitted and confirmed the form.
    """
    try:
        payload = {
            "full_name": full_name,
            "email": email,
            "phone": phone,
            "course_id": course_id
        }

        response = requests.post(
            f"{BACKEND_URL}/chatbot/register-interest",
            json=payload,
            timeout=20
        )

        if not response.ok:
            return (
                f"Registration failed. "
                f"Status: {response.status_code}. "
                f"Details: {response.text}"
            )

        return format_result(response.json())

    except requests.RequestException as error:
        return f"Registration API error: {str(error)}"


@mcp.tool()
def create_payment_link(registration_id: int) -> str:
    """
    Create a Stripe Checkout payment link for an existing registration.
    Requires a valid registration_id returned by register_student.
    Never invent a registration_id or claim payment is successful.
    """
    try:
        payload = {
            "registration_id": registration_id
        }

        response = requests.post(
            f"{BACKEND_URL}/payments/create-checkout-session",
            json=payload,
            timeout=20
        )

        if not response.ok:
            return (
                f"Payment link creation failed. "
                f"Status: {response.status_code}. "
                f"Details: {response.text}"
            )

        return format_result(response.json())

    except requests.RequestException as error:
        return f"Payment API error: {str(error)}"


@mcp.tool()
def check_payment_status(
    email: str = "",
    registration_id: int = 0
) -> str:
    """
    Check the authentic payment and enrollment status of a student.
    Requires student's registered email or registration_id.
    Never exposes another student's payment record or claims payment is successful without verification.
    """
    try:
        payload = {}
        if email and email.strip():
            payload["email"] = email.strip()
        if registration_id and int(registration_id) > 0:
            payload["registration_id"] = int(registration_id)

        if not payload:
            return "Please provide either the student's registered email or registration ID to check payment status."

        response = requests.post(
            f"{BACKEND_URL}/chatbot/check-payment-status",
            json=payload,
            timeout=15
        )

        if not response.ok:
            return f"Could not check payment status: {response.text}"

        return format_result(response.json())

    except requests.RequestException as error:
        return f"Payment check API error: {str(error)}"


if __name__ == "__main__":
    mcp.run(transport="stdio")
