from datetime import datetime, timedelta, timezone
import uuid
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def _suffix() -> str:
    return uuid.uuid4().hex[:8]


def _register_and_login(role: str, suffix: str, tag: str) -> str:
    password = "TestPassword123!"
    email = f"{tag}_{role}_{suffix}@example.com"
    username = f"{tag}_{role}_{suffix}"

    payload = {
        "username": username,
        "email": email,
        "password": password,
        "role": role,
    }
    if role == "auctioneer":
        payload.update(
            {
                "bank_name": "HDFC Bank",
                "ifsc_code": "HDFC0000123",
                "account_holder_name": f"Auctioneer {suffix}",
            }
        )

    reg = client.post("/auth/register", json=payload)
    assert reg.status_code in (200, 201), reg.json()

    login = client.post(
        "/auth/login",
        json={"email": email, "password": password},
    )
    assert login.status_code == 200, login.json()
    return login.json()["access_token"]


def test_unauthenticated_bid_rejected():
    res = client.post("/bids/", json={"auction_id": 1, "bid_amount": 500.0})
    assert res.status_code in (401, 403), res.json()


def test_commission_flow_after_closed_auction():
    suffix = _suffix()
    auctioneer_token = _register_and_login("auctioneer", suffix, "auc")
    bidder_token = _register_and_login("bidder", suffix, "bid")

    auc_headers = {"Authorization": f"Bearer {auctioneer_token}"}
    bid_headers = {"Authorization": f"Bearer {bidder_token}"}

    now = datetime.now(timezone.utc)
    create_res = client.post(
        "/auctions/",
        json={
            "title": f"Collector Watch {suffix}",
            "description": "Mechanical watch in working order",
            "starting_price": 2000.0,
            "auction_start_time": (now - timedelta(minutes=1)).isoformat(),
            "auction_end_time": (now + timedelta(days=1)).isoformat(),
        },
        headers=auc_headers,
    )
    created = create_res.json()
    assert create_res.status_code in (200, 201), created
    auction_id = (
        created.get("id")
        or created.get("auction_id")
        or (created.get("auction") or {}).get("id")
        or (created.get("data") or {}).get("id")
    )
    assert auction_id is not None, created

    bid_res = client.post(
        "/bids/",
        json={"auction_id": auction_id, "bid_amount": 2500.0},
        headers=bid_headers,
    )
    assert bid_res.status_code in (200, 201), bid_res.json()

    close_res = client.patch(f"/auctions/{auction_id}/close", headers=auc_headers)
    assert close_res.status_code == 200, close_res.json()

    comm_res = client.post(
        "/submit-commission",
        json={"auction_id": auction_id},
        headers=auc_headers,
    )
    assert comm_res.status_code in (200, 201), comm_res.json()
    