from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from ..database import get_db
from ..models import (
    Item,
    MeltingBatch,
    MeltingInput,
    MeltingOutput,
    Purchase,
    PurchaseItem,
    PurchasePayment,
    ScrapSeller,
)
from ..schemas import (
    ItemCreate,
    ItemResponse,
    ItemUpdate,
    MeltingBatchCreate,
    MeltingBatchResponse,
    PurchaseCreate,
    PurchasePaymentCreate,
    PurchasePaymentResponse,
    PurchaseResponse,
    PurchaseUpdate,
    ScrapSellerCreate,
    ScrapSellerResponse,
    ScrapSellerUpdate,
    SellerAccountResponse,
)

router = APIRouter(tags=["Sellers, Inventory, Purchases & Melting"])


# ---------- Scrap Sellers ----------
@router.get("/sellers", response_model=List[ScrapSellerResponse])
def list_sellers(db: Session = Depends(get_db)):
    return db.query(ScrapSeller).order_by(ScrapSeller.seller_id.asc()).all()


@router.post("/sellers", response_model=ScrapSellerResponse, status_code=status.HTTP_201_CREATED)
def create_seller(payload: ScrapSellerCreate, db: Session = Depends(get_db)):
    seller = ScrapSeller(**payload.model_dump())
    db.add(seller)
    db.commit()
    db.refresh(seller)
    return seller


@router.get("/sellers/{seller_id}", response_model=ScrapSellerResponse)
def get_seller(seller_id: int, db: Session = Depends(get_db)):
    seller = db.query(ScrapSeller).filter(ScrapSeller.seller_id == seller_id).first()
    if not seller:
        raise HTTPException(status_code=404, detail="Seller not found")
    return seller


