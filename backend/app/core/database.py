import mysql.connector
from mysql.connector import pooling
from contextlib import contextmanager
import logging
from app.core.config import settings

logger = logging.getLogger("uvicorn.error")

_pool: pooling.MySQLConnectionPool = None

def init_db_pool():
    global _pool
    if _pool is None:
        try:
            _pool = pooling.MySQLConnectionPool(
                pool_name="three_two_one_pool",
                pool_size=settings.DB_POOL_SIZE,
                pool_reset_session=True,
                host=settings.DB_HOST,
                port=settings.DB_PORT,
                user=settings.DB_USER,
                password=settings.DB_PASSWORD,
                database=settings.DB_NAME,
                autocommit=False,
                connection_timeout=5
            )
            logger.info("MySQL Connection Pool successfully initialized.")
        except Exception as e:
            logger.error(f"Failed to initialize MySQL Connection Pool: {e}")
            raise e

def get_pool() -> pooling.MySQLConnectionPool:
    global _pool
    if _pool is None:
        init_db_pool()
    return _pool

@contextmanager
def get_db_connection():
    pool = get_pool()
    conn = pool.get_connection()
    try:
        yield conn
    finally:
        if conn.is_connected():
            conn.close()

@contextmanager
def get_db_cursor(dictionary=True):
    with get_db_connection() as conn:
        cursor = conn.cursor(dictionary=dictionary)
        try:
            yield cursor, conn
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            cursor.close()
