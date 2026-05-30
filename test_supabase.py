"""Quick test to reproduce the getaddrinfo error."""
from dotenv import load_dotenv
load_dotenv(".env")

import os
import db_backend

url = os.environ.get("SUPABASE_URL", "")
key = os.environ.get("SUPABASE_KEY", "")
print(f"URL: {url}")
print(f"KEY present: {bool(key)}")
print(f"KEY first 20: {key[:20]}...")

sb = db_backend.get_supabase()
print(f"Supabase client: {sb}")

if sb:
    result = db_backend.check_supabase_setup()
    print(f"Status: {result['status']}")
    for k, v in result["tables"].items():
        print(f"  {k}: {v}")
else:
    print("Client is None - cannot check setup")
