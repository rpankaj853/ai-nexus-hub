import os
from pathlib import Path

from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, declarative_base

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:starpankaj@127.0.0.1:5432/nexusdb")

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,   # drop dead connections (Railway restarts/idles them)
    pool_size=5,
    max_overflow=5,
    pool_recycle=1800,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def run_sql_migrations():
    migrations_path = Path(__file__).resolve().parent / "migrations"
    if not migrations_path.exists():
        return

    with engine.begin() as connection:
        connection.execute(
            text(
                """
                CREATE TABLE IF NOT EXISTS schema_migrations (
                    version VARCHAR PRIMARY KEY
                )
                """
            )
        )

        applied_versions = {
            row[0]
            for row in connection.execute(
                text("SELECT version FROM schema_migrations")
            )
        }

    for migration_file in sorted(migrations_path.glob("*.sql")):
        version = migration_file.name
        if version in applied_versions:
            continue

        with engine.begin() as connection:
            connection.exec_driver_sql(migration_file.read_text())
            connection.execute(
                text("INSERT INTO schema_migrations (version) VALUES (:version)"),
                {"version": version},
            )
