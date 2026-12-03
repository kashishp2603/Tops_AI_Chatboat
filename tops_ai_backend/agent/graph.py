
import os
from pathlib import Path

from dotenv import load_dotenv
from langchain.agents import create_agent
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain.mcp import MCPAdapter

from agent.prompts import SYSTEM_PROMPT


# Project root folder
BASE_DIR = Path(__file__).resolve().parent.parent

# MCP server file
MCP_SERVER_PATH = Path(__file__).resolve().parent / "mcp_server.py"

# Load environment variables
load_dotenv(BASE_DIR / ".env")


# Gemini API key
api_key = (
    os.getenv("GOOGLE_API_KEY")
    or os.getenv("GEMINI_API_KEY")
    or os.getenv("GOOGLE_GENAI_API_KEY")
)

if not api_key:
    raise ValueError(
        "Gemini API key not found. Please check your .env file."
    )

os.environ["GOOGLE_API_KEY"] = api_key


# Gemini model
llm = ChatGoogleGenerativeAI(
    model="gemini-3.5-flash-lite"
)


# Maximum number of previous messages to send
MAX_HISTORY_MESSAGES = 20


def extract_text(content):
    """
    Convert Gemini/LangChain response content into plain text.
    """

    if isinstance(content, str):
        return content

    if isinstance(content, list):
        text_parts = []

        for item in content:
            if isinstance(item, dict):
                if item.get("type") == "text":
                    text_parts.append(item.get("text", ""))
            else:
                text_parts.append(str(item))

        return "\n".join(text_parts)

    return str(content)


def prepare_history(conversation_history):
    """
    Prepare previous conversation messages
    for the AI agent.
    """

    if not conversation_history:
        return []

    prepared_messages = []

    for message in conversation_history[-MAX_HISTORY_MESSAGES:]:

        if not isinstance(message, dict):
            continue

        role = message.get("role")
        content = message.get("content")

        # Only accept user and assistant messages
        if role not in ("user", "assistant"):
            continue

        if not isinstance(content, str):
            continue

        content = content.strip()

        if not content:
            continue

        prepared_messages.append(
            {
                "role": role,
                "content": content
            }
        )

    return prepared_messages


async def ask_agent(question: str, conversation_history=None):
    """
    Send the current question and previous conversation
    to the TOPS AI Agent.
    """

    conversation_history = prepare_history(conversation_history)

    # Add the current question after previous messages
    conversation_history.append(
        {
            "role": "user",
            "content": question
        }
    )

    async with MCPAdapter(MCP_SERVER_PATH) as adapter:

        tools = await adapter.list_tools()

        agent = create_agent(
            model=llm,
            tools=tools,
            system_prompt=SYSTEM_PROMPT
        )

        response = await agent.ainvoke(
            {
                "messages": conversation_history
            }
        )

        final_message = response["messages"][-1]

        return extract_text(final_message.content)
