import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.api.phenotypes import router as phenotypes_router
from backend.api.diseases import router as diseases_router
from backend.api.nlp import router as nlp_router
from backend.api.screening import router as screening_router
from backend.api.auth import router as auth_router
from backend.api.sessions import router as sessions_router
from backend.api.reports import router as reports_router
from backend.api.companion import router as companion_router

# Configure structured logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("clinexa.main")

app = FastAPI(
    title="CLINEXA API",
    description="An Intelligent AI Framework for Rare Disease Screening and Clinical Reasoning",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Configure CORS for local development and LAN access
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(phenotypes_router)
app.include_router(diseases_router)
app.include_router(nlp_router)
app.include_router(screening_router)
app.include_router(auth_router)
app.include_router(sessions_router)
app.include_router(reports_router)
app.include_router(companion_router)


@app.get("/", tags=["health"])
def root():
    return {
        "project": "CLINEXA",
        "title": "An Intelligent AI Framework for Rare Disease Screening and Clinical Reasoning",
        "version": "1.0.0",
        "status": "RUNNING",
        "disclaimer": "Academic clinical decision-support prototype. NOT a medical diagnostic system."
    }


@app.get("/health", tags=["health"])
@app.get("/api/health", tags=["health"])
@app.get("/api/v1/health", tags=["health"])
def health_check():
    return {
        "status": "HEALTHY",
        "phase": "Phase 2: HPO Integration & Phenotype Normalization",
        "components": {
            "hpo_loader": "READY",
            "phenotype_normalizer": "READY"
        }
    }

