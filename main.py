from fastapi import FastAPI, Form, Response
from twilio.twiml.messaging_response import MessagingResponse
from app.database import init_db
from app.bot import handle_message
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="FinBot")


@app.on_event("startup")
def startup():
    init_db()


@app.post("/webhook")
async def webhook(From: str = Form(...), Body: str = Form(...)):
    reply = handle_message(phone=From, body=Body)
    resp = MessagingResponse()
    resp.message(reply)
    return Response(content=str(resp), media_type="application/xml")


@app.get("/")
def root():
    return {"status": "FinBot online"}
