"""Launch an isolated Lokalens API for Playwright."""
import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

import uvicorn

BACKEND = Path(__file__).resolve().parents[2] / "backend"
sys.path.insert(0, str(BACKEND))
for key in ("GEMINI_API_KEY", "GROQ_API_KEY", "ADMIN_EMAIL", "ADMIN_PASSWORD"):
    os.environ[key] = ""

from app.config import Settings
from app.main import create_app

with TemporaryDirectory(prefix="lokalens-playwright-") as temporary:
    settings = Settings(
        database_path=Path(temporary) / "test.sqlite3",
        seed_demo_data=True,
        admin_email="admin@lokalens.dev",
        admin_password="playwright-only-password",
        enable_demo_admin=True,
        auth_rate_limit=500,
        search_rate_limit=500,
    )
    uvicorn.run(create_app(settings), host="127.0.0.1", port=int(sys.argv[1]), log_level="warning")
