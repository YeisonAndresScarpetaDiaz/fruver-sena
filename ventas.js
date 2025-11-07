import { db } from './init-firebase.js';
import {
    collection,
    addDoc,
    getDocs,
    doc,
    updateDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Referencias a elementos del DOM
const searchProducts = document.getElementById('searchProducts');
const productsGrid = document.getElementById('productsGrid');
const cartItems = document.getElementById('cartItems');
const cartCount = document.getElementById('cartCount');
const subtotalElement = document.getElementById('subtotal');
const discountInput = document.getElementById('discountInput');
const discountAmount = document.getElementById('discountAmount');
const taxElement = document.getElementById('tax');
const grandTotalElement = document.getElementById('grandTotal');
const clearCartBtn = document.getElementById('clearCart');
const processCartBtn = document.getElementById('processCart');
const categoryButtons = document.querySelectorAll('.category-btn');

// Modales
const receiptModal = document.getElementById('receiptModal');
const cashModal = document.getElementById('cashModal');
const closeReceipt = document.getElementById('closeReceipt');
const closeCash = document.getElementById('closeCash');
const printReceipt = document.getElementById('printReceipt');
const downloadReceipt = document.getElementById('downloadReceipt');
const newSale = document.getElementById('newSale');
const confirmCash = document.getElementById('confirmCash');
const cancelCash = document.getElementById('cancelCash');
const receivedAmount = document.getElementById('receivedAmount');
const totalToPay = document.getElementById('totalToPay');
const changeInfo = document.getElementById('changeInfo');
const changeAmount = document.getElementById('changeAmount');

// Botones de método de pago
const paymentButtons = document.querySelectorAll('.payment-btn');

// Variables globales
let products = [];
let cart = [];
let currentCategory = 'all';
let selectedPaymentMethod = 'efectivo';
let currentSaleData = null;

// ==================== INICIALIZACIÓN ====================
document.addEventListener('DOMContentLoaded', () => {
    loadProducts();
    updateDateTime();
    setInterval(updateDateTime, 1000);
    setupEventListeners();
});

function setupEventListeners() {
    // Búsqueda y filtros
    searchProducts.addEventListener('input', filterProducts);
    
    categoryButtons.forEach(button => {
        button.addEventListener('click', () => {
            categoryButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            currentCategory = button.dataset.category;
            filterProducts();
        });
    });

    // Carrito
    discountInput.addEventListener('input', updateTotals);
    clearCartBtn.addEventListener('click', clearCart);
    processCartBtn.addEventListener('click', initiatePayment);

    // Métodos de pago
    paymentButtons.forEach(button => {
        button.addEventListener('click', () => {
            paymentButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            selectedPaymentMethod = button.dataset.method;
        });
    });

    // Modal de efectivo
    receivedAmount.addEventListener('input', calculateChange);
    confirmCash.addEventListener('click', processCashPayment);
    cancelCash.addEventListener('click', () => {
        cashModal.style.display = 'none';
        receivedAmount.value = '';
        changeInfo.style.display = 'none';
    });
    closeCash.addEventListener('click', () => {
        cashModal.style.display = 'none';
    });

    // Modal de recibo
    closeReceipt.addEventListener('click', () => {
        receiptModal.style.display = 'none';
    });
    printReceipt.addEventListener('click', printReceiptContent);
    downloadReceipt.addEventListener('click', downloadReceiptPDF);
    newSale.addEventListener('click', () => {
        receiptModal.style.display = 'none';
        clearCart();
    });
}

// ==================== PRODUCTOS ====================
async function loadProducts() {
    try {
        const querySnapshot = await getDocs(collection(db, 'productos'));
        products = [];
        querySnapshot.forEach((docSnap) => {
            products.push({ id: docSnap.id, ...docSnap.data() });
        });
        filterProducts();
    } catch (error) {
        console.error('Error al cargar productos:', error);
        showToast('Error al cargar productos', 'error');
    }
}

function filterProducts() {
    const searchTerm = searchProducts.value.toLowerCase().trim();
    const filtered = products.filter(product => {
        const matchesSearch = product.nombre.toLowerCase().includes(searchTerm);
        const matchesCategory = currentCategory === 'all' || 
                                product.categoria.toLowerCase() === currentCategory;
        return matchesSearch && matchesCategory;
    });
    displayProducts(filtered);
}

function displayProducts(productsToShow) {
    productsGrid.innerHTML = '';
    
    if (productsToShow.length === 0) {
        productsGrid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 2rem;">No se encontraron productos</p>';
        return;
    }

    productsToShow.forEach(product => {
        const card = document.createElement('div');
        card.className = 'product-card';
        const isOutOfStock = product.stock <= 0;
        
        card.innerHTML = `
            <div class="product-image">
                <i class="fas ${getProductIcon(product.categoria)}"></i>
            </div>
            <div class="product-info">
                <h3>${product.nombre}</h3>
                <p class="price">$${product.precio.toLocaleString('es-CO')}</p>
                <p class="stock ${isOutOfStock ? 'out-of-stock' : ''}">
                    Stock: ${product.stock} ${product.unidad || 'und'}
                </p>
            </div>
            <button class="btn-add-cart" 
                    onclick="addToCart('${product.id}')" 
                    ${isOutOfStock ? 'disabled' : ''}>
                <i class="fas fa-${isOutOfStock ? 'times' : 'plus'}"></i>
                ${isOutOfStock ? 'Sin stock' : 'Agregar'}
            </button>
        `;
        productsGrid.appendChild(card);
    });
}

function getProductIcon(categoria) {
    const icons = {
        'frutas': 'fa-apple-alt',
        'verduras': 'fa-leaf',
        'tuberculos': 'fa-seedling',
        'legumbres': 'fa-carrot'
    };
    return icons[categoria.toLowerCase()] || 'fa-shopping-basket';
}

// ==================== CARRITO ====================
function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    if (product.stock <= 0) {
        showToast('Producto sin stock', 'error');
        return;
    }

    const cartItem = cart.find(item => item.id === productId);
    
    if (cartItem) {
        if (cartItem.quantity < product.stock) {
            cartItem.quantity++;
        } else {
            showToast('Stock insuficiente', 'error');
            return;
        }
    } else {
        cart.push({
            id: product.id,
            nombre: product.nombre,
            precio: product.precio,
            unidad: product.unidad || 'und',
            quantity: 1,
            stock: product.stock
        });
    }
    
    updateCartDisplay();
    updateTotals();
    showToast('Producto agregado', 'success');
}

