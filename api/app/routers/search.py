from typing import Any, Dict, List

from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from ..database import get_db
from ..models import (
    Customer,
    CustomerOrder,
    Item,
    MeltingBatch,
    Purchase,
    ScrapSeller,
)

router = APIRouter(tags=["Global Search"])


@router.get("/search")
def global_search(
    q: str = Query(..., min_length=1, description="Search across all business records"),
    db: Session = Depends(get_db),
) -> Dict[str, List[Dict[str, Any]]]:
    term = q.strip()
    pattern = f"%{term}%"

    customers = (
        db.query(Customer)
        .filter(
            or_(
                Customer.customer_name.ilike(pattern),
                Customer.phone.ilike(pattern),
                Customer.address.ilike(pattern),
            )
        )
        .limit(10)
        .all()
    )

    sellers = (
        db.query(ScrapSeller)
        .filter(
            or_(
                ScrapSeller.seller_name.ilike(pattern),
                ScrapSeller.phone_number.ilike(pattern),
            )
        )
        .limit(10)
        .all()
    )

    items = (
        db.query(Item)
        .filter(
            or_(
                Item.item_name.ilike(pattern),
                Item.item_type.ilike(pattern),
            )
        )
        .limit(10)
        .all()
    )

    all_orders = (
        db.query(CustomerOrder)
        .options(joinedload(CustomerOrder.customer), joinedload(CustomerOrder.items))
        .order_by(CustomerOrder.order_id.desc())
        .all()
    )
    term_lower = term.lower()
    matched_orders = [
        o
        for o in all_orders
        if term_lower in str(o.order_id)
        or term_lower in o.order_status.lower()
        or (o.customer and term_lower in o.customer.customer_name.lower())
        or any(term_lower in it.material_name.lower() for it in o.items)
    ][:10]

    all_purchases = (
        db.query(Purchase)
        .options(joinedload(Purchase.seller), joinedload(Purchase.items))
        .order_by(Purchase.purchase_id.desc())
        .all()
    )
    matched_purchases = [
        p
        for p in all_purchases
        if term_lower in str(p.purchase_id)
        or (p.seller and term_lower in p.seller.seller_name.lower())
    ][:10]

    batches = (
        db.query(MeltingBatch)
        .order_by(MeltingBatch.batch_id.desc())
        .all()
    )
    matched_batches = [
        b
        for b in batches
        if term_lower in str(b.batch_id)
        or (b.description and term_lower in b.description.lower())
    ][:10]

    return {
        "customers": [
            {
                "customer_id": c.customer_id,
                "customer_name": c.customer_name,
                "phone": c.phone,
                "address": c.address,
            }
            for c in customers
        ],
        "sellers": [
            {
                "seller_id": s.seller_id,
                "seller_name": s.seller_name,
                "phone_number": s.phone_number,
            }
            for s in sellers
        ],
        "items": [
            {
                "item_id": i.item_id,
                "item_name": i.item_name,
                "item_type": i.item_type,
                "unit": i.unit,
                "current_stock": float(i.current_stock),
            }
            for i in items
        ],
        "customer_orders": [
            {
                "order_id": o.order_id,
                "customer_name": o.customer.customer_name if o.customer else None,
                "order_date": str(o.order_date),
                "deadline_date": str(o.deadline_date),
                "order_status": o.order_status,
                "total_amount": float(o.total_amount),
                "due_amount": float(o.due_amount),
            }
            for o in matched_orders
        ],
        "purchases": [
            {
                "purchase_id": p.purchase_id,
                "seller_name": p.seller.seller_name if p.seller else None,
                "purchase_date": str(p.purchase_date),
                "total_amount": float(p.total_amount),
            }
            for p in matched_purchases
        ],
        "melting_batches": [
            {
                "batch_id": b.batch_id,
                "melting_date": str(b.melting_date),
                "description": b.description,
            }
            for b in matched_batches
        ],
    }
