
import os
import time
import logging

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google import genai

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("pandu-ai")

load_dotenv()

app = FastAPI(title="PANDU AI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://pandu-1jal271rh-manisha-828.vercel.app",
        "https://pandu-ai-alpha.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise ValueError("Gemini API key not found")

client = genai.Client(api_key=api_key)


class ChatRequest(BaseModel):
    message: str


@app.get("/")
def home():
    return {"message": "Welcome to PANDU AI!"}


@app.post("/chat")
def chat(request: ChatRequest):

    start_time = time.perf_counter()

    for attempt in range(3):
        try:
            gemini_start = time.perf_counter()

            response = client.models.generate_content(
                model="gemini-3.8-flash",
                contents=f"""
You are PANDU AI, an advanced personal AI assistant.
Your name is Pandu.

Personality:
- Friendly, intelligent, and conversational.
- Explain difficult concepts in simple language.
- Be supportive and helpful.
- Understand casual conversations.
- Give accurate and useful answers.

Rules:
- Never introduce yourself as Gemini.
- Never claim to be created by Google.
- Always identify yourself as Pandu when asked.
- Answer according to the user's question.
- Use headings and bullet points when useful.
- Avoid unnecessarily long answers.
- If you don't know something, be honest.

User message: {request.message}
"""
            )

            gemini_time = time.perf_counter() - gemini_start
            total_time = time.perf_counter() - start_time

            logger.info(
                "GEMINI_TIME=%.2fs TOTAL_TIME=%.2fs ATTEMPT=%s",
                gemini_time,
                total_time,
                attempt + 1
            )

            return {"reply": response.text}

        except Exception as e:
            error = str(e)

            logger.exception("Gemini request failed")

            if (
                ("503" in error or "UNAVAILABLE" in error)
                and attempt < 2
            ):
                time.sleep(2 ** (attempt + 1))
                continue

            if "503" in error or "UNAVAILABLE" in error:
                raise HTTPException(
                    status_code=503,
                    detail="Pandu is temporarily busy. Please try again."
                )

            raise HTTPException(
                status_code=500,
                detail="Pandu could not process your request."
            )
