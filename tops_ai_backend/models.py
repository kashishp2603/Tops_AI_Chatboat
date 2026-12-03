
from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    ForeignKey,
    DateTime,
    UniqueConstraint,
    Boolean
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base


# ADMIN TABLE
class Admin(Base):
    __tablename__ = "admins"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(150), nullable=False)
    email = Column(String(150), unique=True, nullable=False, index=True)
    password = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False, default="admin")
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


# COURSE TABLE
class Course(Base):
    __tablename__ = "courses"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    category = Column(String(100), nullable=False)
    duration = Column(String(100), nullable=False)
    price = Column(Float, nullable=False)
    is_active = Column(Boolean, nullable=False, default=True, server_default="true")

    modules = relationship(
        "CourseModule",
        back_populates="course",
        cascade="all, delete-orphan"
    )

    registrations = relationship(
        "Registration",
        back_populates="course"
    )


# COURSE MODULE TABLE
class CourseModule(Base):
    __tablename__ = "course_modules"

    id = Column(Integer, primary_key=True, index=True)
    course_id = Column(
        Integer,
        ForeignKey("courses.id", ondelete="CASCADE"),
        nullable=False
    )
    module_name = Column(String(150), nullable=False)

    course = relationship(
        "Course",
        back_populates="modules"
    )


# STUDENT TABLE
class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(150), nullable=False)
    email = Column(String(150), unique=True, nullable=False, index=True)
    phone = Column(String(15), nullable=False)
    password = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    registrations = relationship(
        "Registration",
        back_populates="student"
    )


# REGISTRATION TABLE
class Registration(Base):
    __tablename__ = "registrations"

    __table_args__ = (
        UniqueConstraint(
            "student_id",
            "course_id",
            name="unique_student_course"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(
        Integer,
        ForeignKey("students.id"),
        nullable=False
    )
    course_id = Column(
        Integer,
        ForeignKey("courses.id"),
        nullable=False
    )
    registration_date = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
    status = Column(String(50), nullable=False, default="registered")

    student = relationship(
        "Student",
        back_populates="registrations"
    )

    course = relationship(
        "Course",
        back_populates="registrations"
    )

    payments = relationship(
        "Payment",
        back_populates="registration",
        cascade="all, delete-orphan"
    )


# PAYMENT TABLE
class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)

    registration_id = Column(
        Integer,
        ForeignKey("registrations.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    stripe_session_id = Column(
        String(255),
        unique=True,
        nullable=False,
        index=True
    )

    payment_intent_id = Column(
        String(255),
        nullable=True
    )

    amount = Column(Integer, nullable=False)

    currency = Column(
        String(10),
        nullable=False,
        default="inr"
    )

    status = Column(
        String(50),
        nullable=False,
        default="pending"
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    paid_at = Column(
        DateTime(timezone=True),
        nullable=True
    )

    registration = relationship(
        "Registration",
        back_populates="payments"
    )
