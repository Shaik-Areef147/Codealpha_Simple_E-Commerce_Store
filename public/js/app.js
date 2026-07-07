const state = {
  products: [],
  cart: JSON.parse(localStorage.getItem("cart") || "[]"),
  user: null
};

const productGrid = document.querySelector("#product-grid");
const categoryFilter = document.querySelector("#category-filter");
const searchInput = document.querySelector("#search");
const cartCount = document.querySelector("#cart-count");
const cartItems = document.querySelector("#cart-items");
const cartTotal = document.querySelector("#cart-total");
const ordersList = document.querySelector("#orders-list");
const toast = document.querySelector("#toast");

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    credentials: "same-origin",
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Something went wrong.");
  return data;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 3200);
}

function saveCart() {
  localStorage.setItem("cart", JSON.stringify(state.cart));
  renderCart();
}

function getCartProduct(item) {
  return state.products.find((product) => product.id === item.productId);
}

function openModal(id) {
  const modal = document.querySelector(`#${id}`);
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
}

function closeModal(id) {
  const modal = document.querySelector(`#${id}`);
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

function renderProducts() {
  const search = searchInput.value.trim().toLowerCase();
  const category = categoryFilter.value;
  const products = state.products.filter((product) => {
    const matchesSearch = `${product.name} ${product.description} ${product.category}`.toLowerCase().includes(search);
    const matchesCategory = category === "All" || product.category === category;
    return matchesSearch && matchesCategory;
  });

  productGrid.innerHTML = products
    .map(
      (product) => `
        <article class="product-card">
          <img src="${product.image}" alt="${product.name}">
          <div class="content">
            <div class="meta">
              <span>${product.category}</span>
              <span>${product.stock} in stock</span>
            </div>
            <h3>${product.name}</h3>
            <strong class="price">${money.format(product.price)}</strong>
            <div class="card-actions">
              <button class="secondary" data-detail="${product.id}">Details</button>
              <button class="primary" data-add="${product.id}" ${product.stock < 1 ? "disabled" : ""}>Add to cart</button>
            </div>
          </div>
        </article>
      `
    )
    .join("");

  if (products.length === 0) {
    productGrid.innerHTML = `<div class="empty-state">No products found. Try another search.</div>`;
  }
}

function renderCategories() {
  const categories = [...new Set(state.products.map((product) => product.category))];
  categoryFilter.innerHTML = `<option value="All">All categories</option>${categories
    .map((category) => `<option value="${category}">${category}</option>`)
    .join("")}`;
}

function addToCart(productId) {
  const product = state.products.find((item) => item.id === productId);
  const existing = state.cart.find((item) => item.productId === productId);
  if (!product || product.stock < 1) return;

  if (existing) {
    if (existing.quantity >= product.stock) {
      showToast("No more stock available for this item.");
      return;
    }
    existing.quantity += 1;
  } else {
    state.cart.push({ productId, quantity: 1 });
  }

  saveCart();
  showToast(`${product.name} added to cart.`);
}

function changeQuantity(productId, amount) {
  const item = state.cart.find((entry) => entry.productId === productId);
  const product = state.products.find((entry) => entry.id === productId);
  if (!item || !product) return;
  item.quantity += amount;
  if (item.quantity < 1) state.cart = state.cart.filter((entry) => entry.productId !== productId);
  if (item.quantity > product.stock) item.quantity = product.stock;
  saveCart();
}

function renderCart() {
  const rows = state.cart
    .map((item) => ({ item, product: getCartProduct(item) }))
    .filter((row) => row.product);

  cartCount.textContent = rows.reduce((sum, row) => sum + row.item.quantity, 0);
  cartItems.innerHTML = rows.length
    ? rows
        .map(
          ({ item, product }) => `
            <div class="cart-row">
              <div>
                <strong>${product.name}</strong>
                <div class="meta">${money.format(product.price)} each</div>
              </div>
              <div class="quantity">
                <button type="button" data-qty="${product.id}" data-amount="-1">-</button>
                <strong>${item.quantity}</strong>
                <button type="button" data-qty="${product.id}" data-amount="1">+</button>
              </div>
            </div>
          `
        )
        .join("")
    : `<div class="empty-state">Your cart is empty.</div>`;

  const total = rows.reduce((sum, row) => sum + row.product.price * row.item.quantity, 0);
  cartTotal.textContent = money.format(total);
}

async function showProductDetail(productId) {
  const product = await api(`/api/products/${productId}`);
  document.querySelector("#product-detail").innerHTML = `
    <div class="product-detail">
      <img src="${product.image}" alt="${product.name}">
      <div>
        <p class="eyebrow">${product.category}</p>
        <h2>${product.name}</h2>
        <p>${product.description}</p>
        <p><strong class="price">${money.format(product.price)}</strong></p>
        <p>${product.stock} available</p>
        <button class="primary" data-add="${product.id}">Add to cart</button>
      </div>
    </div>
  `;
  openModal("product-modal");
}

async function loadUser() {
  const data = await api("/api/auth/me");
  state.user = data.user;
  document.querySelector("#auth-button").textContent = state.user ? `Logout (${state.user.name})` : "Login";
  loadOrders();
}

async function loadProducts() {
  state.products = await api("/api/products");
  renderCategories();
  renderProducts();
  renderCart();
}

async function loadOrders() {
  if (!state.user) {
    ordersList.innerHTML = `<div class="empty-state">Login to see your orders.</div>`;
    return;
  }

  try {
    const orders = await api("/api/orders");
    ordersList.innerHTML = orders.length
      ? orders
          .map(
            (order) => `
              <article class="order">
                <div class="meta">
                  <strong>Order #${order.id}</strong>
                  <span>${new Date(order.created_at).toLocaleString()}</span>
                </div>
                <p>Status: <strong>${order.status}</strong></p>
                <p>Total: <strong>${money.format(order.total)}</strong></p>
                <p>${order.items.map((item) => `${item.quantity} x ${item.name}`).join(", ")}</p>
              </article>
            `
          )
          .join("")
      : `<div class="empty-state">No orders yet. Your first checkout will appear here.</div>`;
  } catch (error) {
    ordersList.innerHTML = `<div class="empty-state">${error.message}</div>`;
  }
}

document.addEventListener("click", async (event) => {
  const addId = event.target.dataset.add;
  const detailId = event.target.dataset.detail;
  const closeId = event.target.dataset.close;
  const qtyId = event.target.dataset.qty;

  if (addId) addToCart(Number(addId));
  if (detailId) showProductDetail(Number(detailId)).catch((error) => showToast(error.message));
  if (closeId) closeModal(closeId);
  if (qtyId) changeQuantity(Number(qtyId), Number(event.target.dataset.amount));

  if (event.target.id === "open-cart") openModal("cart-modal");

  if (event.target.id === "auth-button") {
    if (state.user) {
      await api("/api/auth/logout", { method: "POST" });
      state.user = null;
      showToast("Logged out.");
      loadUser();
    } else {
      openModal("auth-modal");
    }
  }

  if (event.target.dataset.authTab) {
    const tab = event.target.dataset.authTab;
    document.querySelectorAll(".tab").forEach((button) => button.classList.toggle("active", button.dataset.authTab === tab));
    document.querySelector("#login-form").classList.toggle("hidden", tab !== "login");
    document.querySelector("#register-form").classList.toggle("hidden", tab !== "register");
  }
});

searchInput.addEventListener("input", renderProducts);
categoryFilter.addEventListener("change", renderProducts);

document.querySelector("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.target);
  try {
    const data = await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(Object.fromEntries(form))
    });
    state.user = data.user;
    event.target.reset();
    closeModal("auth-modal");
    showToast(data.message);
    loadUser();
  } catch (error) {
    showToast(error.message);
  }
});

document.querySelector("#register-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.target);
  try {
    const data = await api("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(Object.fromEntries(form))
    });
    state.user = data.user;
    event.target.reset();
    closeModal("auth-modal");
    showToast(data.message);
    loadUser();
  } catch (error) {
    showToast(error.message);
  }
});

document.querySelector("#checkout-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!state.user) {
    closeModal("cart-modal");
    openModal("auth-modal");
    showToast("Login before placing an order.");
    return;
  }

  const form = new FormData(event.target);
  try {
    const data = await api("/api/orders", {
      method: "POST",
      body: JSON.stringify({
        ...Object.fromEntries(form),
        items: state.cart
      })
    });
    state.cart = [];
    saveCart();
    event.target.reset();
    closeModal("cart-modal");
    showToast(`${data.message} Order #${data.orderId}`);
    await loadProducts();
    await loadOrders();
  } catch (error) {
    showToast(error.message);
  }
});

Promise.all([loadProducts(), loadUser()]).catch((error) => showToast(error.message));
