
import os
import stripe
from dotenv import load_dotenv

load_dotenv()

STRIPE_SECRET_KEY = os.getenv("STRIPE_SECRET_KEY")

if not STRIPE_SECRET_KEY:
    raise ValueError("Stripe Secret Key missing in .env")

stripe.api_key = STRIPE_SECRET_KEY

print("Stripe configuration loaded successfully!")
