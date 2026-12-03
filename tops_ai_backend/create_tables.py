from database import engine, Base
import models

# Create database tables
Base.metadata.create_all(bind=engine)

print("Database tables created successfully!")