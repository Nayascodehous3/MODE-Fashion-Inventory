
// =========================
// MODE. INVENTORY SYSTEM
// FULL-STACK VERSION
// =========================


// 1. GET HTML ELEMENTS

const addProductButton = document.getElementById("addProductButton");
const productModal = document.getElementById("productModal");
const closeModal = document.getElementById("closeModal");
const cancelButton = document.getElementById("cancelButton");
const productForm = document.getElementById("productForm");
const productTableBody = document.getElementById("productTableBody");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");

const totalProducts = document.getElementById("totalProducts");
const totalStock = document.getElementById("totalStock");
const lowStock = document.getElementById("lowStock");
const inventoryValue = document.getElementById("inventoryValue");


// 2. APPLICATION STATE

let products = [];
let editingId = null;
let saving = false;

const LOW_STOCK_THRESHOLD = 5;
const API_URL = "/api/products";


// 3. API REQUEST HELPER

async function apiRequest(url, options = {}) {

    const response = await fetch(url, options);

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            data.error || "Something went wrong."
        );

    }

    return data;

}




// =========================
// 4. LOAD PRODUCTS FROM POSTGRESQL
// =========================

async function loadProducts() {

    try {

        products = await apiRequest(API_URL);

        displayProducts();

        updateRestockAlert();

        await updateDashboard();

        return true;

    } catch (error) {

        console.error(error);

        showNotification(
            "Unable to load inventory: " + error.message,
            "error"
        );

        return false;
    }
}


// =========================
// 5. OPEN PRODUCT FORM
// =========================

function openProductForm() {

    editingId = null;

    productForm.reset();

    document.getElementById("modalTitle").textContent =
        "Add New Product";

    productForm.querySelector(
        'button[type="submit"]'
    ).textContent = "Save Product";

    productModal.hidden = false;

    document.getElementById("productName").focus();
}


// 6. CLOSE PRODUCT FORM

function closeProductForm() {

    productModal.hidden = true;

    editingId = null;

    productForm.reset();

    addProductButton.focus();

}


// 7. EVENT LISTENERS

addProductButton.addEventListener("click", openProductForm);

closeModal.addEventListener("click", closeProductForm);

cancelButton.addEventListener("click", closeProductForm);

searchInput.addEventListener("input", displayProducts);

categoryFilter.addEventListener("change", displayProducts);


productModal.addEventListener("click", function(event) {

    if (event.target === productModal && !saving) {

        closeProductForm();

    }

});


document.addEventListener("keydown", function(event) {

    if (
        event.key === "Escape" &&
        !productModal.hidden &&
        !saving
    ) {

        closeProductForm();

    }

});



// =========================
// 8. ADD OR UPDATE PRODUCT
// =========================

productForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    if (saving) return;

    const product = {

        name: document.getElementById("productName").value.trim(),

        sku: document.getElementById("productSKU").value.trim(),

        category: document.getElementById("productCategory").value,

        size: document.getElementById("productSize").value.trim(),

        color: document.getElementById("productColor").value.trim(),

        price: Number(
            document.getElementById("productPrice").value
        ),

        stock: Number(
            document.getElementById("productStock").value
        ),

        description: document.getElementById(
            "productDescription"
        ).value.trim()
    };

    const isEditing = editingId !== null;

    const url = isEditing
        ? API_URL + "/" + editingId
        : API_URL;

    const method = isEditing ? "PUT" : "POST";

    const submitButton = productForm.querySelector(
        'button[type="submit"]'
    );

    saving = true;

    submitButton.disabled = true;
    closeModal.disabled = true;
    cancelButton.disabled = true;

    try {

        await apiRequest(url, {

            method: method,

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(product)
        });

        closeProductForm();

        const refreshed = await loadProducts();

        if (refreshed) {

            showNotification(
                isEditing
                    ? "Product updated successfully."
                    : "Product added successfully."
            );

        } else {

            showNotification(
                "Product saved, but inventory could not refresh.",
                "error"
            );
        }

    } catch (error) {

        showNotification(error.message, "error");

        console.error(error);

    } finally {

        saving = false;

        submitButton.disabled = false;
        closeModal.disabled = false;
        cancelButton.disabled = false;
    }
});

// 9. DISPLAY AND FILTER PRODUCTS

