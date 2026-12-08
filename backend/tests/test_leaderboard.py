import uuid
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_leaderboard_requires_auth():
    response = client.get("/leaderboard/")
    assert response.status_code in (401, 403)


def test_leaderboard_with_valid_token():
    suffix = uuid.uuid4().hex[:8]
    email = f"leaderboard_test_{suffix}@example.com"
    password = "TestPassword123!"

    reg_res = client.post(
        "/auth/register",
        json={
            "username": f"lb_user_{suffix}",
            "email": email,
            "password": password,
            "role": "bidder",
        },
    )
    assert reg_res.status_code in (200, 201)

    login_res = client.post(
        "/auth/login",
        json={"email": email, "password": password},
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]

    res = client.get(
        "/leaderboard/",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 200
    data = res.json()
    assert "top_bidders" in data
    assert "top_auctioneers" not in data