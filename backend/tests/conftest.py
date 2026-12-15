import os
import sys

os.environ["ENVIRONMENT"] = "test"

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

import pytest
from fastapi.testclient import TestClient

from app.core.database import SessionLocal
from app.main import app
from app.services.seed_service import seed_database


@pytest.fixture(scope="session", autouse=True)
def ensure_seeded_db():
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()


@pytest.fixture()
def client():
    with TestClient(app) as test_client:
        yield test_client
