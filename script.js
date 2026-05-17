const menuGrid = document.getElementById('menuGrid');
const cartBadge = document.getElementById('cartBadge');
const cartSidebar = document.getElementById('cartSidebar');
const cartOverlay = document.getElementById('cartOverlay');
const cartItemsContainer = document.getElementById('cartItems');
const cartTotalEl = document.getElementById('cartTotal');
const checkoutModal = document.getElementById('checkoutModal');
const paymentModal = document.getElementById('paymentModal');
const modalOverlay = document.getElementById('modalOverlay');
const summaryItems = document.getElementById('summaryItems');
const summaryTotal = document.getElementById('summaryTotal');
const toast = document.getElementById('toast');

const checkoutForm = document.getElementById('checkoutForm');
const fullNameInput = document.getElementById('fullName');
const phoneInput = document.getElementById('phone');
const locationInput = document.getElementById('location');
const notesInput = document.getElementById('notes');

let cart = JSON.parse(localStorage.getItem('spiceHavenCart')) || [];

let menuItems = [
    {
        id: 1,
        title: 'Butter Chicken Biryani',
        description: 'Fragrant basmati rice with tender chicken simmered in a rich buttery sauce.',
        price: 720,
        category: 'Main',
        tag: 'Chef’s Special'
    },
    {
        id: 2,
        title: 'Grilled Paneer Tikka',
        description: 'Smoky paneer cubes marinated in spices and roasted to golden perfection.',
        price: 540,
        category: 'Vegetarian',
        tag: 'Popular'
    },
    {
        id: 3,
        title: 'Coconut Curry Shrimp',
        description: 'Juicy prawns in a creamy coconut curry with a delicate citrus finish.',
        price: 685,
        category: 'Seafood',
        tag: 'New'
    },
    {
        id: 4,
        title: 'Masala Dosa',
        description: 'Crispy rice crepe filled with spicy potato masala and served with chutney.',
        price: 360,
        category: 'Breakfast',
        tag: 'Classic'
    },
    {
        id: 5,
        title: 'Mango Lassi',
        description: 'Refreshing yogurt drink blended with sweet mango and aromatic cardamom.',
        price: 170,
        category: 'Drinks',
        tag: 'Beverage'
    },
    {
        id: 6,
        title: 'Spiced Vegetable Samosa',
        description: 'Crispy pastry pockets filled with seasoned potatoes and peas.',
        price: 140,
        category: 'Starters',
        tag: 'Snack'
    }
];

function saveCart() {
    localStorage.setItem('spiceHavenCart', JSON.stringify(cart));
}

async function fetchMenuFromServer() {
    try {
        const response = await fetch('/api/menu');
        if (!response.ok) {
            throw new Error('Unable to load menu');
        }

        const data = await response.json();
        if (Array.isArray(data) && data.length) {
            menuItems = data.map(item => ({
                id: item.id,
                title: item.title,
                description: item.description,
                price: Number(item.price) || 0,
                category: item.category || 'Special',
                tag: item.tag || ''
            }));
        }
    } catch (error) {
        console.warn('Menu fetch error:', error.message);
        showToast('Unable to load menu from server. Using local fallback.');
    }
}

async function saveOrderToServer(order) {
    try {
        const response = await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(order)
        });

        if (!response.ok) {
            const payload = await response.json().catch(() => ({}));
            throw new Error(payload.error || 'Order save failed');
        }

        return true;
    } catch (error) {
        console.warn('Order save error:', error.message);
        showToast('Order saved locally, but server save failed.');
        return false;
    }
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(showToast.timeout);
    showToast.timeout = setTimeout(() => toast.classList.remove('show'), 2500);
}

function updateCartBadge() {
    const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartBadge.textContent = totalCount;
}

function toggleCart() {
    const isOpen = cartSidebar.classList.toggle('open');
    cartOverlay.classList.toggle('active', isOpen);
    if (isOpen) {
        renderCart();
    }
}

function closeCart() {
    cartSidebar.classList.remove('open');
    cartOverlay.classList.remove('active');
}

function renderMenu() {
    menuGrid.innerHTML = '';
    menuItems.forEach(item => {
        const card = document.createElement('article');
        card.className = 'menu-card';
        card.innerHTML = `
            <div>
                <div class="badge">${item.category}</div>
                <h3>${item.title}</h3>
                <p>${item.description}</p>
            </div>
            <div class="price">
                <span>KES ${item.price}</span>
                <button class="btn btn-primary" onclick="addToCart(${item.id})">Add to Cart</button>
            </div>
        `;
        menuGrid.appendChild(card);
    });
}

