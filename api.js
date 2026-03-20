/* ================= NEOBHARAT API SERVICE ================= */

const API_BASE_URL = 'http://localhost:5000/api';

// Helper function to get auth token
function getAuthToken() {
  return localStorage.getItem('token');
}

// Helper function to set auth token
function setAuthToken(token) {
  localStorage.setItem('token', token);
}

// Helper function to remove auth token
function removeAuthToken() {
  localStorage.removeItem('token');
}

// Helper function to get current user
function getCurrentUser() {
  const user = localStorage.getItem('user');
  return user ? JSON.parse(user) : null;
}

// Helper function to set current user
function setCurrentUser(user) {
  localStorage.setItem('user', JSON.stringify(user));
}

// Helper function to remove current user
function removeCurrentUser() {
  localStorage.removeItem('user');
}

// Check if user is logged in
function isLoggedIn() {
  return !!getAuthToken();
}

/* ================= PRODUCTS API ================= */

// Fetch all products from backend
async function fetchProducts(filters = {}) {
  try {
    const queryParams = new URLSearchParams(filters).toString();
    const url = `${API_BASE_URL}/products${queryParams ? '?' + queryParams : ''}`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch products');
    }
    
    const products = await response.json();
    return { success: true, data: products };
  } catch (error) {
    console.error('Error fetching products:', error);
    return { success: false, message: error.message };
  }
}

// Fetch single product by ID
async function fetchProductById(productId) {
  try {
    const response = await fetch(`${API_BASE_URL}/products/${productId}`);
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Product not found');
    }
    
    const product = await response.json();
    return { success: true, data: product };
  } catch (error) {
    console.error('Error fetching product:', error);
    return { success: false, message: error.message };
  }
}

/* ================= AUTH API ================= */

// Login user
async function loginUser(email, password) {
  try {
    const response = await fetch(`${API_BASE_URL}/users/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Login failed');
    }

    // Store token and user data
    setAuthToken(data.token);
    setCurrentUser({
      _id: data._id,
      name: data.name,
      email: data.email,
      role: data.role
    });

    return { success: true, data };
  } catch (error) {
    console.error('Login error:', error);
    return { success: false, message: error.message };
  }
}

// Register new user
async function registerUser(name, email, password) {
  try {
    const response = await fetch(`${API_BASE_URL}/users/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ name, email, password })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Registration failed');
    }

    // Store token and user data
    setAuthToken(data.token);
    setCurrentUser({
      _id: data._id,
      name: data.name,
      email: data.email,
      role: data.role
    });

    return { success: true, data };
  } catch (error) {
    console.error('Registration error:', error);
    return { success: false, message: error.message };
  }
}

// Logout user
function logoutUser() {
  removeAuthToken();
  removeCurrentUser();
  
  // Clear local cart and sync with backend
  localStorage.removeItem('cart');
  
  // Redirect to home or refresh
  window.location.href = 'index.html';
}

// Get user profile
async function getUserProfile() {
  try {
    const token = getAuthToken();
    if (!token) {
      throw new Error('Not authenticated');
    }

    const response = await fetch(`${API_BASE_URL}/users/profile`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get profile');
    }

    return { success: true, data };
  } catch (error) {
    console.error('Get profile error:', error);
    return { success: false, message: error.message };
  }
}

/* ================= CART API ================= */

// Get cart from backend
async function getCart() {
  try {
    const token = getAuthToken();
    
    if (!token) {
      // Return local cart if not logged in
      const localCart = JSON.parse(localStorage.getItem('cart')) || [];
      return { success: true, data: { items: localCart, isLocal: true } };
    }

    const response = await fetch(`${API_BASE_URL}/cart`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to get cart');
    }

    return { success: true, data };
  } catch (error) {
    console.error('Get cart error:', error);
    // Fallback to local cart
    const localCart = JSON.parse(localStorage.getItem('cart')) || [];
    return { success: true, data: { items: localCart, isLocal: true } };
  }
}

