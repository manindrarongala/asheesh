from datetime import date, datetime
from decimal import Decimal
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


# ==========================================
# 0. AUTHENTICATION SCHEMAS
# ==========================================
class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    email: str = Field(..., min_length=3, max_length=150)
    phone: str = Field(..., min_length=5, max_length=20)
    password: str = Field(..., min_length=6, max_length=128)
    role: str = Field(default="ADMIN", max_length=30)


class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=1, max_length=150)
    password: str = Field(..., min_length=1, max_length=128)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: int
    name: str
    email: str
    phone: Optional[str] = None
    role: str
    is_active: bool
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# ==========================================
# 1. CUSTOMER RELEVANT SCHEMAS
# ==========================================
class CustomerBase(BaseModel):
    customer_name: str = Field(..., min_length=1, max_length=150)
    phone: str = Field(..., min_length=5, max_length=20)
    address: Optional[str] = None


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(BaseModel):
    customer_name: Optional[str] = Field(default=None, min_length=1, max_length=150)
    phone: Optional[str] = Field(default=None, min_length=5, max_length=20)
    address: Optional[str] = None


class CustomerResponse(CustomerBase):
    model_config = ConfigDict(from_attributes=True)

    customer_id: int


class CustomerOrderItemBase(BaseModel):
    material_name: str = Field(..., min_length=1, max_length=120)
    quantity: Decimal = Field(..., gt=0)
    unit: Literal["KG", "PCS", "MT"] = "KG"
    rate: Decimal = Field(default=Decimal("0.00"), ge=0)
    amount: Optional[Decimal] = Field(default=None, ge=0)


class CustomerOrderItemCreate(CustomerOrderItemBase):
    pass


class CustomerOrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    order_item_id: int
    order_id: int
    material_name: str
    quantity: Decimal
    unit: str
    rate: Decimal
    amount: Decimal


class CustomerPaymentBase(BaseModel):
    order_id: int
    payment_date: date
    payment_method: Literal["Cash", "UPI", "Bank Transfer"]
    amount: Decimal = Field(..., gt=0)


class CustomerPaymentCreate(CustomerPaymentBase):
    pass


class CustomerPaymentResponse(CustomerPaymentBase):
    model_config = ConfigDict(from_attributes=True)

    payment_id: int


class CustomerOrderCreate(BaseModel):
    customer_id: int
    order_date: date
    deadline_date: date
    order_status: Literal["Pending", "Processing", "Delivered"] = "Pending"
    paid_amount: Decimal = Field(default=Decimal("0.00"), ge=0)
    payment_method: Optional[Literal["Cash", "UPI", "Bank Transfer"]] = "Cash"
    items: List[CustomerOrderItemCreate] = Field(..., min_length=1)


class CustomerOrderStatusUpdate(BaseModel):
    order_status: Literal["Pending", "Processing", "Delivered"]


class CustomerOrderUpdate(BaseModel):
    customer_id: int
    order_date: date
    deadline_date: date
    order_status: Literal["Pending", "Processing", "Delivered"] = "Pending"
    paid_amount: Decimal = Field(default=Decimal("0.00"), ge=0)
    payment_method: Optional[Literal["Cash", "UPI", "Bank Transfer"]] = "Cash"
    items: List[CustomerOrderItemCreate] = Field(..., min_length=1)


class CustomerOrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    order_id: int
    customer_id: int
    order_date: date
    deadline_date: date
    order_status: str
    total_quantity: Decimal
    total_amount: Decimal
    paid_amount: Decimal
    due_amount: Decimal
    items: List[CustomerOrderItemResponse] = []
    payments: List[CustomerPaymentResponse] = []


class CustomerDetailsResponse(CustomerResponse):
    total_orders: int = 0
    total_amount: Decimal = Decimal("0.00")
    total_paid: Decimal = Decimal("0.00")
    total_due: Decimal = Decimal("0.00")
    orders: List[CustomerOrderResponse] = []


class MyOrderListItemResponse(CustomerOrderResponse):
    customer_name: str
    customer_phone: str
    customer_address: Optional[str] = None
    days_remaining: int
    deadline_status: str


