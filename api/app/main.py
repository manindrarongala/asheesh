from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routers import auth, customers, search, sellers_melting

app = FastAPI(
    title="ScrapFlow API",
    description="FastAPI + Pydantic backend for ScrapFlow (PostgreSQL database: ash)",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://scrapflow-pi.vercel.app",
        "https://scrapflow-ia2379ptj-asheesh4.vercel.app",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_origin_regex=r"^(https://.*\.vercel\.app|http://(localhost|127\.0\.0\.1)(:\d+)?)$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api")
app.include_router(customers.router, prefix="/api")
app.include_router(sellers_melting.router, prefix="/api")
app.include_router(search.router, prefix="/api")


@app.get("/")
def root():
    return {
        "app": "ScrapFlow API",
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health")
def health_check():
    return {"status": "ok", "database": "ash"}