// Add item to cart (backend)
async function addToCartBackend(productId, quantity = 1) {
  try {
    const token = getAuthToken();
    
    if (!token) {
      // Use local storage cart
      const localCart = JSON.parse(localStorage.getItem('cart')) || [];
      localCart.push({ productId, quantity });
      localStorage.setItem('cart', JSON.stringify(localCart));
      return { success: true, data: localCart, isLocal: true };
    }

    const response = await fetch(`${API_BASE_URL}/cart`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ productId, quantity })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to add to cart');
    }

    return { success: true, data };
  } catch (error) {
    console.error('Add to cart error:', error);
    return { success: false, message: error.message };
  }
}

// Remove item from cart (backend)
async function removeFromCartBackend(productId) {
  try {
    const token = getAuthToken();
    
    if (!token) {
      // Use local storage cart
      let localCart = JSON.parse(localStorage.getItem('cart')) || [];
      localCart = localCart.filter(item => item.productId !== productId);
      localStorage.setItem('cart', JSON.stringify(localCart));
      return { success: true, data: localCart, isLocal: true };
    }

    const response = await fetch(`${API_BASE_URL}/cart/${productId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to remove from cart');
    }

    return { success: true, data };
  } catch (error) {
    console.error('Remove from cart error:', error);
    return { success: false, message: error.message };
  }
}

// Update cart item quantity (backend)
async function updateCartQuantityBackend(productId, quantity) {
  try {
    const token = getAuthToken();
    
    if (!token) {
      return { success: false, message: 'Please login to update cart' };
    }

    const response = await fetch(`${API_BASE_URL}/cart/${productId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ quantity })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to update cart');
    }

    return { success: true, data };
  } catch (error) {
    console.error('Update cart error:', error);
    return { success: false, message: error.message };
  }
}

// Clear cart (backend)
async function clearCartBackend() {
  try {
    const token = getAuthToken();
    
    if (!token) {
      localStorage.removeItem('cart');
      return { success: true, data: { items: [] } };
    }

    const response = await fetch(`${API_BASE_URL}/cart`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to clear cart');
    }

    return { success: true, data };
  } catch (error) {
    console.error('Clear cart error:', error);
    return { success: false, message: error.message };
  }
}

// Sync local cart with backend (when user logs in)
async function syncLocalCartWithBackend() {
  const token = getAuthToken();
  if (!token) return { success: true };

  const localCart = JSON.parse(localStorage.getItem('cart')) || [];
  
  if (localCart.length === 0) return { success: true };

  // Add each local cart item to backend
  for (const item of localCart) {
    await addToCartBackend(item.productId || item._id || item.id, item.quantity || 1);
  }

  // Clear local cart after sync
  localStorage.removeItem('cart');
  
  return { success: true };
}

/* ================= ERROR HANDLING HELPER ================= */

// Display error message to user
function showError(message, duration = 3000) {
  // Remove any existing error toasts
  const existingError = document.querySelector('.error-toast');
  if (existingError) existingError.remove();

  // Create error toast
  const errorDiv = document.createElement('div');
  errorDiv.className = 'error-toast';
  errorDiv.textContent = message;
  errorDiv.style.cssText = `
    position: fixed;
    top: 100px;
    right: 20px;
    background: #ff4444;
    color: white;
    padding: 15px 25px;
    border-radius: 5px;
    z-index: 10000;
    animation: slideIn 0.3s ease;
  `;

  document.body.appendChild(errorDiv);

  // Remove after duration
  setTimeout(() => {
    errorDiv.remove();
  }, duration);
}

// Display success message to user
function showSuccess(message, duration = 3000) {
  // Remove any existing success toasts
  const existingSuccess = document.querySelector('.success-toast');
  if (existingSuccess) existingSuccess.remove();

  // Create success toast
  const successDiv = document.createElement('div');
  successDiv.className = 'success-toast';
  successDiv.textContent = message;
  successDiv.style.cssText = `
    position: fixed;
    top: 100px;
    right: 20px;
    background: #4CAF50;
    color: white;
    padding: 15px 25px;
    border-radius: 5px;
    z-index: 10000;
    animation: slideIn 0.3s ease;
  `;

  document.body.appendChild(successDiv);

  // Remove after duration
  setTimeout(() => {
    successDiv.remove();
  }, duration);
}

// Add slideIn animation
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from {
      transform: translateX(100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
`;
document.head.appendChild(style);
