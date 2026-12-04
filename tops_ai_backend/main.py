from fastapi import FastAPI, HTTPException, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, Literal
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
import os
import hashlib
import secrets

import stripe
from dotenv import load_dotenv
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

import models
from database import get_db
from admin_auth import router as admin_auth_router, get_current_admin
from agent.graph import ask_agent
from rag import ask_question


# =====================================
# ENVIRONMENT CONFIGURATION
# =====================================

load_dotenv()

STRIPE_SECRET_KEY = os.getenv("STRIPE_SECRET_KEY")
STRIPE_WEBHOOK_SECRET = os.getenv("STRIPE_WEBHOOK_SECRET")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000").rstrip("/")

if STRIPE_SECRET_KEY:
    stripe.api_key = STRIPE_SECRET_KEY


# =====================================
# FASTAPI APP
# =====================================

app = FastAPI(
    title="Tops AI Backend",
    description="Student, Course, Course Module, Registration, Payment and RAG Chatbot APIs",
    version="5.0"
)
# CORS Configuration

CORS_ORIGINS = [
    origin.strip().rstrip("/")
    for origin in os.getenv("CORS_ORIGINS", "").split(",")
    if origin.strip()
]

# Local development URLs
CORS_ORIGINS.extend([
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3001",
    "http://localhost:5173",
    "http://127.0.0.1:5173"
])

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(admin_auth_router)


# =====================================
# HELPER FUNCTIONS
# =====================================

def _pagination(page: int, page_size: int):
    if page < 1 or page_size < 1 or page_size > 100:
        raise HTTPException(
            status_code=400,
            detail="page must be >= 1 and page_size must be 1..100"
        )
    return (page - 1) * page_size


def hash_password(password: str):
    salt = secrets.token_hex(16)
    hashed = hashlib.pbkdf2_hmac(
        "sha256", password.encode(), salt.encode(), 100000
    ).hex()
    return salt + ":" + hashed


def _student_dict(s):
    return {
        "id": s.id,
        "full_name": s.full_name,
        "email": s.email,
        "phone": s.phone
    }


def _registration_dict(r):
    return {
        "id": r.id,
        "student_id": r.student_id,
        "student_name": r.student.full_name,
        "student_email": r.student.email,
        "student_phone": r.student.phone,
        "course_id": r.course_id,
        "course_name": r.course.name,
        "registration_date": r.registration_date,
        "status": r.status
    }


def _payment_dict(p):
    r = p.registration
    s = r.student if r else None
    c = r.course if r else None

    return {
        "payment_id": p.id,
        "registration_id": p.registration_id,
        "student": {
            "student_id": s.id if s else None,
            "full_name": s.full_name if s else None,
            "email": s.email if s else None,
            "phone": s.phone if s else None
        },
        "course": {
            "course_id": c.id if c else None,
            "course_name": c.name if c else None
        },
        "amount_paise": p.amount,
        "amount_inr": round(p.amount / 100, 2),
        "currency": p.currency,
        "status": p.status,
        "stripe_session_id": p.stripe_session_id,
        "payment_intent_id": p.payment_intent_id,
        "created_at": p.created_at,
        "paid_at": p.paid_at
    }


# =====================================
# HOME
# =====================================

@app.get("/")
def home():
    return {"message": "Welcome to Tops AI Backend"}


# =====================================
# ADMIN DASHBOARD
# =====================================

