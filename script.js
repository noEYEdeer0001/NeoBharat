/* ================= NEOBHARAT FRONTEND INTEGRATION ================= */

// Initialize the app
document.addEventListener('DOMContentLoaded', function() {
  // Update UI based on auth state
  updateAuthUI();
  
  // Load products if on products page
  if (document.getElementById('productsGrid')) {
    loadProducts();
  }
  
  // Load cart if on cart page
  if (document.getElementById('cartItems')) {
    loadCart();
  }
});

/* ================= AUTH UI ================= */

function updateAuthUI() {
  const user = getCurrentUser();
  const authButton = document.getElementById('authButton');
  const userDisplay = document.getElementById('userDisplay');
  
  if (isLoggedIn() && user) {
    // Show user name and logout button
    if (authButton) {
      authButton.outerHTML = `<button class="nav-btn" onclick="logoutUser()">Logout</button>`;
    }
    if (userDisplay) {
      userDisplay.textContent = `Welcome, ${user.name}`;
    }
  }
}

function showLoginModal() {
  const modal = document.getElementById('authModal');
  if (modal) {
    modal.style.display = 'block';
    document.getElementById('authTab').value = 'login';
    toggleAuthTab('login');
  }
}

function hideLoginModal() {
  const modal = document.getElementById('authModal');
  if (modal) {
    modal.style.display = 'none';
  }
}

function toggleAuthTab(tab) {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const loginTab = document.getElementById('loginTab');
  const registerTab = document.getElementById('registerTab');
  
  if (tab === 'login') {
    loginForm.style.display = 'block';
    registerForm.style.display = 'none';
    loginTab.classList.add('active');
    registerTab.classList.remove('active');
  } else {
    loginForm.style.display = 'none';
    registerForm.style.display = 'block';
    loginTab.classList.remove('active');
    registerTab.classList.add('active');
  }
}

async function handleLogin(event) {
  event.preventDefault();
  
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;
  const loginBtn = document.getElementById('loginBtn');
  
  if (!email || !password) {
    showError('Please enter email and password');
    return;
  }
  
  // Disable button during request
  loginBtn.disabled = true;
  loginBtn.textContent = 'Logging in...';
  
  const result = await loginUser(email, password);
  
  loginBtn.disabled = false;
  loginBtn.textContent = 'Login';
  
  if (result.success) {
    showSuccess('Login successful!');
    hideLoginModal();
    updateAuthUI();
    
    // Sync local cart with backend
    await syncLocalCartWithBackend();
    
    // Reload cart if on cart page
    if (document.getElementById('cartItems')) {
      loadCart();
    }
    
    // Update cart count
    updateCartCount();
  } else {
    showError(result.message);
  }
}

async function handleRegister(event) {
  event.preventDefault();
  
  const name = document.getElementById('registerName').value;
  const email = document.getElementById('registerEmail').value;
  const password = document.getElementById('registerPassword').value;
  const confirmPassword = document.getElementById('registerConfirmPassword').value;
  const registerBtn = document.getElementById('registerBtn');
  
  if (!name || !email || !password) {
    showError('Please fill in all fields');
    return;
  }
  
  if (password !== confirmPassword) {
    showError('Passwords do not match');
    return;
  }
  
  if (password.length < 6) {
    showError('Password must be at least 6 characters');
    return;
  }
  
  // Disable button during request
  registerBtn.disabled = true;
  registerBtn.textContent = 'Registering...';
  
  const result = await registerUser(name, email, password);
  
  registerBtn.disabled = false;
  registerBtn.textContent = 'Register';
  
  if (result.success) {
    showSuccess('Registration successful!');
    hideLoginModal();
    updateAuthUI();
    
    // Update cart count
    updateCartCount();
  } else {
    showError(result.message);
  }
}

function logoutUser() {
  // Clear everything
  removeAuthToken();
  removeCurrentUser();
  localStorage.removeItem('cart');
  
  // Reload page to reset UI
  window.location.reload();
}

/* ================= PRODUCTS ================= */

