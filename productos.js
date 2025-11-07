// Importar funciones necesarias de Firebase
import { db } from './init-firebase.js';
import { collection, addDoc, getDocs, doc, updateDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Referencia a la colección de productos
const productosRef = collection(db, 'productos');

// Referencias a elementos del DOM
const productForm = document.getElementById('productForm');
const productsContainer = document.getElementById('productsContainer');
const addProductBtn = document.getElementById('addProductBtn');
const productModal = document.getElementById('productModal');
const closeModalBtn = document.getElementById('closeModal');
const cancelBtn = document.getElementById('cancelBtn');
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const stockFilter = document.getElementById('stockFilter');
const resetFiltersBtn = document.getElementById('resetFilters');
const deleteModal = document.getElementById('deleteModal');
const cancelDeleteBtn = document.getElementById('cancelDelete');
const confirmDeleteBtn = document.getElementById('confirmDelete');

// Variables de estado
let editingProductId = null;
let deletingProductId = null;
let allProducts = [];

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    loadProducts();
    updateStats();
});

// Botón agregar producto
addProductBtn.addEventListener('click', () => {
    editingProductId = null;
    document.getElementById('modalTitle').textContent = 'Agregar Producto';
    productModal.style.display = 'flex';
    productForm.reset();
});

// Cerrar modal
closeModalBtn.addEventListener('click', () => {
    productModal.style.display = 'none';
});

cancelBtn.addEventListener('click', () => {
    productModal.style.display = 'none';
});

// Cerrar modal de confirmación
cancelDeleteBtn.addEventListener('click', () => {
    deleteModal.style.display = 'none';
    deletingProductId = null;
});

// Confirmar eliminación
confirmDeleteBtn.addEventListener('click', async () => {
    if (deletingProductId) {
        try {
            await deleteDoc(doc(db, 'productos', deletingProductId));
            deleteModal.style.display = 'none';
            deletingProductId = null;
            loadProducts();
            updateStats();
            showToast('Producto eliminado con éxito');
        } catch (error) {
            showToast('Error al eliminar: ' + error.message, 'error');
        }
    }
});

// Cerrar modales al hacer clic fuera
window.addEventListener('click', (e) => {
    if (e.target === productModal) {
        productModal.style.display = 'none';
    }
    if (e.target === deleteModal) {
        deleteModal.style.display = 'none';
        deletingProductId = null;
    }
});

// Submit del formulario
productForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const producto = {
        nombre: document.getElementById('nombreProducto').value,
        categoria: document.getElementById('categoriaProducto').value,
        precio: parseFloat(document.getElementById('precioProducto').value),
        stock: parseInt(document.getElementById('stockProducto').value),
        unidad: document.getElementById('unidadProducto').value,
        descripcion: document.getElementById('descripcionProducto').value,
        fechaActualizacion: new Date().toISOString()
    };

    try {
        if (editingProductId) {
            await updateDoc(doc(db, 'productos', editingProductId), producto);
            showToast('Producto actualizado con éxito');
        } else {
            await addDoc(productosRef, producto);
            showToast('Producto agregado con éxito');
        }
        
        productModal.style.display = 'none';
        loadProducts();
        updateStats();
    } catch (error) {
        showToast('Error: ' + error.message, 'error');
    }
});

// Búsqueda
searchInput.addEventListener('input', () => {
    filterProducts();
});

// Filtros
categoryFilter.addEventListener('change', () => {
    filterProducts();
});

stockFilter.addEventListener('change', () => {
    filterProducts();
});

// Resetear filtros
resetFiltersBtn.addEventListener('click', () => {
    searchInput.value = '';
    categoryFilter.value = '';
    stockFilter.value = '';
    filterProducts();
});

// Funciones CRUD
async function loadProducts() {
    try {
        const querySnapshot = await getDocs(productosRef);
        allProducts = [];
        
        querySnapshot.forEach((doc) => {
            allProducts.push({
                id: doc.id,
                ...doc.data()
            });
        });
        
        filterProducts();
    } catch (error) {
        showToast('Error al cargar productos: ' + error.message, 'error');
    }
}

