from __future__ import annotations

import base64
import hashlib
import hmac
import os
from datetime import datetime, timezone
from typing import Any

import requests


CALL_RATE_INR_PER_MINUTE = 4

TOP_UP_PLANS = [
    {"id": "starter", "label": "250 Minutes", "minutes": 250, "credits": 1000, "amount_inr": 1000},
    {"id": "growth", "label": "500 Minutes", "minutes": 500, "credits": 2000, "amount_inr": 2000},
    {"id": "scale", "label": "1000 Minutes", "minutes": 1000, "credits": 4000, "amount_inr": 4000},
]


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_billing_settings() -> dict[str, Any]:
    return {
        "currency": "INR",
        "call_rate_inr_per_minute": CALL_RATE_INR_PER_MINUTE,
        "razorpay_configured": bool(os.getenv("RAZORPAY_KEY_ID") and os.getenv("RAZORPAY_KEY_SECRET")),
        "razorpay_key_id": os.getenv("RAZORPAY_KEY_ID", ""),
        "plans": TOP_UP_PLANS,
    }


def get_plan(plan_id: str) -> dict[str, Any]:
    for plan in TOP_UP_PLANS:
        if plan["id"] == plan_id:
            return plan
    raise ValueError("Invalid top-up plan.")


def _razorpay_headers() -> dict[str, str]:
    key_id = os.getenv("RAZORPAY_KEY_ID", "").strip()
    key_secret = os.getenv("RAZORPAY_KEY_SECRET", "").strip()
    if not key_id or not key_secret:
        raise RuntimeError("Razorpay is not configured.")
    token = base64.b64encode(f"{key_id}:{key_secret}".encode("utf-8")).decode("ascii")
    return {"Authorization": f"Basic {token}", "Content-Type": "application/json"}


def create_razorpay_order(plan_id: str, *, customer_phone: str = "", customer_name: str = "") -> dict[str, Any]:
    plan = get_plan(plan_id)
    receipt = f"ckt_{plan_id}_{int(datetime.now(timezone.utc).timestamp())}"
    payload = {
        "amount": int(plan["amount_inr"]) * 100,
        "currency": "INR",
        "receipt": receipt,
        "notes": {
            "plan_id": plan["id"],
            "credits": str(plan["credits"]),
            "customer_phone": customer_phone,
            "customer_name": customer_name,
        },
    }
    response = requests.post(
        "https://api.razorpay.com/v1/orders",
        json=payload,
        headers=_razorpay_headers(),
        timeout=10,
    )
    response.raise_for_status()
    order = response.json()
    return {
        "order": order,
        "plan": plan,
        "key_id": os.getenv("RAZORPAY_KEY_ID", ""),
    }


def verify_razorpay_signature(order_id: str, payment_id: str, signature: str) -> bool:
    secret = os.getenv("RAZORPAY_KEY_SECRET", "").strip()
    if not secret:
        raise RuntimeError("Razorpay is not configured.")
    body = f"{order_id}|{payment_id}".encode("utf-8")
    expected = hmac.new(secret.encode("utf-8"), body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, str(signature or ""))


def apply_credit_purchase(
    *,
    plan_id: str,
    order_id: str,
    payment_id: str,
    customer_phone: str = "",
    customer_name: str = "",
) -> dict[str, Any]:
    plan = get_plan(plan_id)
    try:
        import db

        db.record_credit_transaction(
            amount_credits=int(plan["credits"]),
            kind="top_up",
            description=f"{plan['label']} top-up via Razorpay",
            reference_id=payment_id or order_id,
            customer_phone=customer_phone,
            metadata={
                "plan_id": plan_id,
                "razorpay_order_id": order_id,
                "razorpay_payment_id": payment_id,
                "customer_name": customer_name,
                "created_at": _now_iso(),
            },
        )
        balance = db.get_credit_balance(customer_phone=customer_phone)
    except Exception:
        balance = None
    return {"status": "ok", "plan": plan, "balance": balance}