@app.get("/admin/dashboard")
def admin_dashboard(
    current_admin: models.Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    total_students = db.query(models.Student).count()
    total_courses = db.query(models.Course).count()
    total_registrations = db.query(models.Registration).count()
    total_payments = db.query(models.Payment).count()

    paid_amounts = [
        row[0] for row in db.query(models.Payment.amount).filter(
            models.Payment.status == "paid"
        ).all()
    ]

    return {
        "status": "success",
        "message": "Admin dashboard statistics fetched successfully",
        "data": {
            "total_students": total_students,
            "total_courses": total_courses,
            "total_registrations": total_registrations,
            "total_payments": total_payments,
            "successful_payments": len(paid_amounts),
            "pending_payments": db.query(models.Payment).filter(
                models.Payment.status == "pending"
            ).count(),
            "failed_payments": db.query(models.Payment).filter(
                models.Payment.status == "failed"
            ).count(),
            "expired_payments": db.query(models.Payment).filter(
                models.Payment.status == "expired"
            ).count(),
            "total_revenue_paise": sum(paid_amounts),
            "total_revenue_inr": round(sum(paid_amounts) / 100, 2)
        }
    }


# =====================================
# STUDENT SCHEMAS
# =====================================

class StudentCreate(BaseModel):
    full_name: str
    email: str
    phone: str
    password: str


class StudentUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    password: Optional[str] = None


# =====================================
# STUDENT APIs
# =====================================

@app.post("/students", status_code=201, dependencies=[Depends(get_current_admin)])
def add_student(student_data: StudentCreate, db: Session = Depends(get_db)):
    name = student_data.full_name.strip()
    email = student_data.email.strip().lower()
    phone = student_data.phone.strip()
    password = student_data.password.strip()

    if not name or not email or not phone or not password:
        raise HTTPException(status_code=400, detail="All fields are required")

    if db.query(models.Student).filter(models.Student.email.ilike(email)).first():
        raise HTTPException(status_code=409, detail="Email already registered")

    student = models.Student(
        full_name=name, email=email, phone=phone,
        password=hash_password(password)
    )
    db.add(student)

    try:
        db.commit()
        db.refresh(student)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Student already exists")

    return {"message": "Student registered successfully", "data": _student_dict(student)}


@app.get("/students", dependencies=[Depends(get_current_admin)])
def get_students(db: Session = Depends(get_db)):
    rows = db.query(models.Student).order_by(models.Student.id).all()
    return {"total_students": len(rows), "data": [_student_dict(s) for s in rows]}


@app.get("/students/{student_id}", dependencies=[Depends(get_current_admin)])
def get_student(student_id: int, db: Session = Depends(get_db)):
    s = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Student not found")
    return {"data": _student_dict(s)}


@app.put("/students/{student_id}", dependencies=[Depends(get_current_admin)])
def update_student(student_id: int, student_data: StudentCreate, db: Session = Depends(get_db)):
    s = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Student not found")

    name = student_data.full_name.strip()
    email = student_data.email.strip().lower()
    phone = student_data.phone.strip()
    password = student_data.password.strip()

    if not name or not email or not phone or not password:
        raise HTTPException(status_code=400, detail="All fields are required")

    duplicate = db.query(models.Student).filter(
        models.Student.email.ilike(email), models.Student.id != student_id
    ).first()

    if duplicate:
        raise HTTPException(status_code=409, detail="Email already registered")

    s.full_name = name
    s.email = email
    s.phone = phone
    s.password = hash_password(password)

    try:
        db.commit()
        db.refresh(s)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Student update failed")

    return {"message": "Student updated successfully", "id": s.id}


@app.patch("/students/{student_id}", dependencies=[Depends(get_current_admin)])
def partial_update_student(student_id: int, student_data: StudentUpdate, db: Session = Depends(get_db)):
    s = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Student not found")

    data = student_data.model_dump(exclude_unset=True, exclude_none=True)
    if not data:
        raise HTTPException(status_code=400, detail="No update data provided")

    if "full_name" in data:
        data["full_name"] = data["full_name"].strip()
        if not data["full_name"]:
            raise HTTPException(status_code=400, detail="Name cannot be empty")

    if "email" in data:
        data["email"] = data["email"].strip().lower()
        if not data["email"]:
            raise HTTPException(status_code=400, detail="Email cannot be empty")
        duplicate = db.query(models.Student).filter(
            models.Student.email.ilike(data["email"]), models.Student.id != student_id
        ).first()
        if duplicate:
            raise HTTPException(status_code=409, detail="Email already registered")

    if "phone" in data:
        data["phone"] = data["phone"].strip()
        if not data["phone"]:
            raise HTTPException(status_code=400, detail="Phone cannot be empty")

    if "password" in data:
        if not data["password"].strip():
            raise HTTPException(status_code=400, detail="Password cannot be empty")
        data["password"] = hash_password(data["password"])

    for key, value in data.items():
        setattr(s, key, value)

    try:
        db.commit()
        db.refresh(s)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Student update failed")

    return {"message": "Student partially updated successfully", "id": s.id}


@app.delete("/students/{student_id}", dependencies=[Depends(get_current_admin)])
def delete_student(student_id: int, db: Session = Depends(get_db)):
    s = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Student not found")

    if s.registrations:
        raise HTTPException(
            status_code=409,
            detail="Student has registration history. Deletion is blocked to preserve records."
        )

    db.delete(s)
    db.commit()
    return {"message": "Student deleted successfully"}


# =====================================
# COURSE SCHEMAS
# =====================================

class CourseCreate(BaseModel):
    name: str
    category: str
    duration: str
    price: float = Field(ge=0)


class CoursePatch(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    duration: Optional[str] = None
    price: Optional[float] = Field(default=None, ge=0)


# =====================================
# COURSE APIs
# =====================================

@app.get("/courses")
def get_courses(db: Session = Depends(get_db)):
    rows = db.query(models.Course).filter(
        models.Course.is_active == True
    ).order_by(models.Course.id).all()
    return {
        "status": "success",
        "total_courses": len(rows),
        "data": [{"id": c.id, "name": c.name, "category": c.category} for c in rows]
    }


@app.get("/courses/categories")
def get_categories(db: Session = Depends(get_db)):
    rows = db.query(models.Course.category).distinct().all()
    return {"categories": sorted([r[0] for r in rows if r[0]])}


@app.get("/courses/{course_id}")
def get_course(course_id: int, db: Session = Depends(get_db)):
    c = db.query(models.Course).filter(models.Course.id == course_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Course not found")
    return {
        "status": "success",
        "data": {
            "id": c.id, "name": c.name, "category": c.category,
            "duration": c.duration, "fees": c.price,
            "modules": [{"id": m.id, "module_name": m.module_name} for m in c.modules]
        }
    }


@app.post("/courses", status_code=201, dependencies=[Depends(get_current_admin)])
def add_course(course_data: CourseCreate, db: Session = Depends(get_db)):
    name, category, duration = (
        course_data.name.strip(), course_data.category.strip(), course_data.duration.strip()
    )
    if not name or not category or not duration:
        raise HTTPException(status_code=400, detail="All course fields are required")

    c = models.Course(name=name, category=category, duration=duration, price=course_data.price)
    db.add(c)
    db.commit()
    db.refresh(c)
    return {"message": "Course added successfully", "data": {
        "id": c.id, "name": c.name, "category": c.category,
        "duration": c.duration, "fees": c.price
    }}


@app.put("/courses/{course_id}", dependencies=[Depends(get_current_admin)])
def update_course(course_id: int, course_data: CourseCreate, db: Session = Depends(get_db)):
    c = db.query(models.Course).filter(models.Course.id == course_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Course not found")

    name, category, duration = (
        course_data.name.strip(), course_data.category.strip(), course_data.duration.strip()
    )
    if not name or not category or not duration:
        raise HTTPException(status_code=400, detail="All course fields are required")

    c.name, c.category, c.duration, c.price = name, category, duration, course_data.price
    db.commit()
    db.refresh(c)
    return {"message": "Course updated successfully", "id": c.id}


@app.patch("/courses/{course_id}", dependencies=[Depends(get_current_admin)])
def partial_update_course(course_id: int, course_data: CoursePatch, db: Session = Depends(get_db)):
    c = db.query(models.Course).filter(models.Course.id == course_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Course not found")

    data = course_data.model_dump(exclude_unset=True, exclude_none=True)
    if not data:
        raise HTTPException(status_code=400, detail="No update data provided")

    for field in ("name", "category", "duration"):
        if field in data:
            data[field] = data[field].strip()
            if not data[field]:
                raise HTTPException(status_code=400, detail=f"{field} cannot be empty")

    for key, value in data.items():
        setattr(c, key, value)

    db.commit()
    db.refresh(c)
    return {"message": "Course partially updated successfully", "id": c.id}


@app.delete("/courses/{course_id}", dependencies=[Depends(get_current_admin)])
def delete_course(course_id: int, db: Session = Depends(get_db)):
    c = db.query(models.Course).filter(models.Course.id == course_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Course not found")
    c.is_active = False
    db.commit()
    return {"message": "Course archived (deactivated) successfully"}


# =====================================
# COURSE MODULE SCHEMAS
# =====================================

class CourseModuleCreate(BaseModel):
    module_name: str


class CourseModuleUpdate(BaseModel):
    module_name: Optional[str] = None


# =====================================
# COURSE MODULE APIs
# =====================================

@app.post("/courses/{course_id}/modules", status_code=201, dependencies=[Depends(get_current_admin)])
def add_course_module(course_id: int, module_data: CourseModuleCreate, db: Session = Depends(get_db)):
    c = db.query(models.Course).filter(models.Course.id == course_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Course not found")

    name = module_data.module_name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Module name cannot be empty")

    duplicate = db.query(models.CourseModule).filter(
        models.CourseModule.course_id == course_id,
        models.CourseModule.module_name == name
    ).first()
    if duplicate:
        raise HTTPException(status_code=409, detail="Module already exists in this course")

    m = models.CourseModule(course_id=course_id, module_name=name)
    db.add(m)
    try:
        db.commit()
        db.refresh(m)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Could not add duplicate module")

    return {"message": "Course module added successfully", "data": {
        "id": m.id, "course_id": m.course_id, "module_name": m.module_name
    }}


@app.get("/courses/{course_id}/modules")
def get_course_modules(course_id: int, db: Session = Depends(get_db)):
    c = db.query(models.Course).filter(models.Course.id == course_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Course not found")

    rows = db.query(models.CourseModule).filter(
        models.CourseModule.course_id == course_id
    ).order_by(models.CourseModule.id).all()
    return {"course_id": course_id, "total_modules": len(rows),
            "data": [{"id": m.id, "module_name": m.module_name} for m in rows]}


@app.put("/modules/{module_id}", dependencies=[Depends(get_current_admin)])
def update_course_module(module_id: int, module_data: CourseModuleCreate, db: Session = Depends(get_db)):
    m = db.query(models.CourseModule).filter(models.CourseModule.id == module_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Module not found")

    name = module_data.module_name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Module name cannot be empty")

    duplicate = db.query(models.CourseModule).filter(
        models.CourseModule.course_id == m.course_id,
        models.CourseModule.module_name == name,
        models.CourseModule.id != module_id
    ).first()
    if duplicate:
        raise HTTPException(status_code=409, detail="Module already exists in this course")

    m.module_name = name
    db.commit()
    db.refresh(m)
    return {"message": "Module updated successfully", "id": m.id}


@app.patch("/modules/{module_id}", dependencies=[Depends(get_current_admin)])
def partial_update_course_module(module_id: int, module_data: CourseModuleUpdate, db: Session = Depends(get_db)):
    m = db.query(models.CourseModule).filter(models.CourseModule.id == module_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Module not found")

    data = module_data.model_dump(exclude_unset=True, exclude_none=True)
    if not data:
        raise HTTPException(status_code=400, detail="No update data provided")

    name = data.get("module_name", "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Module name cannot be empty")

    duplicate = db.query(models.CourseModule).filter(
        models.CourseModule.course_id == m.course_id,
        models.CourseModule.module_name == name,
        models.CourseModule.id != module_id
    ).first()
    if duplicate:
        raise HTTPException(status_code=409, detail="Module already exists in this course")

    m.module_name = name
    db.commit()
    db.refresh(m)
    return {"message": "Module partially updated successfully", "id": m.id}


@app.delete("/modules/{module_id}", dependencies=[Depends(get_current_admin)])
def delete_course_module(module_id: int, db: Session = Depends(get_db)):
    m = db.query(models.CourseModule).filter(models.CourseModule.id == module_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Module not found")
    db.delete(m)
    db.commit()
    return {"message": "Course module deleted successfully"}


# =====================================
# REGISTRATION SCHEMAS
# =====================================

class RegistrationCreate(BaseModel):
    student_id: int = Field(gt=0)
    course_id: int = Field(gt=0)


class RegistrationUpdate(BaseModel):
    student_id: Optional[int] = Field(default=None, gt=0)
    course_id: Optional[int] = Field(default=None, gt=0)
    status: Optional[str] = None


class RegistrationStatusUpdate(BaseModel):
    status: str


class ChatbotRegistrationCreate(BaseModel):
    full_name: str = Field(min_length=1, max_length=150)
    email: str = Field(min_length=3, max_length=150)
    phone: str = Field(min_length=1, max_length=15)
    course_id: int = Field(gt=0)


# =====================================
# REGISTRATION APIs
# =====================================

@app.post("/registrations", status_code=201, dependencies=[Depends(get_current_admin)])
def create_registration(registration_data: RegistrationCreate, db: Session = Depends(get_db)):
    student = db.query(models.Student).filter(
        models.Student.id == registration_data.student_id
    ).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    course = db.query(models.Course).filter(
        models.Course.id == registration_data.course_id
    ).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    duplicate = db.query(models.Registration).filter(
        models.Registration.student_id == registration_data.student_id,
        models.Registration.course_id == registration_data.course_id
    ).first()
    if duplicate:
        raise HTTPException(status_code=409, detail="Student is already registered in this course")

    r = models.Registration(
        student_id=registration_data.student_id,
        course_id=registration_data.course_id,
        status="registered"
    )
    db.add(r)
    try:
        db.commit()
        db.refresh(r)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Registration already exists or referenced record is invalid")

    return {"message": "Student registered in course successfully", "data": {
        "id": r.id, "student_id": r.student_id, "course_id": r.course_id,
        "registration_date": r.registration_date, "status": r.status
    }}


@app.get("/registrations", dependencies=[Depends(get_current_admin)])
def get_registrations(db: Session = Depends(get_db)):
    rows = db.query(models.Registration).order_by(models.Registration.id).all()
    return {"total_registrations": len(rows), "data": [_registration_dict(r) for r in rows]}


@app.get("/registrations/{registration_id}", dependencies=[Depends(get_current_admin)])
def get_registration(registration_id: int, db: Session = Depends(get_db)):
    r = db.query(models.Registration).filter(models.Registration.id == registration_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Registration not found")
    return {"data": _registration_dict(r)}


@app.put("/registrations/{registration_id}", dependencies=[Depends(get_current_admin)])
def update_registration(registration_id: int, registration_data: RegistrationCreate, db: Session = Depends(get_db)):
    r = db.query(models.Registration).filter(models.Registration.id == registration_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Registration not found")

    if not db.query(models.Student).filter(models.Student.id == registration_data.student_id).first():
        raise HTTPException(status_code=404, detail="Student not found")
    if not db.query(models.Course).filter(models.Course.id == registration_data.course_id).first():
        raise HTTPException(status_code=404, detail="Course not found")

    duplicate = db.query(models.Registration).filter(
        models.Registration.student_id == registration_data.student_id,
        models.Registration.course_id == registration_data.course_id,
        models.Registration.id != registration_id
    ).first()
    if duplicate:
        raise HTTPException(status_code=409, detail="Student is already registered in this course")

    r.student_id = registration_data.student_id
    r.course_id = registration_data.course_id
    db.commit()
    db.refresh(r)
    return {"message": "Registration updated successfully", "id": r.id}


@app.patch("/registrations/{registration_id}", dependencies=[Depends(get_current_admin)])
def partial_update_registration(registration_id: int, registration_data: RegistrationUpdate, db: Session = Depends(get_db)):
    r = db.query(models.Registration).filter(models.Registration.id == registration_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Registration not found")

    data = registration_data.model_dump(exclude_unset=True, exclude_none=True)
    if not data:
        raise HTTPException(status_code=400, detail="No update data provided")

    new_student_id = data.get("student_id", r.student_id)
    new_course_id = data.get("course_id", r.course_id)

    if "student_id" in data and not db.query(models.Student).filter(models.Student.id == new_student_id).first():
        raise HTTPException(status_code=404, detail="Student not found")
    if "course_id" in data and not db.query(models.Course).filter(models.Course.id == new_course_id).first():
        raise HTTPException(status_code=404, detail="Course not found")

    if "student_id" in data or "course_id" in data:
        duplicate = db.query(models.Registration).filter(
            models.Registration.student_id == new_student_id,
            models.Registration.course_id == new_course_id,
            models.Registration.id != registration_id
        ).first()
        if duplicate:
            raise HTTPException(status_code=409, detail="Student is already registered in this course")

    if "status" in data:
        status = data["status"].strip().lower()
        if not status:
            raise HTTPException(status_code=400, detail="Status cannot be empty")
        r.status = status

    if "student_id" in data:
        r.student_id = new_student_id
    if "course_id" in data:
        r.course_id = new_course_id

    db.commit()
    db.refresh(r)
    return {"message": "Registration partially updated successfully", "id": r.id}


@app.delete("/registrations/{registration_id}", dependencies=[Depends(get_current_admin)])
def delete_registration(registration_id: int, db: Session = Depends(get_db)):
    r = db.query(models.Registration).filter(models.Registration.id == registration_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Registration not found")

    if r.payments:
        raise HTTPException(status_code=409, detail="Registration has payment history. Deletion is blocked to preserve records.")

    db.delete(r)
    db.commit()
    return {"message": "Registration deleted successfully"}


# =====================================
# CHATBOT REGISTRATION INTEREST
# =====================================

@app.post("/chatbot/register-interest", status_code=201)
def chatbot_register_interest(registration_data: ChatbotRegistrationCreate, db: Session = Depends(get_db)):
    name = registration_data.full_name.strip()
    email = registration_data.email.strip().lower()
    phone = registration_data.phone.strip()

    if not name or not email or not phone:
        raise HTTPException(status_code=400, detail="Name, email and phone are required")

    try:
        course = db.query(models.Course).filter(
            models.Course.id == registration_data.course_id,
            models.Course.is_active == True
        ).first()
        if not course:
            raise HTTPException(status_code=404, detail="Course not found or inactive")

        student = db.query(models.Student).filter(
            models.Student.email.ilike(email)
        ).first()

        if not student:
            student = models.Student(
                full_name=name, email=email, phone=phone, password=None
            )
            db.add(student)
            db.flush()
        else:
            student.full_name = name
            student.phone = phone
            student.email = email

        existing = db.query(models.Registration).filter(
            models.Registration.student_id == student.id,
            models.Registration.course_id == course.id
        ).first()

        if existing:
            if existing.status == "paid" or db.query(models.Payment).filter(
                models.Payment.registration_id == existing.id,
                models.Payment.status == "paid"
            ).first():
                raise HTTPException(status_code=409, detail="This student has already paid for this course")

            existing.status = "pending_payment"
            db.commit()
            db.refresh(existing)

            return {
                "message": "Existing course registration retrieved successfully",
                "data": {
                    "student_id": student.id,
                    "student_name": student.full_name,
                    "email": student.email,
                    "phone": student.phone,
                    "course_id": course.id,
                    "course_name": course.name,
                    "registration_id": existing.id,
                    "registration_date": existing.registration_date,
                    "status": existing.status,
                    "existing_registration": True
                }
            }

        r = models.Registration(
            student_id=student.id,
            course_id=course.id,
            status="pending_payment"
        )
        db.add(r)
        db.commit()
        db.refresh(r)

        return {
            "message": "Course interest registered successfully",
            "data": {
                "student_id": student.id,
                "student_name": student.full_name,
                "email": student.email,
                "phone": student.phone,
                "course_id": course.id,
                "course_name": course.name,
                "registration_id": r.id,
                "registration_date": r.registration_date,
                "status": r.status,
                "existing_registration": False
            }
        }

    except HTTPException:
        db.rollback()
        raise
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Duplicate student or registration detected")
    except Exception as exc:
        db.rollback()
        print("Registration Error:", repr(exc))
        raise HTTPException(status_code=500, detail="Could not register course interest")


# =====================================
# CHAT SCHEMAS
# =====================================

class ChatHistoryMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    conversation_history: list[ChatHistoryMessage] = Field(default_factory=list, max_length=20)


# =====================================
# RAG CHAT API
# =====================================

@app.post("/chat")
def chat_with_bot(chat_data: ChatRequest):
    question = chat_data.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question cannot be empty")

    try:
        result = ask_question(question)
        return {
            "status": "success",
            "question": question,
            "answer": result["answer"],
            "source_pages": result["sources"]
        }
    except Exception as exc:
        print("Chatbot Error:", repr(exc))
        raise HTTPException(status_code=503, detail="Chatbot is temporarily unavailable. Please try again shortly.")


# =====================================
# AI AGENT CHAT API
# =====================================

@app.post("/agent/chat")
async def agent_chat(chat_data: ChatRequest):
    question = chat_data.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question cannot be empty")

    try:
        history = [m.model_dump() for m in chat_data.conversation_history]
        answer = await ask_agent(question, conversation_history=history)
        return {"status": "success", "question": question, "answer": answer}
    except Exception as exc:
        print("Agent Error:", repr(exc))
        raise HTTPException(status_code=503, detail="AI Agent is temporarily unavailable. Please try again shortly.")


# =====================================
# ADMIN PAYMENT APIs
# =====================================

@app.get("/admin/payments", dependencies=[Depends(get_current_admin)])
def get_admin_payments(status: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(models.Payment).order_by(models.Payment.id.desc())

    if status:
        status = status.strip().lower()
        if status not in {"paid", "pending", "failed", "expired"}:
            raise HTTPException(status_code=400, detail="Status must be paid, pending, failed or expired")
        q = q.filter(models.Payment.status == status)

    rows = q.all()
    return {"status": "success", "total_payments": len(rows), "filter_status": status,
            "data": [_payment_dict(p) for p in rows]}


@app.get("/admin/payments/search", dependencies=[Depends(get_current_admin)])
def admin_payments_search(search: Optional[str] = None, status: Optional[str] = None,
                          page: int = 1, page_size: int = 20, db: Session = Depends(get_db)):
    offset = _pagination(page, page_size)
    q = db.query(models.Payment).join(models.Registration).join(models.Student).join(models.Course)

    if status:
        status = status.strip().lower()
        if status not in {"paid", "pending", "failed", "expired"}:
            raise HTTPException(status_code=400, detail="Invalid payment status")
        q = q.filter(models.Payment.status == status)

    if search and search.strip():
        term = f"%{search.strip()}%"
        q = q.filter(
            models.Student.full_name.ilike(term)
            | models.Student.email.ilike(term)
            | models.Course.name.ilike(term)
            | models.Payment.stripe_session_id.ilike(term)
        )

    total = q.count()
    rows = q.order_by(models.Payment.id.desc()).offset(offset).limit(page_size).all()
    return {"total": total, "page": page, "page_size": page_size, "data": [{
        "payment_id": p.id,
        "registration_id": p.registration_id,
        "student_name": p.registration.student.full_name,
        "student_email": p.registration.student.email,
        "course_name": p.registration.course.name,
        "amount_paise": p.amount,
        "amount_inr": round(p.amount / 100, 2),
        "currency": p.currency,
        "status": p.status,
        "created_at": p.created_at,
        "paid_at": p.paid_at
    } for p in rows]}


@app.get("/admin/payments/{payment_id}", dependencies=[Depends(get_current_admin)])
def get_admin_payment_details(payment_id: int, db: Session = Depends(get_db)):
    p = db.query(models.Payment).filter(models.Payment.id == payment_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Payment not found")
    return {"status": "success", "data": _payment_dict(p)}


# =====================================
# STRIPE CHECKOUT
# =====================================

class CreateCheckoutSessionRequest(BaseModel):
    registration_id: int = Field(gt=0)


@app.post("/payments/create-checkout-session")
def create_checkout_session(payment_data: CreateCheckoutSessionRequest, db: Session = Depends(get_db)):
    if not STRIPE_SECRET_KEY:
        raise HTTPException(status_code=500, detail="Stripe Secret Key is not configured")

    registration = db.query(models.Registration).filter(
        models.Registration.id == payment_data.registration_id
    ).first()
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")

    if registration.status == "paid" or db.query(models.Payment).filter(
        models.Payment.registration_id == registration.id,
        models.Payment.status == "paid"
    ).first():
        raise HTTPException(status_code=409, detail="This registration has already been paid")

    course = db.query(models.Course).filter(models.Course.id == registration.course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    try:
        amount_paise = int((Decimal(str(course.price)) * Decimal("100")).quantize(Decimal("1")))
    except (InvalidOperation, TypeError, ValueError):
        raise HTTPException(status_code=400, detail="Invalid course price")

    if amount_paise <= 0:
        raise HTTPException(status_code=400, detail="Course price must be greater than zero")

    # Reuse an open pending session only if amount and currency match
    pending_payments = db.query(models.Payment).filter(
        models.Payment.registration_id == registration.id,
        models.Payment.status == "pending"
    ).order_by(models.Payment.id.desc()).all()

    for old_payment in pending_payments:
        try:
            old_session = stripe.checkout.Session.retrieve(old_payment.stripe_session_id)

            if old_session.status == "open":
                if (
                    old_payment.amount == amount_paise
                    and old_payment.currency.lower() == "inr"
                    and old_session.amount_total == amount_paise
                ):
                    return {
                        "message": "Existing Stripe Checkout session reused",
                        "payment_id": old_payment.id,
                        "registration_id": registration.id,
                        "course_name": course.name,
                        "amount_paise": old_payment.amount,
                        "currency": old_payment.currency,
                        "payment_status": old_payment.status,
                        "session_id": old_session.id,
                        "checkout_url": old_session.url
                    }

                # Expire an outdated open session before creating a new one
                try:
                    stripe.checkout.Session.expire(old_session.id)
                except stripe.StripeError as expire_error:
                    print("Session Expire Error:", repr(expire_error))

                old_payment.status = "expired"

            elif old_session.status == "expired":
                old_payment.status = "expired"

        except stripe.StripeError as retrieval_error:
            print("Old Session Retrieval Error:", repr(retrieval_error))

    try:
        checkout_session = stripe.checkout.Session.create(
            mode="payment",
            line_items=[{
                "price_data": {
                    "currency": "inr",
                    "product_data": {"name": course.name},
                    "unit_amount": amount_paise
                },
                "quantity": 1
            }],
            client_reference_id=str(registration.id),
            metadata={
                "registration_id": str(registration.id),
                "course_id": str(course.id)
            },
            success_url=f"{FRONTEND_URL}/payment/success?session_id={{CHECKOUT_SESSION_ID}}",
            cancel_url=f"{FRONTEND_URL}/payment/cancel"
        )

        new_payment = models.Payment(
            registration_id=registration.id,
            stripe_session_id=checkout_session.id,
            payment_intent_id=None,
            amount=amount_paise,
            currency="inr",
            status="pending"
        )

        db.add(new_payment)
        db.commit()
        db.refresh(new_payment)

        return {
            "message": "Stripe Checkout session created successfully",
            "payment_id": new_payment.id,
            "registration_id": registration.id,
            "course_name": course.name,
            "amount_paise": amount_paise,
            "currency": "inr",
            "payment_status": new_payment.status,
            "session_id": checkout_session.id,
            "checkout_url": checkout_session.url
        }

    except stripe.StripeError as exc:
        db.rollback()
        raise HTTPException(status_code=502, detail=f"Stripe error: {str(exc)}")
    except Exception as exc:
        db.rollback()
        print("Checkout Error:", repr(exc))
        raise HTTPException(status_code=500, detail="Could not create and save the payment session")


# =====================================
# STRIPE WEBHOOK
# =====================================

@app.post("/payments/webhook")
async def stripe_webhook(request: Request, db: Session = Depends(get_db)):
    if not STRIPE_WEBHOOK_SECRET:
        raise HTTPException(status_code=500, detail="Stripe Webhook Secret is not configured")

    payload = await request.body()
    signature = request.headers.get("stripe-signature")
    if not signature:
        raise HTTPException(status_code=400, detail="Missing Stripe signature")

    try:
        event = stripe.Webhook.construct_event(payload, signature, STRIPE_WEBHOOK_SECRET)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid webhook payload")
    except stripe.SignatureVerificationError:
        raise HTTPException(status_code=400, detail="Invalid Stripe signature")

    event_type = event["type"]
    session = event["data"]["object"].to_dict()

    handled_events = {
        "checkout.session.completed",
        "checkout.session.async_payment_succeeded",
        "checkout.session.async_payment_failed",
        "checkout.session.expired"
    }

    if event_type not in handled_events:
        return {"received": True, "message": "Event ignored"}

    payment = db.query(models.Payment).filter(
        models.Payment.stripe_session_id == session.get("id")
    ).first()

    if not payment:
        return {"received": True, "message": "Payment record not found. Event ignored."}

    registration = db.query(models.Registration).filter(
        models.Registration.id == payment.registration_id
    ).first()
    if not registration:
        return {"received": True, "message": "Registration not found. Event ignored."}

    metadata = session.get("metadata") or {}
    metadata_registration_id = metadata.get("registration_id")

    if metadata_registration_id and metadata_registration_id != str(registration.id):
        raise HTTPException(status_code=400, detail="Webhook registration metadata mismatch")

    session_amount = session.get("amount_total")
    session_currency = session.get("currency")

    if session_amount is not None and session_amount != payment.amount:
        raise HTTPException(status_code=400, detail="Webhook amount mismatch")

    if session_currency and session_currency.lower() != payment.currency.lower():
        raise HTTPException(status_code=400, detail="Webhook currency mismatch")

    payment_intent = session.get("payment_intent")
    if payment_intent:
        payment.payment_intent_id = payment_intent

    if event_type in ("checkout.session.completed", "checkout.session.async_payment_succeeded"):
        is_paid = session.get("payment_status") == "paid" or event_type == "checkout.session.async_payment_succeeded"
        if is_paid:
            if payment.status != "paid":
                payment.status = "paid"
                payment.paid_at = datetime.now(timezone.utc)
            registration.status = "paid"
        elif payment.status != "paid":
            payment.status = "pending"

    elif event_type == "checkout.session.async_payment_failed":
        if payment.status != "paid":
            payment.status = "failed"

    elif event_type == "checkout.session.expired":
        if payment.status != "paid":
            payment.status = "expired"

    try:
        db.commit()
    except Exception as exc:
        db.rollback()
        print("Webhook DB Error:", repr(exc))
        raise HTTPException(status_code=500, detail="Webhook database update failed")

    return {
        "received": True,
        "event_type": event_type,
        "payment_status": payment.status,
        "registration_status": registration.status
    }


# =====================================
# ADMIN STUDENT SEARCH / PAGINATION
# =====================================

@app.get("/admin/students", dependencies=[Depends(get_current_admin)])
def admin_students(search: Optional[str] = None, page: int = 1, page_size: int = 20, db: Session = Depends(get_db)):
    offset = _pagination(page, page_size)
    q = db.query(models.Student)

    if search and search.strip():
        term = f"%{search.strip()}%"
        q = q.filter(
            models.Student.full_name.ilike(term)
            | models.Student.email.ilike(term)
            | models.Student.phone.ilike(term)
        )

    total = q.count()
    rows = q.order_by(models.Student.id.desc()).offset(offset).limit(page_size).all()
    return {"total": total, "page": page, "page_size": page_size,
            "data": [{"id": s.id, "full_name": s.full_name, "email": s.email,
                      "phone": s.phone, "created_at": s.created_at} for s in rows]}


@app.get("/admin/students/{student_id}", dependencies=[Depends(get_current_admin)])
def admin_student_detail(student_id: int, db: Session = Depends(get_db)):
    s = db.query(models.Student).filter(models.Student.id == student_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Student not found")

    regs = db.query(models.Registration).filter(
        models.Registration.student_id == student_id
    ).order_by(models.Registration.id.desc()).all()

    return {"data": {
        "id": s.id, "full_name": s.full_name, "email": s.email,
        "phone": s.phone, "created_at": s.created_at,
        "registrations": [{
            "registration_id": r.id,
            "course_id": r.course_id,
            "course_name": r.course.name,
            "registration_date": r.registration_date,
            "status": r.status,
            "payments": [{
                "payment_id": p.id, "amount_paise": p.amount,
                "amount_inr": round(p.amount / 100, 2),
                "currency": p.currency, "status": p.status,
                "created_at": p.created_at, "paid_at": p.paid_at
            } for p in r.payments]
        } for r in regs]
    }}


# =====================================
# ADMIN REGISTRATIONS
# =====================================

@app.get("/admin/registrations", dependencies=[Depends(get_current_admin)])
def admin_registrations(search: Optional[str] = None, status: Optional[str] = None,
                        page: int = 1, page_size: int = 20, db: Session = Depends(get_db)):
    offset = _pagination(page, page_size)
    q = db.query(models.Registration).join(models.Student).join(models.Course)

    if search and search.strip():
        term = f"%{search.strip()}%"
        q = q.filter(
            models.Student.full_name.ilike(term)
            | models.Student.email.ilike(term)
            | models.Course.name.ilike(term)
        )

    if status and status.strip():
        q = q.filter(models.Registration.status == status.strip().lower())

    total = q.count()
    rows = q.order_by(models.Registration.id.desc()).offset(offset).limit(page_size).all()
    return {"total": total, "page": page, "page_size": page_size,
            "data": [{
                "id": r.id, "student_id": r.student_id,
                "student_name": r.student.full_name, "email": r.student.email,
                "phone": r.student.phone, "course_id": r.course_id,
                "course_name": r.course.name, "registration_date": r.registration_date,
                "status": r.status, "payment_statuses": [p.status for p in r.payments]
            } for r in rows]}


@app.get("/admin/registrations/{registration_id}", dependencies=[Depends(get_current_admin)])
def admin_registration_detail(registration_id: int, db: Session = Depends(get_db)):
    r = db.query(models.Registration).filter(models.Registration.id == registration_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Registration not found")

    return {"data": {
        "id": r.id,
        "student": {"id": r.student.id, "name": r.student.full_name,
                    "email": r.student.email, "phone": r.student.phone},
        "course": {"id": r.course.id, "name": r.course.name, "price": r.course.price},
        "registration_date": r.registration_date, "status": r.status,
        "payments": [{
            "id": p.id, "amount_paise": p.amount,
            "amount_inr": round(p.amount / 100, 2),
            "currency": p.currency, "status": p.status,
            "stripe_session_id": p.stripe_session_id,
            "payment_intent_id": p.payment_intent_id,
            "created_at": p.created_at, "paid_at": p.paid_at
        } for p in r.payments]
    }}


# =====================================
# ADMIN COURSES
# =====================================

@app.get("/admin/courses", dependencies=[Depends(get_current_admin)])
def admin_courses(search: Optional[str] = None, active: Optional[bool] = None,
                  page: int = 1, page_size: int = 20, db: Session = Depends(get_db)):
    offset = _pagination(page, page_size)
    q = db.query(models.Course)

    if search and search.strip():
        term = f"%{search.strip()}%"
        q = q.filter(models.Course.name.ilike(term) | models.Course.category.ilike(term))

    if active is not None:
        q = q.filter(models.Course.is_active == active)

    total = q.count()
    rows = q.order_by(models.Course.id.desc()).offset(offset).limit(page_size).all()
    return {"total": total, "page": page, "page_size": page_size,
            "data": [{
                "id": c.id, "name": c.name, "category": c.category,
                "duration": c.duration, "price": c.price,
                "is_active": c.is_active, "modules_count": len(c.modules),
                "registrations_count": len(c.registrations)
            } for c in rows]}


@app.patch("/admin/courses/{course_id}/archive", dependencies=[Depends(get_current_admin)])
def archive_course(course_id: int, db: Session = Depends(get_db)):
    c = db.query(models.Course).filter(models.Course.id == course_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Course not found")
    c.is_active = False
    db.commit()
    return {"message": "Course archived", "course_id": c.id, "is_active": False}


@app.patch("/admin/courses/{course_id}/activate", dependencies=[Depends(get_current_admin)])
def activate_course(course_id: int, db: Session = Depends(get_db)):
    c = db.query(models.Course).filter(models.Course.id == course_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Course not found")
    c.is_active = True
    db.commit()
    return {"message": "Course activated", "course_id": c.id, "is_active": True}


# =====================================
# ADMIN REPORTS
# =====================================

@app.get("/admin/reports/overview", dependencies=[Depends(get_current_admin)])
def admin_reports_overview(db: Session = Depends(get_db)):
    payments = db.query(models.Payment).all()
    regs = db.query(models.Registration).all()
    courses = db.query(models.Course).all()
    paid = [p for p in payments if p.status == "paid"]

    status_counts = {
        status: sum(1 for p in payments if p.status == status)
        for status in ("paid", "pending", "failed", "expired")
    }

    course_reports = []
    for c in courses:
        course_regs = [r for r in regs if r.course_id == c.id]
        course_paid = [p for r in course_regs for p in r.payments if p.status == "paid"]
        revenue = sum(p.amount for p in course_paid)
        course_reports.append({
            "course_id": c.id, "course_name": c.name,
            "is_active": c.is_active, "registrations": len(course_regs),
            "paid_payments": len(course_paid), "revenue_paise": revenue,
            "revenue_inr": round(revenue / 100, 2)
        })

    total_revenue = sum(p.amount for p in paid)
    return {"data": {
        "students": db.query(models.Student).count(),
        "courses_total": len(courses),
        "courses_active": sum(1 for c in courses if c.is_active),
        "registrations_total": len(regs),
        "payments_total": len(payments),
        "payment_status_counts": status_counts,
        "revenue_paise": total_revenue,
        "revenue_inr": round(total_revenue / 100, 2),
        "course_breakdown": course_reports
    }}