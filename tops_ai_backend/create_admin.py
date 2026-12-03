
from getpass import getpass

from pwdlib import PasswordHash
from sqlalchemy.exc import IntegrityError

import models
from database import SessionLocal


password_hash = PasswordHash.recommended()


def create_admin():
    db = SessionLocal()

    try:
        print("\n===== CREATE ADMIN ACCOUNT =====\n")

        full_name = input("Enter admin full name: ").strip()
        email = input("Enter admin email: ").strip().lower()

        if not full_name or not email:
            print("Name and email are required.")
            return

        # Check whether admin already exists
        existing_admin = (
            db.query(models.Admin)
            .filter(models.Admin.email == email)
            .first()
        )

        if existing_admin:
            print("An admin with this email already exists.")
            return

        password = getpass("Enter admin password: ")
        confirm_password = getpass("Confirm admin password: ")

        if len(password) < 12:
            print("Password must be at least 12 characters.")
            return

        if password != confirm_password:
            print("Passwords do not match.")
            return

        # Securely hash password using Argon2
        hashed_password = password_hash.hash(password)

        admin = models.Admin(
            full_name=full_name,
            email=email,
            password=hashed_password,
            role="admin",
            is_active=True
        )

        db.add(admin)
        db.commit()
        db.refresh(admin)

        print("\nAdmin account created successfully!")
        print("Admin ID:", admin.id)
        print("Admin Name:", admin.full_name)
        print("Admin Email:", admin.email)
        print("Password: Securely hashed and stored.")

    except IntegrityError:
        db.rollback()
        print("This admin email already exists.")

    except Exception as e:
        db.rollback()
        print("Error creating admin:", str(e))

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()