function updateCartDisplay() {
    cartItems.innerHTML = '';
    
    if (cart.length === 0) {
        cartItems.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-shopping-basket"></i>
                <p>El carrito está vacío</p>
                <small>Agrega productos para comenzar la venta</small>
            </div>`;
        cartCount.textContent = '0';
        return;
    }

    cart.forEach(item => {
        const itemElement = document.createElement('div');
        itemElement.className = 'cart-item';
        itemElement.innerHTML = `
            <div class="item-info">
                <h4>${item.nombre}</h4>
                <p class="item-price">$${item.precio.toLocaleString('es-CO')} / ${item.unidad}</p>
            </div>
            <div class="item-quantity">
                <button onclick="updateQuantity('${item.id}', -1)">
                    <i class="fas fa-minus"></i>
                </button>
                <span>${item.quantity}</span>
                <button onclick="updateQuantity('${item.id}', 1)">
                    <i class="fas fa-plus"></i>
                </button>
            </div>
            <div class="item-total">
                <strong>$${(item.precio * item.quantity).toLocaleString('es-CO')}</strong>
            </div>
            <button class="remove-item" onclick="removeFromCart('${item.id}')">
                <i class="fas fa-trash"></i>
            </button>
        `;
        cartItems.appendChild(itemElement);
    });

    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCount.textContent = totalItems;
}

function updateQuantity(productId, change) {
    const cartItem = cart.find(item => item.id === productId);
    if (!cartItem) return;

    const newQuantity = cartItem.quantity + change;
    
    if (newQuantity <= 0) {
        removeFromCart(productId);
        return;
    }
    
    if (newQuantity > cartItem.stock) {
        showToast('Stock insuficiente', 'error');
        return;
    }

    cartItem.quantity = newQuantity;
    updateCartDisplay();
    updateTotals();
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    updateCartDisplay();
    updateTotals();
    showToast('Producto eliminado', 'info');
}

function clearCart() {
    if (cart.length === 0) return;
    
    if (confirm('¿Estás seguro de vaciar el carrito?')) {
        cart = [];
        updateCartDisplay();
        updateTotals();
        discountInput.value = '';
        showToast('Carrito vaciado', 'info');
    }
}

// ==================== TOTALES ====================
function updateTotals() {
    const subtotal = cart.reduce((sum, item) => sum + (item.precio * item.quantity), 0);
    const discountPercent = parseFloat(discountInput.value) || 0;
    const discount = (subtotal * discountPercent) / 100;
    const subtotalAfterDiscount = subtotal - discount;
    const tax = subtotalAfterDiscount * 0.19; // IVA 19%
    const grandTotal = subtotalAfterDiscount + tax;

    subtotalElement.textContent = `$${subtotal.toLocaleString('es-CO')}`;
    discountAmount.textContent = `-$${discount.toLocaleString('es-CO')}`;
    taxElement.textContent = `$${tax.toLocaleString('es-CO')}`;
    grandTotalElement.textContent = `$${grandTotal.toLocaleString('es-CO')}`;
}

// ==================== PAGO ====================
function initiatePayment() {
    if (cart.length === 0) {
        showToast('El carrito está vacío', 'error');
        return;
    }

    const total = parseFloat(grandTotalElement.textContent.replace(/[$,.]/g, ''));

    if (selectedPaymentMethod === 'efectivo') {
        // Mostrar modal de efectivo
        totalToPay.textContent = grandTotalElement.textContent;
        cashModal.style.display = 'flex';
        receivedAmount.value = '';
        receivedAmount.focus();
        changeInfo.style.display = 'none';
    } else {
        // Procesar pago directo (tarjeta o transferencia)
        processTransaction();
    }
}

function calculateChange() {
    const total = parseFloat(grandTotalElement.textContent.replace(/[$,.]/g, ''));
    const received = parseFloat(receivedAmount.value) || 0;
    const change = received - total;

    if (received > 0) {
        changeInfo.style.display = 'block';
        changeAmount.textContent = `$${Math.max(0, change).toLocaleString('es-CO')}`;
        changeAmount.style.color = change >= 0 ? '#4CAF50' : '#f44336';
    } else {
        changeInfo.style.display = 'none';
    }
}

function processCashPayment() {
    const total = parseFloat(grandTotalElement.textContent.replace(/[$,.]/g, ''));
    const received = parseFloat(receivedAmount.value) || 0;

    if (received < total) {
        showToast('El efectivo recibido es insuficiente', 'error');
        return;
    }

    cashModal.style.display = 'none';
    processTransaction();
}

async function processTransaction() {
    const subtotal = parseFloat(subtotalElement.textContent.replace(/[$,.]/g, ''));
    const discount = parseFloat(discountAmount.textContent.replace(/[-$,.]/g, ''));
    const tax = parseFloat(taxElement.textContent.replace(/[$,.]/g, ''));
    const total = parseFloat(grandTotalElement.textContent.replace(/[$,.]/g, ''));

    try {
        // 1. Crear la venta
        const venta = {
            fecha: serverTimestamp(),
            items: cart.map(item => ({
                productId: item.id,
                nombre: item.nombre,
                cantidad: item.quantity,
                precioUnitario: item.precio,
                subtotal: item.precio * item.quantity,
                unidad: item.unidad
            })),
            subtotal: subtotal,
            descuento: discount,
            iva: tax,
            total: total,
            metodoPago: selectedPaymentMethod,
            estado: 'completada',
            cajero: 'Admin'
        };

        const ventaRef = await addDoc(collection(db, 'ventas'), venta);

        // 2. Actualizar inventario
        for (const item of cart) {
            const product = products.find(p => p.id === item.id);
            if (product) {
                const newStock = product.stock - item.quantity;
                await updateDoc(doc(db, 'productos', item.id), {
                    stock: newStock
                });
            }
        }

        // 3. Guardar datos para el recibo
        currentSaleData = {
            id: ventaRef.id,
            ...venta,
            fecha: new Date()
        };

        // 4. Mostrar recibo
        showReceipt();

        showToast('Venta procesada exitosamente', 'success');

    } catch (error) {
        console.error('Error al procesar venta:', error);
        showToast('Error al procesar la venta', 'error');
    }
}

// ==================== RECIBO ====================
function showReceipt() {
    if (!currentSaleData) return;

    const receiptContent = document.getElementById('receiptContent');
    
    const itemsHTML = currentSaleData.items.map(item => `
        <div class="receipt-item">
            <div class="item-details">
                <span class="item-name">${item.nombre}</span>
                <span class="item-quantity">${item.cantidad} ${item.unidad} × $${item.precioUnitario.toLocaleString('es-CO')}</span>
            </div>
            <span class="item-total">$${item.subtotal.toLocaleString('es-CO')}</span>
        </div>
    `).join('');

    receiptContent.innerHTML = `
        <div class="receipt-header">
            <div class="receipt-logo">
                <i class="fas fa-apple-alt"></i>
            </div>
            <h3 class="receipt-title">Fruver La Gravilla</h3>
            <p class="receipt-subtitle">Tu frutería de confianza</p>
        </div>
        
        <div class="receipt-info">
            <div class="info-row">
                <span>Ticket #:</span>
                <strong>${currentSaleData.id.substring(0, 8).toUpperCase()}</strong>
            </div>
            <div class="info-row">
                <span>Fecha:</span>
                <strong>${currentSaleData.fecha.toLocaleString('es-CO')}</strong>
            </div>
            <div class="info-row">
                <span>Cajero:</span>
                <strong>${currentSaleData.cajero}</strong>
            </div>
            <div class="info-row">
                <span>Pago:</span>
                <strong>${currentSaleData.metodoPago.charAt(0).toUpperCase() + currentSaleData.metodoPago.slice(1)}</strong>
            </div>
        </div>

        <div class="receipt-items">
            ${itemsHTML}
        </div>

        <div class="receipt-totals">
            <div class="receipt-total-row">
                <span>Subtotal:</span>
                <span>$${currentSaleData.subtotal.toLocaleString('es-CO')}</span>
            </div>
            ${currentSaleData.descuento > 0 ? `
                <div class="receipt-total-row discount">
                    <span>Descuento:</span>
                    <span>-$${currentSaleData.descuento.toLocaleString('es-CO')}</span>
                </div>
            ` : ''}
            <div class="receipt-total-row">
                <span>IVA (19%):</span>
                <span>$${currentSaleData.iva.toLocaleString('es-CO')}</span>
            </div>
            <div class="receipt-total-row grand-total">
                <span>TOTAL:</span>
                <span>$${currentSaleData.total.toLocaleString('es-CO')}</span>
            </div>
        </div>

        <div class="receipt-footer">
            <p>¡Gracias por su compra!</p>
            <p>Vuelva pronto</p>
        </div>
    `;

    receiptModal.style.display = 'flex';
}

function printReceiptContent() {
    window.print();
}

function downloadReceiptPDF() {
    showToast('Función de descarga en desarrollo', 'info');
}

// ==================== UTILIDADES ====================
function updateDateTime() {
    const now = new Date();
    const options = { 
        weekday: 'short', 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    const dateTimeElement = document.getElementById('currentDateTime');
    if (dateTimeElement) {
        dateTimeElement.textContent = now.toLocaleDateString('es-CO', options);
    }
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    if (!toast) return;

    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ==================== EXPORTAR FUNCIONES ====================
window.addToCart = addToCart;
window.updateQuantity = updateQuantity;
window.removeFromCart = removeFromCart;