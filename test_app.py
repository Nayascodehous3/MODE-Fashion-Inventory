
# =========================
# MODE. INVENTORY SYSTEM
# AUTOMATED API TESTING
# =========================

import pytest
from uuid import uuid4
from app import app


# CREATE TEST CLIENT

@pytest.fixture
def client():

    app.config["TESTING"] = True

    with app.test_client() as client:

        yield client


# CREATE TEMPORARY TEST PRODUCT

@pytest.fixture
def test_product(client):

    product = {
        "name": "Automated Test Jacket",
        "sku": "TEST-" + uuid4().hex[:12],
        "category": "Outerwear",
        "size": "M",
        "color": "Black",
        "price": 50.00,
        "stock": 10,
        "description": "Temporary automated test product"
    }

    response = client.post(
        "/api/products",
        json=product
    )

    assert response.status_code == 201

    product_id = response.get_json()["id"]

    try:

        yield product_id, product

    finally:

        response = client.delete(
            f"/api/products/{product_id}"
        )

        assert response.status_code in (200, 404)


# TEST 1: SERVER HEALTH

def test_health(client):

    response = client.get("/api/health")

    assert response.status_code == 200


# TEST 2: DATABASE CONNECTION

def test_database(client):

    response = client.get("/api/test-db")

    assert response.status_code == 200

    assert response.get_json()["status"] == "success"


# TEST 3: GET PRODUCTS

def test_get_products(client):

    response = client.get("/api/products")

    assert response.status_code == 200

    assert isinstance(response.get_json(), list)


# TEST 4: GET CATEGORIES

def test_categories(client):

    response = client.get("/api/categories")

    assert response.status_code == 200

    categories = response.get_json()

    assert len(categories) >= 6


# TEST 5: DASHBOARD STATISTICS

def test_dashboard(client):

    response = client.get("/api/dashboard")

    assert response.status_code == 200

    data = response.get_json()

    assert "total_products" in data
    assert "total_stock" in data
    assert "low_stock" in data
    assert "inventory_value" in data


# TEST 6: ADD PRODUCT

def test_add_product(client, test_product):

    product_id, product = test_product

    response = client.get("/api/products")

    products = response.get_json()

    assert any(
        item["id"] == product_id
        for item in products
    )


# TEST 7: UPDATE PRODUCT

def test_update_product(client, test_product):

    product_id, product = test_product

    product["stock"] = 3

    response = client.put(
        f"/api/products/{product_id}",
        json=product
    )

    assert response.status_code == 200

    products = client.get("/api/products").get_json()

    updated = next(
        item for item in products
        if item["id"] == product_id
    )

    assert updated["stock"] == 3


# TEST 8: DUPLICATE SKU

def test_duplicate_sku(client, test_product):

    product_id, product = test_product

    response = client.post(
        "/api/products",
        json=product
    )

    assert response.status_code == 409


# TEST 9: NEGATIVE STOCK

def test_negative_stock(client, test_product):

    product_id, product = test_product

    product["stock"] = -5

    response = client.put(
        f"/api/products/{product_id}",
        json=product
    )

    assert response.status_code == 400


# TEST 10: NEGATIVE PRICE

def test_negative_price(client, test_product):

    product_id, product = test_product

    product["price"] = -50

    response = client.put(
        f"/api/products/{product_id}",
        json=product
    )

    assert response.status_code == 400


# TEST 11: MISSING REQUIRED FIELD

def test_missing_field(client, test_product):

    product_id, product = test_product

    del product["name"]

    response = client.put(
        f"/api/products/{product_id}",
        json=product
    )

    assert response.status_code == 400


# TEST 12: DELETE PRODUCT

def test_delete_product(client, test_product):

    product_id, product = test_product

    response = client.delete(
        f"/api/products/{product_id}"
    )

    assert response.status_code == 200

    products = client.get("/api/products").get_json()

    assert not any(
        item["id"] == product_id
        for item in products
    )

# TEST 13: PRODUCT NAME TOO LONG

def test_long_product_name(client, test_product):

    product_id, product = test_product

    product["name"] = "A" * 151

    response = client.put(
        f"/api/products/{product_id}",
        json=product
    )

    assert response.status_code == 400


# TEST 14: SKU TOO LONG

def test_long_sku(client, test_product):

    product_id, product = test_product

    product["sku"] = "A" * 51

    response = client.put(
        f"/api/products/{product_id}",
        json=product
    )

    assert response.status_code == 400


# TEST 15: DECIMAL STOCK

def test_decimal_stock(client, test_product):

    product_id, product = test_product

    product["stock"] = 2.5

    response = client.put(
        f"/api/products/{product_id}",
        json=product
    )

    assert response.status_code == 400


# TEST 16: INVALID PRICE PRECISION

def test_price_precision(client, test_product):

    product_id, product = test_product

    product["price"] = 25.999

    response = client.put(
        f"/api/products/{product_id}",
        json=product
    )

    assert response.status_code == 400


# TEST 17: DESCRIPTION TOO LONG

def test_long_description(client, test_product):

    product_id, product = test_product

    product["description"] = "A" * 2001

    response = client.put(
        f"/api/products/{product_id}",
        json=product
    )

    assert response.status_code == 400