async function loadProducts(filters = {}) {
  const productsGrid = document.getElementById('productsGrid');
  if (!productsGrid) return;
  
  // Show loading state
  productsGrid.innerHTML = '<div class="loading">Loading products...</div>';
  
  const result = await fetchProducts(filters);
  
  if (result.success && result.data.length > 0) {
    renderProducts(result.data);
  } else if (result.success && result.data.length === 0) {
    productsGrid.innerHTML = '<p class="no-products">No products found.</p>';
  } else {
    productsGrid.innerHTML = `<p class="error">Error: ${result.message}</p>`;
  }
}

function renderProducts(products) {
  const productsGrid = document.getElementById('productsGrid');
  if (!productsGrid) return;
  
  productsGrid.innerHTML = products.map(product => `
    <div class="product-card" data-product-id="${product._id}">
      <img src="${product.image}" alt="${product.name}" onerror="this.src='https://via.placeholder.com/300x200?text=Product+Image'">
      <div class="product-content">
        <h3>${product.name}</h3>
        <p>${product.description}</p>
        <div class="product-meta">
          <span class="category">${product.category}</span>
          <span class="rating">★ ${product.rating || '0'}</span>
        </div>
        <div class="price-row">
          <span class="price">₹${product.price}</span>
          <button class="buy-btn" onclick="handleAddToCart('${product._id}', '${product.name}', ${product.price})">
            ${product.stock > 0 ? 'Buy Now' : 'Out of Stock'}
          </button>
        </div>
      </div>
    </div>
  `).join('');
}

/* ================= CART SYSTEM ================= */

async function handleAddToCart(productId, name, price) {
  // Check if user is logged in
  if (!isLoggedIn()) {
    showError('Please login to add items to cart');
    showLoginModal();
    return;
  }
  
  // Add to backend cart
  const result = await addToCartBackend(productId, 1);
  
  if (result.success) {
    showSuccess(`${name} added to cart!`);
    updateCartCount();
  } else {
    showError(result.message);
  }
}

async function updateCartCount() {
  const count = document.getElementById('cartCount');
  if (!count) return;
  
  const result = await getCart();
  
  if (result.success) {
    const cart = result.data;
    if (cart.isLocal) {
      count.innerText = cart.items.length;
    } else {
      count.innerText = cart.items.reduce((total, item) => total + item.quantity, 0);
    }
  } else {
    // Fallback to localStorage
    const localCart = JSON.parse(localStorage.getItem('cart')) || [];
    count.innerText = localCart.length;
  }
}

async function loadCart() {
  const cartItems = document.getElementById('cartItems');
  const cartTotal = document.getElementById('cartTotal');
  if (!cartItems) return;
  
  // Check if user is logged in
  if (!isLoggedIn()) {
    // Load from localStorage
    loadLocalCart();
    return;
  }
  
  // Show loading
  cartItems.innerHTML = '<div class="loading">Loading cart...</div>';
  
  const result = await getCart();
  
  if (result.success) {
    const cart = result.data;
    
    if (cart.isLocal) {
      loadLocalCart();
    } else {
      renderCart(cart.items);
    }
  } else {
    cartItems.innerHTML = `<p class="error">Error loading cart: ${result.message}</p>`;
  }
}

function loadLocalCart() {
  const cartItems = document.getElementById('cartItems');
  const cartTotal = document.getElementById('cartTotal');
  const localCart = JSON.parse(localStorage.getItem('cart')) || [];
  
  if (localCart.length === 0) {
    cartItems.innerHTML = '<p class="empty-cart">Your cart is empty. <a href="products.html">Start shopping!</a></p>';
    if (cartTotal) cartTotal.innerHTML = '<h2>Total: ₹0</h2>';
    return;
  }
  
  let total = 0;
  cartItems.innerHTML = localCart.map((item, index) => {
    const price = item.price || 0;
    total += price;
    return `
      <div class="cart-item">
        <div class="cart-item-info">
          <h4>${item.name || 'Product'}</h4>
          <span class="cart-item-price">₹${price}</span>
        </div>
        <button class="remove-btn" onclick="handleRemoveFromCart(${index})">Remove</button>
      </div>
    `;
  }).join('');
  
  if (cartTotal) cartTotal.innerHTML = `<h2>Total: ₹${total}</h2>`;
}

