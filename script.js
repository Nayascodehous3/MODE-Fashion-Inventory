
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

// =========================
// 14. SIDEBAR NAVIGATION
// =========================

const navigationButtons = document.querySelectorAll(".nav-link");
const dashboardHeader = document.querySelector(".dashboard-header");
const pageTitle = dashboardHeader.querySelector("h2");
const pageSubtitle = dashboardHeader.querySelector("p");
const statsSection = document.querySelector(".stats-grid");
const inventorySection = document.querySelector(".inventory-section");
const restockSection = document.getElementById("restockAlert");

const dynamicPage = document.createElement("section");
dynamicPage.className = "inventory-section";
dynamicPage.id = "dynamicPage";
dynamicPage.style.display = "none";

document.querySelector(".main-content").appendChild(dynamicPage);

let currentPage = "Dashboard";

function navigateTo(page) {
    currentPage = page;

    navigationButtons.forEach(button => {
        button.classList.toggle(
            "active",
            button.textContent.trim() === page
        );
    });

    statsSection.style.display = "none";
    inventorySection.style.display = "none";
    restockSection.style.display = "none";
    dynamicPage.style.display = "none";
    addProductButton.style.display = "none";

    pageTitle.textContent = page;

    switch (page) {

        case "Dashboard":
            pageTitle.textContent = "Inventory Dashboard";
            pageSubtitle.textContent =
                "Welcome back! Here's your inventory overview.";

            statsSection.style.display = "";
            inventorySection.style.display = "";
            restockSection.style.display = "";
            addProductButton.style.display = "";
            break;

        case "Products":
            pageTitle.textContent = "Product Management";
            pageSubtitle.textContent =
                "Manage your fashion product collection.";

            inventorySection.style.display = "";
            addProductButton.style.display = "";
            displayProducts();
            break;

        case "Inventory":
            pageTitle.textContent = "Inventory Management";
            pageSubtitle.textContent =
                "Monitor stock levels and product availability.";

            statsSection.style.display = "";
            inventorySection.style.display = "";
            restockSection.style.display = "";
            displayProducts();
            break;

        case "Categories":
            pageSubtitle.textContent =
                "Organize your fashion inventory by category.";

            dynamicPage.style.display = "";
            renderCategories();
            break;

        case "Reports":
            pageSubtitle.textContent =
                "Review inventory performance and valuation.";

            statsSection.style.display = "";
            dynamicPage.style.display = "";
            renderReports();
            break;

        case "Settings":
            pageSubtitle.textContent =
                "Manage your MODE display preferences.";

            dynamicPage.style.display = "";
            renderSettings();
            break;
    }
}

navigationButtons.forEach(button => {
    button.addEventListener("click", function () {
        navigateTo(this.textContent.trim());
    });
});

// =========================
// 15. CATEGORY MANAGEMENT
// =========================

function renderCategories() {
    dynamicPage.innerHTML = `
        <h2>Product Categories</h2>
        <div id="categoryCards" class="stats-grid"></div>
    `;

    const categories = [
        "Tops",
        "Bottoms",
        "Dresses",
        "Shoes",
        "Accessories",
        "Outerwear"
    ];

    const container = document.getElementById("categoryCards");

    categories.forEach(category => {
        const items = products.filter(
            product => product.category === category
        );

        const card = document.createElement("div");
        card.className = "stat-card";

        const title = document.createElement("p");
        title.textContent = category;

        const count = document.createElement("h2");
        count.textContent = items.length;

        const button = document.createElement("button");
        button.className = "secondary-button";
        button.textContent = "View Products";

        button.addEventListener("click", () => {
            navigateTo("Products");
            searchInput.value = "";
            categoryFilter.value = category;
            displayProducts();
        });

        card.append(title, count, button);
        container.appendChild(card);
    });
}

// =========================
// 16. INVENTORY REPORTS
// =========================

function renderReports() {
    dynamicPage.innerHTML = `
        <h2>Inventory Report</h2>

        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>Category</th>
                        <th>Products</th>
                        <th>Total Stock</th>
                        <th>Inventory Value</th>
                    </tr>
                </thead>
                <tbody id="reportTableBody"></tbody>
            </table>
        </div>
    `;

    const categories = [...new Set(
        products.map(product => product.category)
    )];

    const tableBody = document.getElementById("reportTableBody");

    categories.forEach(category => {
        const items = products.filter(
            product => product.category === category
        );

        const stock = items.reduce(
            (sum, product) => sum + Number(product.stock), 0
        );

        const value = items.reduce(
            (sum, product) =>
                sum + Number(product.price) * Number(product.stock),
            0
        );

        const row = document.createElement("tr");

        [
            category,
            items.length,
            stock,
            value.toLocaleString("en-US", {
                style: "currency",
                currency: "USD"
            })
        ].forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        tableBody.appendChild(row);
    });
}

// =========================
// 17. APPLICATION SETTINGS
// =========================

function renderSettings() {
    dynamicPage.innerHTML = `
        <h2>Application Settings</h2>

        <div class="stat-card">
            <h3>General Preferences</h3>

            <p>Application: MODE.</p>
            <p>Version: 1.0</p>
            <p>Currency: USD</p>
            <p>Low Stock Threshold: 5 units</p>

            <label>
                <input type="checkbox" id="compactMode">
                Compact table display
            </label>

            <br><br>

            <button id="saveSettings" class="primary-button">
                Save Preferences
            </button>
        </div>

        <br>

        <div class="stat-card">
            <h3>System Information</h3>
            <p>Backend: Python Flask</p>
            <p>Database: PostgreSQL</p>
            <p>Automated Tests: 17 passed</p>
            <p>Developer: Anaya Efferson</p>
        </div>
    `;

    const compactMode = document.getElementById("compactMode");

    compactMode.checked =
        localStorage.getItem("modeCompact") === "true";

    document.getElementById("saveSettings")
        .addEventListener("click", () => {

            localStorage.setItem(
                "modeCompact",
                String(compactMode.checked)
            );

            applyDisplayPreferences();

            showNotification("Preferences saved successfully.");
        });
}

function applyDisplayPreferences() {
    document.body.classList.toggle(
        "compact-mode",
        localStorage.getItem("modeCompact") === "true"
    );
}

applyDisplayPreferences();

// Refresh generated pages when product data changes.
const originalLoadProducts = loadProducts;

loadProducts = async function () {
    const result = await originalLoadProducts();

    if (result) {
        if (currentPage === "Categories") renderCategories();
        if (currentPage === "Reports") renderReports();
    }

    return result;
};