@router.patch("/sellers/{seller_id}", response_model=ScrapSellerResponse)
def update_seller(seller_id: int, payload: ScrapSellerUpdate, db: Session = Depends(get_db)):
    seller = db.query(ScrapSeller).filter(ScrapSeller.seller_id == seller_id).first()
    if not seller:
        raise HTTPException(status_code=404, detail="Seller not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(seller, field, value)
    db.commit()
    db.refresh(seller)
    return seller


@router.delete("/sellers/{seller_id}", status_code=status.HTTP_200_OK)
def delete_seller(seller_id: int, db: Session = Depends(get_db)):
    seller = db.query(ScrapSeller).filter(ScrapSeller.seller_id == seller_id).first()
    if not seller:
        raise HTTPException(status_code=404, detail="Seller not found")

    purchase_ids = [
        p.purchase_id
        for p in db.query(Purchase.purchase_id)
        .filter(Purchase.seller_id == seller_id)
        .all()
    ]
    if purchase_ids:
        db.query(PurchasePayment).filter(PurchasePayment.purchase_id.in_(purchase_ids)).delete(
            synchronize_session=False
        )
        db.query(PurchaseItem).filter(PurchaseItem.purchase_id.in_(purchase_ids)).delete(
            synchronize_session=False
        )
        db.query(Purchase).filter(Purchase.purchase_id.in_(purchase_ids)).delete(
            synchronize_session=False
        )

    db.delete(seller)
    db.commit()
    return {"deleted": True, "seller_id": seller_id}


@router.get("/sellers/{seller_id}/account", response_model=SellerAccountResponse)
def get_seller_account(seller_id: int, db: Session = Depends(get_db)):
    seller = db.query(ScrapSeller).filter(ScrapSeller.seller_id == seller_id).first()
    if not seller:
        raise HTTPException(status_code=404, detail="Seller not found")

    total_purchases = (
        db.query(func.coalesce(func.sum(Purchase.total_amount), 0))
        .filter(Purchase.seller_id == seller_id)
        .scalar()
    )
    total_paid = (
        db.query(func.coalesce(func.sum(PurchasePayment.paid_amount), 0))
        .join(Purchase, Purchase.purchase_id == PurchasePayment.purchase_id)
        .filter(Purchase.seller_id == seller_id)
        .scalar()
    )
    total_purchases_dec = Decimal(total_purchases or 0)
    total_paid_dec = Decimal(total_paid or 0)

    return SellerAccountResponse(
        seller_id=seller.seller_id,
        seller_name=seller.seller_name,
        total_purchases=total_purchases_dec,
        total_paid=total_paid_dec,
        remaining_due=max(Decimal("0.00"), total_purchases_dec - total_paid_dec),
    )


# ---------- Items (Inventory) ----------
@router.get("/items", response_model=List[ItemResponse])
def list_items(
    item_type: Optional[str] = Query(default=None, pattern="^(RAW|FINISHED)$"),
    db: Session = Depends(get_db),
):
    query = db.query(Item)
    if item_type:
        query = query.filter(Item.item_type == item_type)
    return query.order_by(Item.item_id.asc()).all()


@router.post("/items", response_model=ItemResponse, status_code=status.HTTP_201_CREATED)
def create_item(payload: ItemCreate, db: Session = Depends(get_db)):
    existing = (
        db.query(Item)
        .filter(
            func.lower(Item.item_name) == payload.item_name.lower(),
            Item.item_type == payload.item_type,
        )
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=400,
            detail=f"{payload.item_type} item '{payload.item_name}' already exists",
        )
    item = Item(**payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.get("/items/{item_id}", response_model=ItemResponse)
def get_item(item_id: int, db: Session = Depends(get_db)):
    item = db.query(Item).filter(Item.item_id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item


@router.patch("/items/{item_id}", response_model=ItemResponse)
def update_item(item_id: int, payload: ItemUpdate, db: Session = Depends(get_db)):
    item = db.query(Item).filter(Item.item_id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(item, field, value)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/items/{item_id}", status_code=status.HTTP_200_OK)
def delete_item(item_id: int, db: Session = Depends(get_db)):
    item = db.query(Item).filter(Item.item_id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    db.delete(item)
    db.commit()
    return {"deleted": True, "item_id": item_id}


# ---------- Purchases (Transactional Stock +) ----------
@router.get("/purchases", response_model=List[PurchaseResponse])
def list_purchases(db: Session = Depends(get_db)):
    return (
        db.query(Purchase)
        .options(joinedload(Purchase.items), joinedload(Purchase.payments))
        .order_by(Purchase.purchase_id.desc())
        .all()
    )


@router.get("/purchases/{purchase_id}", response_model=PurchaseResponse)
def get_purchase(purchase_id: int, db: Session = Depends(get_db)):
    purchase = (
        db.query(Purchase)
        .options(joinedload(Purchase.items), joinedload(Purchase.payments))
        .filter(Purchase.purchase_id == purchase_id)
        .first()
    )
    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase not found")
    return purchase


@router.post("/purchases", response_model=PurchaseResponse, status_code=status.HTTP_201_CREATED)
def create_purchase(payload: PurchaseCreate, db: Session = Depends(get_db)):
    seller = db.query(ScrapSeller).filter(ScrapSeller.seller_id == payload.seller_id).first()
    if not seller:
        raise HTTPException(status_code=404, detail="Seller not found")

    total_amount = Decimal("0.00")
    purchase_items: List[PurchaseItem] = []

    for line in payload.items:
        item = (
            db.query(Item)
            .filter(Item.item_id == line.item_id)
            .with_for_update()
            .first()
        )
        if not item:
            raise HTTPException(status_code=404, detail=f"Item ID {line.item_id} not found")
        if item.item_type != "RAW":
            raise HTTPException(
                status_code=400,
                detail=f"Item '{item.item_name}' is {item.item_type}; only RAW items can be purchased",
            )

        amount = (line.quantity * line.rate).quantize(Decimal("0.01"))
        total_amount += amount
        item.current_stock = Decimal(item.current_stock) + line.quantity

        purchase_items.append(
            PurchaseItem(
                item_id=line.item_id,
                quantity=line.quantity,
                rate=line.rate,
                amount=amount,
            )
        )

    purchase = Purchase(
        seller_id=payload.seller_id,
        purchase_date=payload.purchase_date,
        total_amount=total_amount,
        items=purchase_items,
    )
    db.add(purchase)
    db.flush()

    if payload.paid_amount > 0:
        payment = PurchasePayment(
            purchase_id=purchase.purchase_id,
            payment_date=payload.purchase_date,
            paid_amount=min(payload.paid_amount, total_amount),
        )
        db.add(payment)

    db.commit()
    return (
        db.query(Purchase)
        .options(joinedload(Purchase.items), joinedload(Purchase.payments))
        .filter(Purchase.purchase_id == purchase.purchase_id)
        .first()
    )


@router.patch("/purchases/{purchase_id}", response_model=PurchaseResponse)
def update_purchase(purchase_id: int, payload: PurchaseUpdate, db: Session = Depends(get_db)):
    purchase = (
        db.query(Purchase)
        .options(joinedload(Purchase.items), joinedload(Purchase.payments))
        .filter(Purchase.purchase_id == purchase_id)
        .first()
    )
    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase not found")

    seller = db.query(ScrapSeller).filter(ScrapSeller.seller_id == payload.seller_id).first()
    if not seller:
        raise HTTPException(status_code=404, detail="Seller not found")

    # Reverse previous stock additions
    for old_item in purchase.items:
        inv = db.query(Item).filter(Item.item_id == old_item.item_id).with_for_update().first()
        if inv:
            inv.current_stock = max(Decimal("0.000"), Decimal(inv.current_stock) - Decimal(old_item.quantity))

    db.query(PurchaseItem).filter(PurchaseItem.purchase_id == purchase_id).delete(synchronize_session=False)
    db.query(PurchasePayment).filter(PurchasePayment.purchase_id == purchase_id).delete(synchronize_session=False)
    db.flush()

    total_amount = Decimal("0.00")
    new_items: List[PurchaseItem] = []
    for line in payload.items:
        inv = db.query(Item).filter(Item.item_id == line.item_id).with_for_update().first()
        if not inv:
            raise HTTPException(status_code=404, detail=f"Item ID {line.item_id} not found")
        amount = (line.quantity * line.rate).quantize(Decimal("0.01"))
        total_amount += amount
        inv.current_stock = Decimal(inv.current_stock) + line.quantity
        new_items.append(
            PurchaseItem(
                purchase_id=purchase_id,
                item_id=line.item_id,
                quantity=line.quantity,
                rate=line.rate,
                amount=amount,
            )
        )

    purchase.seller_id = payload.seller_id
    purchase.purchase_date = payload.purchase_date
    purchase.total_amount = total_amount
    db.add_all(new_items)

    if payload.paid_amount > 0:
        db.add(
            PurchasePayment(
                purchase_id=purchase_id,
                payment_date=payload.purchase_date,
                paid_amount=min(payload.paid_amount, total_amount),
            )
        )

    db.commit()
    db.expire_all()
    return (
        db.query(Purchase)
        .options(joinedload(Purchase.items), joinedload(Purchase.payments))
        .filter(Purchase.purchase_id == purchase_id)
        .first()
    )


@router.delete("/purchases/{purchase_id}", status_code=status.HTTP_200_OK)
def delete_purchase(purchase_id: int, db: Session = Depends(get_db)):
    purchase = db.query(Purchase).filter(Purchase.purchase_id == purchase_id).first()
    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase not found")
    db.query(PurchasePayment).filter(PurchasePayment.purchase_id == purchase_id).delete(
        synchronize_session=False
    )
    db.query(PurchaseItem).filter(PurchaseItem.purchase_id == purchase_id).delete(
        synchronize_session=False
    )
    db.delete(purchase)
    db.commit()
    return {"deleted": True, "purchase_id": purchase_id}


# ---------- Purchase Payments ----------
@router.get("/purchase-payments", response_model=List[PurchasePaymentResponse])
def list_purchase_payments(db: Session = Depends(get_db)):
    return db.query(PurchasePayment).order_by(PurchasePayment.payment_id.desc()).all()


@router.post(
    "/purchase-payments",
    response_model=PurchasePaymentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_purchase_payment(payload: PurchasePaymentCreate, db: Session = Depends(get_db)):
    purchase = db.query(Purchase).filter(Purchase.purchase_id == payload.purchase_id).first()
    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase not found")

    payment = PurchasePayment(**payload.model_dump())
    db.add(payment)
    db.commit()
    db.refresh(payment)
    return payment


# ---------- Melting Batches (Transactional Raw - / Finished +) ----------
@router.get("/melting-batches", response_model=List[MeltingBatchResponse])
def list_melting_batches(db: Session = Depends(get_db)):
    return (
        db.query(MeltingBatch)
        .options(joinedload(MeltingBatch.inputs), joinedload(MeltingBatch.outputs))
        .order_by(MeltingBatch.batch_id.desc())
        .all()
    )


@router.get("/melting-batches/{batch_id}", response_model=MeltingBatchResponse)
def get_melting_batch(batch_id: int, db: Session = Depends(get_db)):
    batch = (
        db.query(MeltingBatch)
        .options(joinedload(MeltingBatch.inputs), joinedload(MeltingBatch.outputs))
        .filter(MeltingBatch.batch_id == batch_id)
        .first()
    )
    if not batch:
        raise HTTPException(status_code=404, detail="Melting batch not found")
    return batch


@router.post(
    "/melting-batches",
    response_model=MeltingBatchResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_melting_batch(payload: MeltingBatchCreate, db: Session = Depends(get_db)):
    inputs_list: List[MeltingInput] = []
    outputs_list: List[MeltingOutput] = []

    # 1. Validate & deduct raw materials
    for inp in payload.inputs:
        item = (
            db.query(Item)
            .filter(Item.item_id == inp.item_id)
            .with_for_update()
            .first()
        )
        if not item:
            raise HTTPException(status_code=404, detail=f"Input item ID {inp.item_id} not found")
        if item.item_type != "RAW":
            raise HTTPException(
                status_code=400,
                detail=f"Input item '{item.item_name}' must be RAW",
            )
        if Decimal(item.current_stock) < inp.quantity_used:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Insufficient stock for '{item.item_name}': "
                    f"available {item.current_stock} {item.unit}, requested {inp.quantity_used} {item.unit}"
                ),
            )

        item.current_stock = Decimal(item.current_stock) - inp.quantity_used
        inputs_list.append(
            MeltingInput(item_id=inp.item_id, quantity_used=inp.quantity_used)
        )

    # 2. Add finished products
    for out in payload.outputs:
        item = (
            db.query(Item)
            .filter(Item.item_id == out.item_id)
            .with_for_update()
            .first()
        )
        if not item:
            raise HTTPException(status_code=404, detail=f"Output item ID {out.item_id} not found")
        if item.item_type != "FINISHED":
            raise HTTPException(
                status_code=400,
                detail=f"Output item '{item.item_name}' must be FINISHED",
            )

        item.current_stock = Decimal(item.current_stock) + out.quantity_produced
        outputs_list.append(
            MeltingOutput(item_id=out.item_id, quantity_produced=out.quantity_produced)
        )

    batch = MeltingBatch(
        melting_date=payload.melting_date,
        description=payload.description,
        inputs=inputs_list,
        outputs=outputs_list,
    )
    db.add(batch)
    db.commit()

    return (
        db.query(MeltingBatch)
        .options(joinedload(MeltingBatch.inputs), joinedload(MeltingBatch.outputs))
        .filter(MeltingBatch.batch_id == batch.batch_id)
        .first()
    )


@router.delete("/melting-batches/{batch_id}", status_code=status.HTTP_200_OK)
def delete_melting_batch(batch_id: int, db: Session = Depends(get_db)):
    batch = db.query(MeltingBatch).filter(MeltingBatch.batch_id == batch_id).first()
    if not batch:
        raise HTTPException(status_code=404, detail="Melting batch not found")
    db.query(MeltingInput).filter(MeltingInput.batch_id == batch_id).delete(
        synchronize_session=False
    )
    db.query(MeltingOutput).filter(MeltingOutput.batch_id == batch_id).delete(
        synchronize_session=False
    )
    db.delete(batch)
    db.commit()
    return {"deleted": True, "batch_id": batch_id}