function renderCart(items) {
  const cartItems = document.getElementById('cartItems');
  const cartTotal = document.getElementById('cartTotal');
  
  if (!items || items.length === 0) {
    cartItems.innerHTML = '<p class="empty-cart">Your cart is empty. <a href="products.html">Start shopping!</a></p>';
    if (cartTotal) cartTotal.innerHTML = '<h2>Total: ₹0</h2>';
    return;
  }
  
  let total = 0;
  cartItems.innerHTML = items.map(item => {
    const product = item.product || {};
    const price = product.price || 0;
    const quantity = item.quantity || 1;
    const subtotal = price * quantity;
    total += subtotal;
    
    return `
      <div class="cart-item" data-product-id="${product._id}">
        <div class="cart-item-image">
          <img src="${product.image || 'https://via.placeholder.com/100x100'}" alt="${product.name || 'Product'}" 
               onerror="this.src='https://via.placeholder.com/100x100?text=Product'">
        </div>
        <div class="cart-item-info">
          <h4>${product.name || 'Product'}</h4>
          <p>${product.description || ''}</p>
          <span class="cart-item-price">₹${price} x ${quantity} = ₹${subtotal}</span>
        </div>
        <div class="cart-item-actions">
          <button class="remove-btn" onclick="handleRemoveFromCart('${product._id}')">Remove</button>
        </div>
      </div>
    `;
  }).join('');
  
  if (cartTotal) cartTotal.innerHTML = `<h2>Total: ₹${total}</h2>`;
}

async function handleRemoveFromCart(productId) {
  // Check if user is logged in
  if (!isLoggedIn()) {
    // Remove from local storage
    let localCart = JSON.parse(localStorage.getItem('cart')) || [];
    
    if (typeof productId === 'number') {
      // It's a local cart index
      localCart.splice(productId, 1);
    } else {
      // It's a product ID from backend
      localCart = localCart.filter(item => item.productId !== productId);
    }
    
    localStorage.setItem('cart', JSON.stringify(localCart));
    loadLocalCart();
    updateCartCount();
    return;
  }
  
  // Remove from backend
  const result = await removeFromCartBackend(productId);
  
  if (result.success) {
    showSuccess('Item removed from cart');
    loadCart();
    updateCartCount();
  } else {
    showError(result.message);
  }
}

/* ================= SUBSCRIBE ================= */

function subscribe() {
  const emailInput = document.getElementById('email');
  if (emailInput) {
    const emailValue = emailInput.value;
    if (emailValue.includes('@')) {
      showSuccess('Subscribed Successfully!');
      emailInput.value = '';
    } else {
      showError('Please enter a valid email');
    }
  }
}

/* ================= PRODUCT FILTERS ================= */

function filterProducts(category) {
  // Reload products with filter
  if (document.getElementById('productsGrid')) {
    if (category === 'all') {
      loadProducts();
    } else {
      loadProducts({ category });
    }
  }
}

function filterPrice(maxPrice) {
  if (document.getElementById('productsGrid')) {
    loadProducts({ maxPrice });
  }
}

function searchProducts() {
  const searchInput = document.getElementById('searchInput');
  if (searchInput && document.getElementById('productsGrid')) {
    const searchTerm = searchInput.value.trim();
    if (searchTerm) {
      loadProducts({ search: searchTerm });
    } else {
      loadProducts();
    }
  }
}

/* ================= NAVBAR SHADOW ON SCROLL ================= */

window.addEventListener('scroll', function() {
  const navbar = document.getElementById('navbar');
  if (window.scrollY > 50) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
});

/* ================= FADE IN ON SCROLL ================= */

const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('show');
    }
  });
}, { threshold: 0.2 });

document.querySelectorAll('.fade-in').forEach(section => {
  observer.observe(section);
});

/* ================= INITIAL CART COUNT ================= */

// Initialize cart count on page load
updateCartCount();