function displayProducts() {

    productTableBody.innerHTML = "";

    const searchTerm =
        searchInput.value.toLowerCase().trim();

    const selectedCategory =
        categoryFilter.value;


    const filteredProducts = products.filter(function(product) {

        const matchesSearch = [

            product.name,
            product.sku,
            product.category,
            product.color,
            product.size

        ].some(function(value) {

            return String(value)
                .toLowerCase()
                .includes(searchTerm);

        });

        const matchesCategory =

            selectedCategory === "all" ||
            product.category === selectedCategory;

        return matchesSearch && matchesCategory;

    });


    if (products.length === 0) {

        productTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">
                    <h3>No products added yet</h3>
                    <p>Add your first product to get started.</p>
                </td>
            </tr>
        `;

        return;

    }


    if (filteredProducts.length === 0) {

        productTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">
                    <h3>No matching products</h3>
                    <p>Try a different search or category.</p>
                </td>
            </tr>
        `;

        return;

    }


    filteredProducts.forEach(function(product) {

        const row = document.createElement("tr");

        const values = [

            product.name,
            product.sku,
            product.category,
            product.size,
            "$" + Number(product.price).toFixed(2),
            product.stock

        ];


        values.forEach(function(value, columnIndex) {

            const cell = document.createElement("td");

            cell.textContent = value;

            if (columnIndex === 5) {

                if (product.stock === 0) {

                    cell.className = "stock-out";

                    cell.textContent = "0 - Out of Stock";

                } else if (
                    product.stock < LOW_STOCK_THRESHOLD
                ) {

                    cell.className = "stock-low";

                    cell.textContent =
                        product.stock + " - Low Stock";

                } else {

                    cell.className = "stock-available";

                }

            }

            row.appendChild(cell);

        });


        // ACTIONS COLUMN

        const actionsCell = document.createElement("td");

        actionsCell.className = "actions-cell";


        // EDIT BUTTON

        const editButton = document.createElement("button");

        editButton.textContent = "Edit";

        editButton.className = "edit-button";

        editButton.addEventListener("click", function() {

            editProduct(product.id);

        });


        // DELETE BUTTON

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";

        deleteButton.className = "delete-button";

        deleteButton.addEventListener("click", function() {

            deleteProduct(product.id);

        });


        actionsCell.appendChild(editButton);

        actionsCell.appendChild(deleteButton);

        row.appendChild(actionsCell);

        productTableBody.appendChild(row);

    });

}


// 10. EDIT EXISTING PRODUCT

function editProduct(id) {

    const product = products.find(function(item) {

        return item.id === id;

    });

    if (!product) return;

    editingId = id;

    document.getElementById("modalTitle").textContent =
        "Edit Product";

    productForm.querySelector('button[type="submit"]')
        .textContent = "Save Changes";

    document.getElementById("productName").value =
        product.name;

    document.getElementById("productSKU").value =
        product.sku;

    document.getElementById("productCategory").value =
        product.category;

    document.getElementById("productSize").value =
        product.size;

    document.getElementById("productColor").value =
        product.color;

    document.getElementById("productPrice").value =
        product.price;

    document.getElementById("productStock").value =
        product.stock;

    document.getElementById("productDescription").value =
        product.description || "";

    productModal.hidden = false;

    document.getElementById("productName").focus();

}



// =========================
// 11. DELETE EXISTING PRODUCT
// =========================

async function deleteProduct(id) {

    const product = products.find(function (item) {

        return item.id === id;
    });

    if (!product) return;

    const confirmed = confirm(
        "Are you sure you want to delete " +
        product.name + "?"
    );

    if (!confirmed) return;

    try {

        await apiRequest(API_URL + "/" + id, {

            method: "DELETE"
        });

        const refreshed = await loadProducts();

        if (refreshed) {

            showNotification(
                "Product deleted successfully."
            );

        } else {

            showNotification(
                "Product deleted, but inventory could not refresh.",
                "error"
            );
        }

    } catch (error) {

        showNotification(error.message, "error");

        console.error(error);
    }
}


// 12. UPDATE DASHBOARD

async function updateDashboard() {

    const statistics = await apiRequest("/api/dashboard");

    totalProducts.textContent =
        statistics.total_products;

    totalStock.textContent =
        statistics.total_stock;

    lowStock.textContent =
        statistics.low_stock;

    inventoryValue.textContent =
        Number(statistics.inventory_value).toLocaleString(
            "en-US",
            {
                style: "currency",
                currency: "USD"
            }
        );

}


// =========================
// NOTIFICATION FUNCTION
// =========================

let notificationTimer;

function showNotification(message, type = "success") {

    const notification =
        document.getElementById("notification");

    clearTimeout(notificationTimer);

    notification.textContent = message;

    notification.className = "notification " + type;

    notification.hidden = false;

    notificationTimer = setTimeout(function () {

        notification.hidden = true;

    }, 3500);
}


// =========================
// AUTOMATIC RESTOCK REMINDER
// =========================

function updateRestockAlert() {

    const restockAlert =
        document.getElementById("restockAlert");

    const restockMessage =
        document.getElementById("restockMessage");

    const lowStockProducts = products.filter(
        function (product) {

            return product.stock < LOW_STOCK_THRESHOLD;
        }
    );

    if (lowStockProducts.length === 0) {

        restockAlert.hidden = true;

        return;
    }

    const productNames = lowStockProducts.map(
        function (product) {

            return product.name +
                " (" + product.stock + " units)";
        }
    );

    restockMessage.textContent =
        lowStockProducts.length +
        " product(s) require restocking: " +
        productNames.join(", ");

    restockAlert.hidden = false;
}

// 13. LOAD INVENTORY ON PAGE START

loadProducts();
