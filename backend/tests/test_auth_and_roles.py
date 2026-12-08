import uuid
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def _suffix() -> str:
    return uuid.uuid4().hex[:8]


def test_register_and_login_bidder_and_auctioneer():
    suffix = _suffix()
    password = "TestPassword123!"

    bidder_email = f"bidder_{suffix}@example.com"
    auctioneer_email = f"auctioneer_{suffix}@example.com"

    b_reg = client.post(
        "/auth/register",
        json={
            "username": f"bidder_{suffix}",
            "email": bidder_email,
            "password": password,
            "role": "bidder",
        },
    )
    assert b_reg.status_code in (200, 201)

    a_reg = client.post(
        "/auth/register",
        json={
            "username": f"auctioneer_{suffix}",
            "email": auctioneer_email,
            "password": password,
            "role": "auctioneer",
            "bank_name": "HDFC Bank",
            "ifsc_code": "HDFC0000123",
            "account_holder_name": f"Auctioneer {suffix}",
        },
    )
    assert a_reg.status_code in (200, 201), a_reg.json()

    # Duplicate email should fail with 409
    dup = client.post(
        "/auth/register",
        json={
            "username": f"dup_{suffix}",
            "email": bidder_email,
            "password": password,
            "role": "bidder",
        },
    )
    assert dup.status_code == 409

    # Login checks
    b_login = client.post(
        "/auth/login",
        json={"email": bidder_email, "password": password},
    )
    assert b_login.status_code == 200
    assert "access_token" in b_login.json()

    a_login = client.post(
        "/auth/login",
        json={"email": auctioneer_email, "password": password},
    )
    assert a_login.status_code == 200
    assert "access_token" in a_login.json()
    


def test_bidder_forbidden_from_commission():
    suffix = _suffix()
    password = "TestPassword123!"
    email = f"rbidder_{suffix}@example.com"

    reg = client.post(
        "/auth/register",
        json={
            "username": f"rbidder_{suffix}",
            "email": email,
            "password": password,
            "role": "bidder",
        },
    )
    assert reg.status_code in (200, 201)

    login = client.post(
        "/auth/login",
        json={"email": email, "password": password},
    )
    assert login.status_code == 200
    token = login.json()["access_token"]

    res = client.post(
        "/submit-commission",
        json={"auction_id": 1, "commission_rate": 5.0},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 403