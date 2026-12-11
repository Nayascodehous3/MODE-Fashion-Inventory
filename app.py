
from flask import Flask, jsonify, request, send_from_directory
from dotenv import load_dotenv
from psycopg.rows import dict_row
from psycopg import errors
from decimal import Decimal, InvalidOperation
import psycopg
import os

load_dotenv()

app = Flask(__name__, static_folder=None)


# =========================
# 1. DATABASE CONNECTION
# =========================

def get_db_connection():

    return psycopg.connect(
        host=os.getenv("DB_HOST"),
        port=os.getenv("DB_PORT"),
        dbname=os.getenv("DB_NAME"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        row_factory=dict_row
    )


# =========================
# 2. SERVE FRONTEND
# =========================

@app.route("/")
def home():

    return send_from_directory(
        app.root_path, "index.html"
    )


@app.route("/style.css")
def stylesheet():

    return send_from_directory(
        app.root_path, "style.css"
    )


@app.route("/script.js")
def javascript():

    return send_from_directory(
        app.root_path, "script.js"
    )


# =========================
# 3. HEALTH CHECK
# =========================

@app.route("/api/health")
def health():

    return jsonify({
        "message": "MODE backend is running!"
    })


@app.route("/api/test-db")
def test_database():

    with get_db_connection() as connection:

        with connection.cursor() as cursor:

            cursor.execute(
                "SELECT current_database() AS database"
            )

            result = cursor.fetchone()

    return jsonify({
        "status": "success",
        "database": result["database"]
    })


# =========================
# 4. GET ALL PRODUCTS
# =========================

@app.route("/api/products", methods=["GET"])
def get_products():

    with get_db_connection() as connection:

        with connection.cursor() as cursor:

            cursor.execute("""
                SELECT
                    p.product_id AS id,
                    p.product_name AS name,
                    p.sku,
                    c.category_name AS category,
                    p.size,
                    p.color,
                    p.price,
                    p.stock_quantity AS stock,
                    p.description

                FROM products p

                JOIN categories c
                    ON p.category_id = c.category_id

                ORDER BY p.product_id
            """)

            products = cursor.fetchall()

    for product in products:

        product["price"] = float(product["price"])

    return jsonify(products)


# =========================
# 5. GET CATEGORIES
# =========================

@app.route("/api/categories", methods=["GET"])
def get_categories():

    with get_db_connection() as connection:

        with connection.cursor() as cursor:

            cursor.execute("""
                SELECT category_id, category_name
                FROM categories
                ORDER BY category_name
            """)

            categories = cursor.fetchall()

    return jsonify(categories)


# =========================
# 6. VALIDATE PRODUCT DATA
# =========================

def validate_product(data):

    if not isinstance(data, dict):
        raise ValueError("Invalid product information.")

    # REQUIRED FIELDS

    required_fields = [
        "name", "sku", "category",
        "size", "color", "price", "stock"
    ]

    for field in required_fields:

        if field not in data:
            raise ValueError(
                f"Missing required field: {field}"
            )

    # VALIDATE TEXT FIELDS

    field_limits = {
        "name": 150,
        "sku": 50,
        "category": 100,
        "size": 20,
        "color": 50
    }

    for field, max_length in field_limits.items():

        if not isinstance(data[field], str):
            raise ValueError(f"Invalid {field}.")

        data[field] = data[field].strip()

        if not data[field]:
            raise ValueError(f"{field} is required.")

        if len(data[field]) > max_length:
            raise ValueError(
                f"{field} cannot exceed "
                f"{max_length} characters."
            )

        if "\x00" in data[field]:
            raise ValueError(
                f"Invalid character in {field}."
            )

    # VALIDATE PRICE AND STOCK

    try:

        price = Decimal(str(data["price"]))
        stock = Decimal(str(data["stock"]))

        if not price.is_finite() or not stock.is_finite():
            raise ValueError("Invalid price or stock.")

        if price < 0 or stock < 0:
            raise ValueError(
                "Price and stock cannot be negative."
            )

        if stock != stock.to_integral_value():
            raise ValueError(
                "Stock must be a whole number."
            )

        if price > Decimal("99999999.99"):
            raise ValueError("Price is too large.")

        if stock > 2147483647:
            raise ValueError("Stock is too large.")

        if price != price.quantize(Decimal("0.01")):
            raise ValueError(
                "Price cannot have more than "
                "two decimal places."
            )

        data["price"] = price
        data["stock"] = int(stock)

    except InvalidOperation:

        raise ValueError("Invalid price or stock.")

    # VALIDATE DESCRIPTION

    description = data.get("description", "")

    if not isinstance(description, str):
        raise ValueError("Invalid description.")

    description = description.strip()

    if len(description) > 2000:
        raise ValueError(
            "Description cannot exceed 2000 characters."
        )

    if "\x00" in description:
        raise ValueError(
            "Invalid character in description."
        )

    data["description"] = description

    return data


# =========================
# 7. FIND CATEGORY ID
# =========================

def find_category_id(cursor, category_name):

    cursor.execute("""
        SELECT category_id
        FROM categories
        WHERE category_name = %s
    """, (category_name,))

    category = cursor.fetchone()

    if category is None:

        raise ValueError("Invalid product category.")

    return category["category_id"]


# =========================
# 8. ADD PRODUCT
# =========================

@app.route("/api/products", methods=["POST"])
def add_product():

    try:

        data = validate_product(request.get_json())

        with get_db_connection() as connection:

            with connection.cursor() as cursor:

                category_id = find_category_id(
                    cursor, data["category"]
                )

                cursor.execute("""
                    INSERT INTO products (
                        product_name,
                        sku,
                        category_id,
                        size,
                        color,
                        price,
                        stock_quantity,
                        description
                    )

                    VALUES (
                        %s, %s, %s, %s,
                        %s, %s, %s, %s
                    )

                    RETURNING product_id
                """, (
                    data["name"],
                    data["sku"],
                    category_id,
                    data["size"],
                    data["color"],
                    data["price"],
                    data["stock"],
                    data["description"]
                ))

                product = cursor.fetchone()

        return jsonify({
            "message": "Product added successfully.",
            "id": product["product_id"]
        }), 201

    except ValueError as error:

        return jsonify({
            "error": str(error)
        }), 400

    except errors.UniqueViolation:

        return jsonify({
            "error": "This SKU already exists."
        }), 409


# =========================
# 9. UPDATE PRODUCT
# =========================

@app.route("/api/products/<int:product_id>",
           methods=["PUT"])
def update_product(product_id):

    try:

        data = validate_product(request.get_json())

        with get_db_connection() as connection:

            with connection.cursor() as cursor:

                category_id = find_category_id(
                    cursor, data["category"]
                )

                cursor.execute("""
                    UPDATE products

                    SET
                        product_name = %s,
                        sku = %s,
                        category_id = %s,
                        size = %s,
                        color = %s,
                        price = %s,
                        stock_quantity = %s,
                        description = %s,
                        updated_at = CURRENT_TIMESTAMP

                    WHERE product_id = %s

                    RETURNING product_id
                """, (
                    data["name"],
                    data["sku"],
                    category_id,
                    data["size"],
                    data["color"],
                    data["price"],
                    data["stock"],
                    data["description"],
                    product_id
                ))

                product = cursor.fetchone()

                if product is None:

                    return jsonify({
                        "error": "Product not found."
                    }), 404

        return jsonify({
            "message": "Product updated successfully."
        })

    except ValueError as error:

        return jsonify({
            "error": str(error)
        }), 400

    except errors.UniqueViolation:

        return jsonify({
            "error": "This SKU already exists."
        }), 409


# =========================
# 10. DELETE PRODUCT
# =========================

@app.route("/api/products/<int:product_id>",
           methods=["DELETE"])
def delete_product(product_id):

    with get_db_connection() as connection:

        with connection.cursor() as cursor:

            cursor.execute("""
                DELETE FROM products

                WHERE product_id = %s

                RETURNING product_id
            """, (product_id,))

            product = cursor.fetchone()

            if product is None:

                return jsonify({
                    "error": "Product not found."
                }), 404

    return jsonify({
        "message": "Product deleted successfully."
    })


# =========================
# 11. DASHBOARD STATISTICS
# =========================

@app.route("/api/dashboard", methods=["GET"])
def dashboard():

    with get_db_connection() as connection:

        with connection.cursor() as cursor:

            cursor.execute("""
                SELECT

                    COUNT(*) AS total_products,

                    COALESCE(SUM(stock_quantity), 0)
                        AS total_stock,

                    COUNT(*) FILTER (
                        WHERE stock_quantity < 5
                    ) AS low_stock,

                    COALESCE(
                        SUM(price * stock_quantity), 0
                    ) AS inventory_value

                FROM products
            """)

            statistics = cursor.fetchone()

    statistics["inventory_value"] = float(
        statistics["inventory_value"]
    )

    return jsonify(statistics)


# =========================
# 12. DATABASE ERROR HANDLING
# =========================

@app.errorhandler(psycopg.Error)
def database_error(error):

    app.logger.exception("Database operation failed")

    return jsonify({
        "error": "Database operation failed."
    }), 500


# =========================
# 13. START SERVER
# =========================

# =========================
# 13. START SERVER
# =========================

if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False
    )