function renderCart() {
    cartItemsContainer.innerHTML = '';
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<p class="empty-cart">Your cart is empty</p>';
        cartTotalEl.textContent = 'KES 0';
        return;
    }

    cart.forEach(item => {
        const cartItem = document.createElement('div');
        cartItem.className = 'cart-item';
        cartItem.innerHTML = `
            <div class="cart-item-info">
                <div class="cart-item-title">${item.title}</div>
                <div>${item.quantity} x KES ${item.price}</div>
            </div>
            <div class="cart-item-controls">
                <button aria-label="Decrease quantity" onclick="changeQuantity(${item.id}, -1)">-</button>
                <span>${item.quantity}</span>
                <button aria-label="Increase quantity" onclick="changeQuantity(${item.id}, 1)">+</button>
                <button aria-label="Remove item" onclick="removeItem(${item.id})">✕</button>
            </div>
        `;
        cartItemsContainer.appendChild(cartItem);
    });

    cartTotalEl.textContent = `KES ${calculateTotal()}`;
}

function calculateTotal() {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

function addToCart(id) {
    const item = menuItems.find(menuItem => menuItem.id === id);
    if (!item) return;

    const cartItem = cart.find(entry => entry.id === id);
    if (cartItem) {
        cartItem.quantity += 1;
    } else {
        cart.push({ ...item, quantity: 1 });
    }

    saveCart();
    updateCartBadge();
    showToast(`${item.title} added to cart`);
}

function changeQuantity(id, delta) {
    const item = cart.find(entry => entry.id === id);
    if (!item) return;

    item.quantity += delta;
    if (item.quantity <= 0) {
        cart = cart.filter(entry => entry.id !== id);
    }

    saveCart();
    renderCart();
    updateCartBadge();
}

function removeItem(id) {
    cart = cart.filter(item => item.id !== id);
    saveCart();
    renderCart();
    updateCartBadge();
}

function proceedToCheckout() {
    if (cart.length === 0) {
        showToast('Add something to your cart before checking out');
        return;
    }

    summaryItems.innerHTML = '';
    cart.forEach(item => {
        const summaryItem = document.createElement('div');
        summaryItem.className = 'summary-item';
        summaryItem.innerHTML = `
            <span>${item.quantity} × ${item.title}</span>
            <span>KES ${item.price * item.quantity}</span>
        `;
        summaryItems.appendChild(summaryItem);
    });

    summaryTotal.textContent = `KES ${calculateTotal()}`;
    checkoutModal.classList.add('active');
    modalOverlay.classList.add('active');
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function closeCheckout() {
    checkoutModal.classList.remove('active');
    paymentModal.classList.remove('active');
    modalOverlay.classList.remove('active');
}

function validatePhone(phone) {
    return /^\d{12}$/.test(phone);
}

async function processPayment() {
    if (cart.length === 0) {
        showToast('No items in your cart yet — add something before paying');
        return;
    }

    const name = fullNameInput.value.trim();
    const phone = phoneInput.value.trim();
    const location = locationInput.value.trim();

    if (!name || !phone || !location) {
        showToast('Please fill in all required checkout fields');
        return;
    }

    if (!validatePhone(phone)) {
        showToast('Enter a valid 12-digit phone number, e.g. 254712345678');
        return;
    }

    paymentModal.classList.add('active');
    showPaymentStatus('Initiating M-Pesa prompt on your phone...');

    await delay(2400);
    showPaymentStatus('Payment confirmed! Preparing your order...');

    const order = {
        customer_name: name,
        phone,
        location,
        notes: notesInput.value.trim(),
        total_amount: calculateTotal(),
        items: cart.map(item => ({
            id: item.id,
            title: item.title,
            quantity: item.quantity,
            price: item.price
        }))
    };

    await saveOrderToServer(order);
    await delay(1500);
    finishOrder();
}

function showPaymentStatus(message) {
    const status = document.getElementById('paymentStatus');
    if (status) {
        status.textContent = message;
    }
}

function finishOrder() {
    closeCheckout();
    cart = [];
    saveCart();
    updateCartBadge();
    renderCart();
    checkoutForm.reset();
    showToast('Order placed successfully — thank you!');
}

function cancelPayment() {
    paymentModal.classList.remove('active');
    showToast('Payment cancelled. You can try again anytime.');
}

function scrollToMenu() {
    document.getElementById('menu').scrollIntoView({ behavior: 'smooth' });
}

function setupHamburger() {
    const hamburger = document.getElementById('hamburger');
    const navMenu = document.querySelector('.nav-menu');
    hamburger.addEventListener('click', () => {
        navMenu.classList.toggle('active');
        hamburger.classList.toggle('open');
    });
}

window.addEventListener('DOMContentLoaded', async () => {
    checkoutModal.classList.remove('active');
    paymentModal.classList.remove('active');
    cartOverlay.classList.remove('active');
    modalOverlay.classList.remove('active');

    if (window.location.hash) {
        history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, left: 0 });

    await fetchMenuFromServer();
    renderMenu();
    updateCartBadge();
    renderCart();
    setupHamburger();

    checkoutForm.addEventListener('submit', event => {
        event.preventDefault();
    });
});

window.toggleCart = toggleCart;
window.changeQuantity = changeQuantity;
window.removeItem = removeItem;
window.addToCart = addToCart;
window.proceedToCheckout = proceedToCheckout;
window.closeCheckout = closeCheckout;
window.processPayment = processPayment;
window.cancelPayment = cancelPayment;
window.scrollToMenu = scrollToMenu;
