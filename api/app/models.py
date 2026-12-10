from datetime import date, datetime
from decimal import Decimal
from typing import List, Optional

from sqlalchemy import (
    BigInteger,
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


# ==========================================
# 0. ADMIN / AUTHENTICATION MODEL
# ==========================================
class User(Base):
    __tablename__ = "users"

    user_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(150), nullable=False, unique=True, index=True)
    phone: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(30), nullable=False, default="ADMIN")
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    phone_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    email_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    otp_code: Mapped[Optional[str]] = mapped_column(String(10), nullable=True)
    otp_expires_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    verification_token: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


# ==========================================
# 1. CUSTOMER RELEVANT MODELS
# ==========================================
class Customer(Base):
    __tablename__ = "customers"

    customer_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    customer_name: Mapped[str] = mapped_column(String(150), nullable=False)
    phone: Mapped[str] = mapped_column(String(20), nullable=False)
    address: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    orders: Mapped[List["CustomerOrder"]] = relationship(
        "CustomerOrder", back_populates="customer"
    )


class CustomerOrder(Base):
    __tablename__ = "customer_orders"

    order_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    customer_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("customers.customer_id"), nullable=False, index=True
    )
    order_date: Mapped[date] = mapped_column(Date, nullable=False)
    deadline_date: Mapped[date] = mapped_column(Date, nullable=False)
    order_status: Mapped[str] = mapped_column(
        String(30), nullable=False, default="Pending"
    )
    total_quantity: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=Decimal("0.00")
    )
    total_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=Decimal("0.00")
    )
    paid_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=Decimal("0.00")
    )
    due_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=Decimal("0.00")
    )

    customer: Mapped["Customer"] = relationship("Customer", back_populates="orders")
    items: Mapped[List["CustomerOrderItem"]] = relationship(
        "CustomerOrderItem", back_populates="order"
    )
    payments: Mapped[List["CustomerPayment"]] = relationship(
        "CustomerPayment", back_populates="order"
    )


class CustomerOrderItem(Base):
    __tablename__ = "customer_order_items"

    order_item_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    order_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("customer_orders.order_id"), nullable=False, index=True
    )
    material_name: Mapped[str] = mapped_column(String(120), nullable=False)
    quantity: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    unit: Mapped[str] = mapped_column(String(16), nullable=False, default="KG")
    rate: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=Decimal("0.00")
    )
    amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=Decimal("0.00")
    )

    order: Mapped["CustomerOrder"] = relationship(
        "CustomerOrder", back_populates="items"
    )


class CustomerPayment(Base):
    __tablename__ = "customer_payments"

    payment_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    order_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("customer_orders.order_id"), nullable=False, index=True
    )
    payment_date: Mapped[date] = mapped_column(Date, nullable=False)
    payment_method: Mapped[str] = mapped_column(String(30), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)

    order: Mapped["CustomerOrder"] = relationship(
        "CustomerOrder", back_populates="payments"
    )


# ==========================================
# 2. SELLER, INVENTORY, PURCHASE & MELTING MODELS
# ==========================================
class ScrapSeller(Base):
    __tablename__ = "scrap_sellers"

    seller_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, index=True)
    seller_name: Mapped[str] = mapped_column(String(100), nullable=False)
    phone_number: Mapped[str] = mapped_column(String(15), nullable=False)
    location: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)

    purchases: Mapped[List["Purchase"]] = relationship(
        "Purchase", back_populates="seller"
    )


class Item(Base):
    __tablename__ = "items"
    __table_args__ = (UniqueConstraint("item_name", "item_type", name="uq_items_name_type"),)

    item_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, index=True)
    item_name: Mapped[str] = mapped_column(String(100), nullable=False)
    item_type: Mapped[str] = mapped_column(String(20), nullable=False)
    unit: Mapped[str] = mapped_column(String(10), nullable=False, default="KG")
    current_stock: Mapped[Decimal] = mapped_column(
        Numeric(12, 3), nullable=False, default=Decimal("0.000")
    )


class Purchase(Base):
    __tablename__ = "purchases"

    purchase_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, index=True)
    seller_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("scrap_sellers.seller_id"), nullable=False, index=True
    )
    purchase_date: Mapped[date] = mapped_column(Date, nullable=False)
    total_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=Decimal("0.00")
    )

    seller: Mapped["ScrapSeller"] = relationship(
        "ScrapSeller", back_populates="purchases"
    )
    items: Mapped[List["PurchaseItem"]] = relationship(
        "PurchaseItem", back_populates="purchase"
    )
    payments: Mapped[List["PurchasePayment"]] = relationship(
        "PurchasePayment", back_populates="purchase"
    )


class PurchaseItem(Base):
    __tablename__ = "purchase_items"

    purchase_item_id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True, index=True
    )
    purchase_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("purchases.purchase_id"), nullable=False, index=True
    )
    item_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("items.item_id"), nullable=False, index=True
    )
    quantity: Mapped[Decimal] = mapped_column(Numeric(12, 3), nullable=False)
    rate: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)

    purchase: Mapped["Purchase"] = relationship("Purchase", back_populates="items")
    item: Mapped["Item"] = relationship("Item")


class PurchasePayment(Base):
    __tablename__ = "purchase_payments"

    payment_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, index=True)
    purchase_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("purchases.purchase_id"), nullable=False, index=True
    )
    payment_date: Mapped[date] = mapped_column(Date, nullable=False)
    paid_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)

    purchase: Mapped["Purchase"] = relationship("Purchase", back_populates="payments")


class MeltingBatch(Base):
    __tablename__ = "melting_batches"

    batch_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, index=True)
    melting_date: Mapped[date] = mapped_column(Date, nullable=False)
    description: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    inputs: Mapped[List["MeltingInput"]] = relationship(
        "MeltingInput", back_populates="batch"
    )
    outputs: Mapped[List["MeltingOutput"]] = relationship(
        "MeltingOutput", back_populates="batch"
    )


class MeltingInput(Base):
    __tablename__ = "melting_inputs"

    input_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, index=True)
    batch_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("melting_batches.batch_id"), nullable=False, index=True
    )
    item_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("items.item_id"), nullable=False, index=True
    )
    quantity_used: Mapped[Decimal] = mapped_column(Numeric(12, 3), nullable=False)

    batch: Mapped["MeltingBatch"] = relationship(
        "MeltingBatch", back_populates="inputs"
    )
    item: Mapped["Item"] = relationship("Item")


class MeltingOutput(Base):
    __tablename__ = "melting_outputs"

    output_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, index=True)
    batch_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("melting_batches.batch_id"), nullable=False, index=True
    )
    item_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("items.item_id"), nullable=False, index=True
    )
    quantity_produced: Mapped[Decimal] = mapped_column(Numeric(12, 3), nullable=False)

    batch: Mapped["MeltingBatch"] = relationship(
        "MeltingBatch", back_populates="outputs"
    )
    item: Mapped["Item"] = relationship("Item")
