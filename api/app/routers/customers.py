from datetime import date
from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, joinedload

from ..database import get_db
from ..models import Customer, CustomerOrder, CustomerOrderItem, CustomerPayment, Item
from ..schemas import (
    CustomerCreate,
    CustomerDetailsResponse,
    CustomerOrderCreate,
    CustomerOrderResponse,
    CustomerOrderStatusUpdate,
    CustomerOrderUpdate,
    CustomerPaymentCreate,
    CustomerPaymentResponse,
    CustomerResponse,
    CustomerUpdate,
    MyOrderListItemResponse,
    MyOrderListResponse,
    MyOrderListSummaryResponse,
)

router = APIRouter(tags=["Customers & Orders"])


# ---------- Customers ----------
@router.get("/customers", response_model=List[CustomerResponse])
def list_customers(
    search: Optional[str] = Query(default=None, description="Filter by name, phone, or address"),
    db: Session = Depends(get_db),
):
    query = db.query(Customer)
    if search:
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Customer.customer_name.ilike(pattern),
                Customer.phone.ilike(pattern),
                Customer.address.ilike(pattern),
            )
        )
    return query.order_by(Customer.customer_id.asc()).all()


@router.get("/customers/{customer_id}", response_model=CustomerResponse)
def get_customer(customer_id: int, db: Session = Depends(get_db)):
    customer = db.query(Customer).filter(Customer.customer_id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer


@router.get("/customers/{customer_id}/details", response_model=CustomerDetailsResponse)
def get_customer_details(customer_id: int, db: Session = Depends(get_db)):
    customer = db.query(Customer).filter(Customer.customer_id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    orders = (
        db.query(CustomerOrder)
        .options(joinedload(CustomerOrder.items), joinedload(CustomerOrder.payments))
        .filter(CustomerOrder.customer_id == customer_id)
        .order_by(CustomerOrder.order_id.desc())
        .all()
    )
    total_amount = sum((Decimal(o.total_amount) for o in orders), Decimal("0.00"))
    total_paid = sum((Decimal(o.paid_amount) for o in orders), Decimal("0.00"))
    total_due = sum((Decimal(o.due_amount) for o in orders), Decimal("0.00"))

    return CustomerDetailsResponse(
        customer_id=customer.customer_id,
        customer_name=customer.customer_name,
        phone=customer.phone,
        address=customer.address,
        total_orders=len(orders),
        total_amount=total_amount,
        total_paid=total_paid,
        total_due=total_due,
        orders=orders,
    )


@router.post("/customers", response_model=CustomerResponse, status_code=status.HTTP_201_CREATED)
def create_customer(payload: CustomerCreate, db: Session = Depends(get_db)):
    customer = Customer(**payload.model_dump())
    db.add(customer)
    db.commit()
    db.refresh(customer)
    return customer


@router.patch("/customers/{customer_id}", response_model=CustomerResponse)
def update_customer(customer_id: int, payload: CustomerUpdate, db: Session = Depends(get_db)):
    customer = db.query(Customer).filter(Customer.customer_id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(customer, field, value)
    db.commit()
    db.refresh(customer)
    return customer


@router.delete("/customers/{customer_id}", status_code=status.HTTP_200_OK)
def delete_customer(customer_id: int, db: Session = Depends(get_db)):
    customer = db.query(Customer).filter(Customer.customer_id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    order_ids = [
        o.order_id
        for o in db.query(CustomerOrder.order_id)
        .filter(CustomerOrder.customer_id == customer_id)
        .all()
    ]
    if order_ids:
        db.query(CustomerPayment).filter(CustomerPayment.order_id.in_(order_ids)).delete(
            synchronize_session=False
        )
        db.query(CustomerOrderItem).filter(CustomerOrderItem.order_id.in_(order_ids)).delete(
            synchronize_session=False
        )
        db.query(CustomerOrder).filter(CustomerOrder.order_id.in_(order_ids)).delete(
            synchronize_session=False
        )

    db.delete(customer)
    db.commit()
    return {"deleted": True, "customer_id": customer_id}


# ---------- Customer Orders (with multi-item breakdown) ----------
@router.get("/customer-orders", response_model=List[CustomerOrderResponse])
def list_customer_orders(
    customer_id: Optional[int] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
):
    query = db.query(CustomerOrder).options(
        joinedload(CustomerOrder.items), joinedload(CustomerOrder.payments)
    )
    if customer_id is not None:
        query = query.filter(CustomerOrder.customer_id == customer_id)
    if status_filter:
        query = query.filter(CustomerOrder.order_status == status_filter)
    return query.order_by(CustomerOrder.order_id.desc()).all()


@router.get("/customer-orders/{order_id}", response_model=CustomerOrderResponse)
def get_customer_order(order_id: int, db: Session = Depends(get_db)):
    order = (
        db.query(CustomerOrder)
        .options(joinedload(CustomerOrder.items), joinedload(CustomerOrder.payments))
        .filter(CustomerOrder.order_id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@router.post(
    "/customer-orders",
    response_model=CustomerOrderResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_customer_order(payload: CustomerOrderCreate, db: Session = Depends(get_db)):
    customer = db.query(Customer).filter(Customer.customer_id == payload.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    total_qty = Decimal("0.00")
    total_amt = Decimal("0.00")
    order_items: List[CustomerOrderItem] = []

    for item in payload.items:
        stock_item = (
            db.query(Item)
            .filter(
                func.lower(Item.item_name) == item.material_name.lower(),
                Item.item_type == "FINISHED",
            )
            .with_for_update()
            .first()
        )
        if not stock_item:
            stock_item = (
                db.query(Item)
                .filter(func.lower(Item.item_name) == item.material_name.lower())
                .with_for_update()
                .first()
            )
        if stock_item:
            if Decimal(stock_item.current_stock) < item.quantity:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Insufficient stock for '{stock_item.item_name}': "
                        f"available {stock_item.current_stock} {stock_item.unit}, "
                        f"requested {item.quantity} {item.unit}"
                    ),
                )
            stock_item.current_stock = Decimal(stock_item.current_stock) - item.quantity

        line_amount = (
            item.amount if item.amount is not None else (item.quantity * item.rate)
        )
        total_qty += item.quantity
        total_amt += line_amount
        order_items.append(
            CustomerOrderItem(
                material_name=item.material_name,
                quantity=item.quantity,
                unit=item.unit,
                rate=item.rate,
                amount=line_amount,
            )
        )

    paid = min(payload.paid_amount, total_amt) if total_amt > 0 else payload.paid_amount
    due = max(Decimal("0.00"), total_amt - paid)

    order = CustomerOrder(
        customer_id=payload.customer_id,
        order_date=payload.order_date,
        deadline_date=payload.deadline_date,
        order_status=payload.order_status,
        total_quantity=total_qty,
        total_amount=total_amt,
        paid_amount=paid,
        due_amount=due,
        items=order_items,
    )
    db.add(order)
    db.flush()

    if paid > 0:
        initial_payment = CustomerPayment(
            order_id=order.order_id,
            payment_date=payload.order_date,
            payment_method=payload.payment_method or "Cash",
            amount=paid,
        )
        db.add(initial_payment)

    db.commit()
    return get_customer_order(order.order_id, db)


@router.patch("/customer-orders/{order_id}/status", response_model=CustomerOrderResponse)
def update_order_status(
    order_id: int, payload: CustomerOrderStatusUpdate, db: Session = Depends(get_db)
):
    order = db.query(CustomerOrder).filter(CustomerOrder.order_id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    order.order_status = payload.order_status
    db.commit()
    return get_customer_order(order_id, db)


@router.patch("/customer-orders/{order_id}", response_model=CustomerOrderResponse)
def update_customer_order(
    order_id: int, payload: CustomerOrderUpdate, db: Session = Depends(get_db)
):
    order = (
        db.query(CustomerOrder)
        .options(joinedload(CustomerOrder.items), joinedload(CustomerOrder.payments))
        .filter(CustomerOrder.order_id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    customer = db.query(Customer).filter(Customer.customer_id == payload.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    # Restore previous stock deductions
    for old_item in order.items:
        stock_item = (
            db.query(Item)
            .filter(func.lower(Item.item_name) == old_item.material_name.lower())
            .with_for_update()
            .first()
        )
        if stock_item:
            stock_item.current_stock = Decimal(stock_item.current_stock) + Decimal(old_item.quantity)

    db.query(CustomerOrderItem).filter(CustomerOrderItem.order_id == order_id).delete(
        synchronize_session=False
    )
    db.query(CustomerPayment).filter(CustomerPayment.order_id == order_id).delete(
        synchronize_session=False
    )
    db.flush()

    total_qty = Decimal("0.00")
    total_amt = Decimal("0.00")
    new_items: List[CustomerOrderItem] = []

    for item in payload.items:
        stock_item = (
            db.query(Item)
            .filter(
                func.lower(Item.item_name) == item.material_name.lower(),
                Item.item_type == "FINISHED",
            )
            .with_for_update()
            .first()
        )
        if not stock_item:
            stock_item = (
                db.query(Item)
                .filter(func.lower(Item.item_name) == item.material_name.lower())
                .with_for_update()
                .first()
            )
        if stock_item:
            if Decimal(stock_item.current_stock) < item.quantity:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Insufficient stock for '{stock_item.item_name}': "
                        f"available {stock_item.current_stock} {stock_item.unit}, "
                        f"requested {item.quantity} {item.unit}"
                    ),
                )
            stock_item.current_stock = Decimal(stock_item.current_stock) - item.quantity

        line_amount = item.amount if item.amount is not None else (item.quantity * item.rate)
        total_qty += item.quantity
        total_amt += line_amount
        new_items.append(
            CustomerOrderItem(
                order_id=order_id,
                material_name=item.material_name,
                quantity=item.quantity,
                unit=item.unit,
                rate=item.rate,
                amount=line_amount,
            )
        )

    paid = min(payload.paid_amount, total_amt) if total_amt > 0 else payload.paid_amount
    due = max(Decimal("0.00"), total_amt - paid)

    order.customer_id = payload.customer_id
    order.order_date = payload.order_date
    order.deadline_date = payload.deadline_date
    order.order_status = payload.order_status
    order.total_quantity = total_qty
    order.total_amount = total_amt
    order.paid_amount = paid
    order.due_amount = due
    db.add_all(new_items)

    if paid > 0:
        db.add(
            CustomerPayment(
                order_id=order_id,
                payment_date=payload.order_date,
                payment_method=payload.payment_method or "Cash",
                amount=paid,
            )
        )

    db.commit()
    db.expire_all()
    return get_customer_order(order_id, db)


@router.delete("/customer-orders/{order_id}", status_code=status.HTTP_200_OK)
def delete_customer_order(order_id: int, db: Session = Depends(get_db)):
    order = db.query(CustomerOrder).filter(CustomerOrder.order_id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    db.query(CustomerPayment).filter(CustomerPayment.order_id == order_id).delete(
        synchronize_session=False
    )
    db.query(CustomerOrderItem).filter(CustomerOrderItem.order_id == order_id).delete(
        synchronize_session=False
    )
    db.delete(order)
    db.commit()
    return {"deleted": True, "order_id": order_id}


# ---------- My Order List (Full Order + Customer + Deadline Overview) ----------
@router.get("/my-order-list", response_model=MyOrderListResponse)
def get_my_order_list(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = Query(default=None, description="Filter by customer name, material, or order ID"),
    db: Session = Depends(get_db),
):
    all_orders = (
        db.query(CustomerOrder)
        .options(
            joinedload(CustomerOrder.customer),
            joinedload(CustomerOrder.items),
            joinedload(CustomerOrder.payments),
        )
        .order_by(CustomerOrder.deadline_date.asc(), CustomerOrder.order_id.desc())
        .all()
    )

    today = date.today()
    enriched: List[MyOrderListItemResponse] = []

    for o in all_orders:
        if status_filter and o.order_status != status_filter:
            continue
        cust_name = o.customer.customer_name if o.customer else f"Customer #{o.customer_id}"
        cust_phone = o.customer.phone if o.customer else ""
        cust_addr = o.customer.address if o.customer else None

        if search:
            q = search.strip().lower()
            materials = " ".join(it.material_name.lower() for it in o.items)
            if q not in cust_name.lower() and q not in materials and q not in str(o.order_id):
                continue

        diff_days = (o.deadline_date - today).days
        if o.order_status == "Delivered":
            dl_status = "Completed"
        elif diff_days < 0:
            dl_status = f"Overdue by {abs(diff_days)}d"
        elif diff_days == 0:
            dl_status = "Due Today"
        elif diff_days <= 3:
            dl_status = "Due Soon"
        else:
            dl_status = "On Track"

        enriched.append(
            MyOrderListItemResponse(
                order_id=o.order_id,
                customer_id=o.customer_id,
                customer_name=cust_name,
                customer_phone=cust_phone,
                customer_address=cust_addr,
                order_date=o.order_date,
                deadline_date=o.deadline_date,
                days_remaining=diff_days,
                deadline_status=dl_status,
                order_status=o.order_status,
                total_quantity=o.total_quantity,
                total_amount=o.total_amount,
                paid_amount=o.paid_amount,
                due_amount=o.due_amount,
                items=o.items,
                payments=o.payments,
            )
        )

    pending_orders = sum(1 for o in all_orders if o.order_status != "Delivered")
    delivered_orders = sum(1 for o in all_orders if o.order_status == "Delivered")
    total_value = sum((Decimal(o.total_amount) for o in all_orders), Decimal("0.00"))
    total_paid = sum((Decimal(o.paid_amount) for o in all_orders), Decimal("0.00"))
    total_due = sum((Decimal(o.due_amount) for o in all_orders), Decimal("0.00"))

    return MyOrderListResponse(
        summary=MyOrderListSummaryResponse(
            total_orders=len(all_orders),
            pending_orders=pending_orders,
            delivered_orders=delivered_orders,
            total_order_value=total_value,
            total_paid_amount=total_paid,
            total_due_amount=total_due,
        ),
        orders=enriched,
    )


# ---------- Customer Payments ----------
@router.get("/customer-payments", response_model=List[CustomerPaymentResponse])
def list_customer_payments(
    order_id: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(CustomerPayment)
    if order_id is not None:
        query = query.filter(CustomerPayment.order_id == order_id)
    return query.order_by(CustomerPayment.payment_id.desc()).all()


@router.post(
    "/customer-payments",
    response_model=CustomerPaymentResponse,
    status_code=status.HTTP_201_CREATED,
)
def record_customer_payment(payload: CustomerPaymentCreate, db: Session = Depends(get_db)):
    order = db.query(CustomerOrder).filter(CustomerOrder.order_id == payload.order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    payment = CustomerPayment(**payload.model_dump())
    db.add(payment)

    order.paid_amount = Decimal(order.paid_amount) + payload.amount
    order.due_amount = max(Decimal("0.00"), Decimal(order.total_amount) - order.paid_amount)

    db.commit()
    db.refresh(payment)
    return payment
