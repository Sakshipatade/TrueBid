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


def test_auction_lifecycle_bidding_and_won_bids():
    suffix = _suffix()
    auctioneer_token = _register_and_login("auctioneer", suffix, "auc")
    bidder_token = _register_and_login("bidder", suffix, "bid")

    auc_headers = {"Authorization": f"Bearer {auctioneer_token}"}
    bid_headers = {"Authorization": f"Bearer {bidder_token}"}

    # 1. Auctioneer creates an auction
# 1. Auctioneer creates an auction
    now = datetime.now(timezone.utc)
    create_res = client.post(
        "/auctions/",
        json={
            "title": f"Vintage Camera {suffix}",
            "description": "Tested film camera in clean condition",
            "starting_price": 1000.0,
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
# 2. Bidder places a valid bid above starting_price
    bid_res = client.post(
        "/bids/",
        json={"auction_id": auction_id, "bid_amount": 1200.0},
        headers=bid_headers,
    )
    assert bid_res.status_code in (200, 201), bid_res.json()

    # 3. Reject lower bid (400)
    low_bid = client.post(
        "/bids/",
        json={"auction_id": auction_id, "bid_amount": 1100.0},
        headers=bid_headers,
    )
    assert low_bid.status_code == 400, low_bid.json()

    # 4. Reject equal / non-increasing bid (400)
    equal_bid = client.post(
        "/bids/",
        json={"auction_id": auction_id, "bid_amount": 1200.0},
        headers=bid_headers,
    )
    assert equal_bid.status_code == 400, equal_bid.json()

    # 5. Auctioneer closes the auction
    close_res = client.patch(
        f"/auctions/{auction_id}/close",
        headers=auc_headers,
    )
    assert close_res.status_code == 200, close_res.json()

    # 6. Bidder sees won auction under /bids/won
    won_res = client.get("/bids/won", headers=bid_headers)
    assert won_res.status_code == 200, won_res.json()
    won_ids = [item.get("id") or item.get("auction_id") for item in won_res.json()]
    assert auction_id in won_ids