class MyOrderListSummaryResponse(BaseModel):
    total_orders: int
    pending_orders: int
    delivered_orders: int
    total_order_value: Decimal
    total_paid_amount: Decimal
    total_due_amount: Decimal


class MyOrderListResponse(BaseModel):
    summary: MyOrderListSummaryResponse
    orders: List[MyOrderListItemResponse] = []


# ==========================================
# 2. SELLER, ITEM, PURCHASE & MELTING SCHEMAS
# ==========================================
class ScrapSellerBase(BaseModel):
    seller_name: str = Field(..., min_length=1, max_length=100)
    phone_number: str = Field(..., min_length=5, max_length=15)
    location: Optional[str] = Field(default=None, max_length=150)


class ScrapSellerCreate(ScrapSellerBase):
    pass


class ScrapSellerUpdate(BaseModel):
    seller_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    phone_number: Optional[str] = Field(default=None, min_length=5, max_length=15)
    location: Optional[str] = Field(default=None, max_length=150)


class ScrapSellerResponse(ScrapSellerBase):
    model_config = ConfigDict(from_attributes=True)

    seller_id: int


class SellerAccountResponse(BaseModel):
    seller_id: int
    seller_name: str
    total_purchases: Decimal
    total_paid: Decimal
    remaining_due: Decimal


class ItemBase(BaseModel):
    item_name: str = Field(..., min_length=1, max_length=100)
    item_type: Literal["RAW", "FINISHED"]
    unit: str = Field(default="KG", min_length=1, max_length=10)
    current_stock: Decimal = Field(default=Decimal("0.000"), ge=0)


class ItemCreate(ItemBase):
    pass


class ItemUpdate(BaseModel):
    item_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    item_type: Optional[Literal["RAW", "FINISHED"]] = None
    unit: Optional[str] = Field(default=None, min_length=1, max_length=10)
    current_stock: Optional[Decimal] = Field(default=None, ge=0)


class ItemResponse(ItemBase):
    model_config = ConfigDict(from_attributes=True)

    item_id: int


class PurchaseItemCreate(BaseModel):
    item_id: int
    quantity: Decimal = Field(..., gt=0)
    rate: Decimal = Field(..., ge=0)


class PurchaseItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    purchase_item_id: int
    purchase_id: int
    item_id: int
    quantity: Decimal
    rate: Decimal
    amount: Decimal


class PurchasePaymentCreate(BaseModel):
    purchase_id: int
    payment_date: date
    paid_amount: Decimal = Field(..., gt=0)


class PurchasePaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    payment_id: int
    purchase_id: int
    payment_date: date
    paid_amount: Decimal


class PurchaseCreate(BaseModel):
    seller_id: int
    purchase_date: date
    paid_amount: Decimal = Field(default=Decimal("0.00"), ge=0)
    items: List[PurchaseItemCreate] = Field(..., min_length=1)


class PurchaseUpdate(BaseModel):
    seller_id: int
    purchase_date: date
    paid_amount: Decimal = Field(default=Decimal("0.00"), ge=0)
    items: List[PurchaseItemCreate] = Field(..., min_length=1)


class PurchaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    purchase_id: int
    seller_id: int
    purchase_date: date
    total_amount: Decimal
    items: List[PurchaseItemResponse] = []
    payments: List[PurchasePaymentResponse] = []


class MeltingInputCreate(BaseModel):
    item_id: int
    quantity_used: Decimal = Field(..., gt=0)


class MeltingInputResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    input_id: int
    batch_id: int
    item_id: int
    quantity_used: Decimal


class MeltingOutputCreate(BaseModel):
    item_id: int
    quantity_produced: Decimal = Field(..., gt=0)


class MeltingOutputResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    output_id: int
    batch_id: int
    item_id: int
    quantity_produced: Decimal


class MeltingBatchCreate(BaseModel):
    melting_date: date
    description: Optional[str] = Field(default=None, max_length=255)
    inputs: List[MeltingInputCreate] = Field(..., min_length=1)
    outputs: List[MeltingOutputCreate] = Field(..., min_length=1)


class MeltingBatchResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    batch_id: int
    melting_date: date
    description: Optional[str]
    inputs: List[MeltingInputResponse] = []
    outputs: List[MeltingOutputResponse] = []
