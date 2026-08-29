from unittest.mock import MagicMock, patch
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health_check_success():
    mock_cursor = MagicMock()
    mock_conn = MagicMock()
    with patch("app.core.database.get_db_cursor") as mock_get_db_cursor:
        mock_get_db_cursor.return_value.__enter__.return_value = (mock_cursor, mock_conn)
        response = client.get("/api/health")
        assert response.status_code == 200
        assert response.json() == {"status": "healthy", "database": "connected"}
        mock_cursor.execute.assert_called_once_with("SELECT 1")
        mock_cursor.fetchone.assert_called_once()

def test_health_check_failure_does_not_expose_sensitive_error():
    sensitive_error_message = "Access denied for user 'db_admin'@'10.0.0.5' (using password: YES) - Secret password or host details exposed"
    with patch("app.core.database.get_db_cursor", side_effect=Exception(sensitive_error_message)):
        response = client.get("/api/health")
        assert response.status_code == 503
        data = response.json()
        assert data["status"] == "unhealthy"
        assert data["database"] == "disconnected"
        assert data["error"] == "Database connection error"
        assert sensitive_error_message not in str(data)