function filterProducts() {
    const searchTerm = searchInput.value.toLowerCase();
    const category = categoryFilter.value;
    const stock = stockFilter.value;
    
    const filteredProducts = allProducts.filter(product => {
        const matchesSearch = product.nombre.toLowerCase().includes(searchTerm);
        const matchesCategory = !category || product.categoria === category;
        let matchesStock = true;
        
        if (stock === 'alto') {
            matchesStock = product.stock > 50;
        } else if (stock === 'medio') {
            matchesStock = product.stock >= 10 && product.stock <= 50;
        } else if (stock === 'bajo') {
            matchesStock = product.stock < 10;
        }
        
        return matchesSearch && matchesCategory && matchesStock;
    });
    
    displayProducts(filteredProducts);
}

function displayProducts(products) {
    productsContainer.innerHTML = '';
    
    if (products.length === 0) {
        productsContainer.innerHTML = '<p class="no-products">No se encontraron productos</p>';
        return;
    }
    
    products.forEach(product => {
        const productCard = createProductCard(product.id, product);
        productsContainer.appendChild(productCard);
    });
}

function deleteProduct(productId) {
    deletingProductId = productId;
    deleteModal.style.display = 'flex';
}

function editProduct(productId, product) {
    editingProductId = productId;
    document.getElementById('modalTitle').textContent = 'Editar Producto';
    document.getElementById('nombreProducto').value = product.nombre;
    document.getElementById('categoriaProducto').value = product.categoria;
    document.getElementById('precioProducto').value = product.precio;
    document.getElementById('stockProducto').value = product.stock;
    document.getElementById('unidadProducto').value = product.unidad;
    document.getElementById('descripcionProducto').value = product.descripcion || '';
    productModal.style.display = 'flex';
}

// Funciones de UI
function createProductCard(id, product) {
    const card = document.createElement('div');
    card.className = 'product-card';
    
    const stockClass = product.stock < 10 ? 'stock-low' : product.stock < 50 ? 'stock-medium' : 'stock-high';
    
    card.innerHTML = `
        <div class="product-header">
            <h3 class="product-name">${product.nombre}</h3>
            <span class="product-category-badge">${product.categoria}</span>
        </div>
        <div class="product-details">
            <div class="detail-item">
                <i class="fas fa-dollar-sign"></i>
                <span><strong>Precio:</strong> $${product.precio.toLocaleString()}</span>
            </div>
            <div class="detail-item">
                <i class="fas fa-boxes"></i>
                <span class="${stockClass}"><strong>Stock:</strong> ${product.stock} ${product.unidad}</span>
            </div>
        </div>
        ${product.descripcion ? `<p class="product-description">${product.descripcion}</p>` : ''}
        <div class="product-actions">
            <button onclick="window.editProduct('${id}', ${JSON.stringify(product).replace(/"/g, '&quot;')})" class="btn-edit">
                <i class="fas fa-edit"></i> Editar
            </button>
            <button onclick="window.deleteProduct('${id}')" class="btn-delete">
                <i class="fas fa-trash"></i> Eliminar
            </button>
        </div>
    `;
    return card;
}

async function updateStats() {
    const querySnapshot = await getDocs(productosRef);
    let totalProductos = 0;
    let enStock = 0;
    let bajoStock = 0;
    let valorTotal = 0;

    querySnapshot.forEach((doc) => {
        const product = doc.data();
        totalProductos++;
        if (product.stock > 0) enStock++;
        if (product.stock < 10) bajoStock++;
        valorTotal += product.precio * product.stock;
    });

    document.getElementById('totalProductos').textContent = totalProductos;
    document.getElementById('enStock').textContent = enStock;
    document.getElementById('bajoStock').textContent = bajoStock;
    document.getElementById('valorTotal').textContent = '$' + valorTotal.toLocaleString();
}

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
        <span>${message}</span>
    `;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('show');
    }, 100);

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Exponer funciones necesarias globalmente
window.deleteProduct = deleteProduct;
window.editProduct = editProduct;