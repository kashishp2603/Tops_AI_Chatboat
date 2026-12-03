
import os
from pathlib import Path

from dotenv import load_dotenv
from google import genai
from google.genai import types

from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_chroma import Chroma


# ----------------------------------
# 1. PROJECT PATHS
# ----------------------------------

BASE_DIR = Path(__file__).resolve().parent

PDF_PATH = BASE_DIR / "TOPS_Technologies_Company_Info.pdf"
DB_PATH = BASE_DIR / "chroma_db"

COLLECTION_NAME = "tops_knowledge"

EMBEDDING_MODEL = "gemini-embedding-001"
GEMINI_MODEL = "gemini-3.5-flash-lite"


# ----------------------------------
# 2. LOAD ENVIRONMENT VARIABLES
# ----------------------------------

load_dotenv(BASE_DIR / ".env")

API_KEY = (
    os.getenv("GOOGLE_API_KEY")
    or os.getenv("GEMINI_API_KEY")
)

if not API_KEY:
    raise ValueError(
        "Google API key nahi mili. .env file check karo."
    )

client = genai.Client(api_key=API_KEY)


# ----------------------------------
# 3. GEMINI EMBEDDING CLASS
# ----------------------------------

class GeminiEmbeddings:

    def embed_documents(self, texts):

        response = client.models.embed_content(
            model=EMBEDDING_MODEL,
            contents=texts,
            config=types.EmbedContentConfig(
                task_type="RETRIEVAL_DOCUMENT"
            )
        )

        return [
            embedding.values
            for embedding in response.embeddings
        ]

    def embed_query(self, text):

        response = client.models.embed_content(
            model=EMBEDDING_MODEL,
            contents=text,
            config=types.EmbedContentConfig(
                task_type="RETRIEVAL_QUERY"
            )
        )

        return response.embeddings[0].values


embeddings = GeminiEmbeddings()


# ----------------------------------
# 4. LOAD PDF
# ----------------------------------

def load_pdf():

    if not PDF_PATH.exists():
        raise FileNotFoundError(
            f"PDF file nahi mili: {PDF_PATH}"
        )

    loader = PyPDFLoader(str(PDF_PATH))

    documents = loader.load()

    print("PDF successfully loaded!")
    print("Total pages:", len(documents))

    return documents


# ----------------------------------
# 5. SPLIT PDF INTO CHUNKS
# ----------------------------------

def split_documents(documents):

    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=150
    )

    chunks = text_splitter.split_documents(documents)

    print("Total chunks created:", len(chunks))

    return chunks


# ----------------------------------
# 6. CREATE VECTOR DATABASE
# ----------------------------------

def create_vector_database():

    documents = load_pdf()

    chunks = split_documents(documents)

    vector_store = Chroma.from_documents(
        documents=chunks,
        embedding=embeddings,
        collection_name=COLLECTION_NAME,
        persist_directory=str(DB_PATH)
    )

    print("Vector database created successfully!")

    return vector_store


# ----------------------------------
# 7. GET VECTOR DATABASE
# ----------------------------------

def get_vector_store():

    vector_store = Chroma(
        collection_name=COLLECTION_NAME,
        embedding_function=embeddings,
        persist_directory=str(DB_PATH)
    )

    if vector_store._collection.count() == 0:

        print("Vector database empty. Creating database...")

        vector_store = create_vector_database()

    else:

        print("Existing Chroma database loaded!")

    return vector_store


# ----------------------------------
# 8. SEARCH RELEVANT PDF CONTENT
# ----------------------------------

def search_documents(question):

    vector_store = get_vector_store()

    results = vector_store.similarity_search(
        question,
        k=3
    )

    return results


# ----------------------------------
# 9. ASK GEMINI USING RAG
# ----------------------------------

def ask_question(question):

    results = search_documents(question)

    if not results:
        return {
            "answer": "PDF mein relevant information nahi mili.",
            "sources": []
        }

    context = ""

    sources = []

    for result in results:

        page_number = int(
            result.metadata.get("page", 0)
        ) + 1

        context += (
            f"\n[Page {page_number}]\n"
            f"{result.page_content}\n"
        )

        if page_number not in sources:
            sources.append(page_number)

    prompt = f"""
You are a helpful AI assistant for TOPS Technologies.

Answer the user's question using the provided PDF context.

Rules:
1. Give answers based on the provided context for general company, course curriculum, placement, and institute questions.
2. Do not invent information.
3. If the user is inquiring about their personal payment, fee submission, or admission registration (such as "maine payment kar diya hai", "I have paid", "check my payment", "my registration status"):
   Do NOT simply say the information is not in the document. Instead, politely explain that individual payment and admission records are managed securely in the TOPS admissions database, and advise them to provide their registered email address or Registration ID, or visit the admissions desk to check their verified payment status.
4. If the answer for a general company query is genuinely not available in the context, clearly say that the information is not available in the provided document.
5. Answer in simple, friendly and helpful language (English or Hinglish as asked by the student).

PDF CONTEXT:

{context}

USER QUESTION:

{question}

ANSWER:
"""

    print("Sending question to Gemini...")

    response = client.interactions.create(
        model=GEMINI_MODEL,
        input=prompt
    )

    answer = response.output_text

    return {
        "answer": answer,
        "sources": sources
    }


# ----------------------------------
# 10. TEST RAG
# ----------------------------------

if __name__ == "__main__":

    print("\nTOPS Technologies RAG Chatbot")
    print("--------------------------------")

    question = input("\nEnter your question: ")

    try:

        result = ask_question(question)

        print("\nChatbot Answer:")
        print(result["answer"])

        print("\nSource Pages:")
        print(result["sources"])

    except Exception as e:

        print("\nError occurred:")
        print(repr(e))
