// Datos de inventario (simulación)
let inventory = [
    {
        id: 1,
        nombre: "Manzana Roja",
        categoria: "frutas",
        stockActual: 75,
        stockMinimo: 20,
        precio: 3500,
        fechaIngreso: "2025-10-01",
        fechaVencimiento: "2025-10-20",
        proveedor: "Frutas del Valle",
        icon: "🍎"
    },
    {
        id: 2,
        nombre: "Tomate",
        categoria: "verduras",
        stockActual: 8,
        stockMinimo: 15,
        precio: 2800,
        fechaIngreso: "2025-10-02",
        fechaVencimiento: "2025-10-10",
        proveedor: "Verduras Frescas",
        icon: "🍅"
    },
    {
        id: 3,
        nombre: "Papa Criolla",
        categoria: "tuberculos",
        stockActual: 0,
        stockMinimo: 10,
        precio: 4200,
        fechaIngreso: "2025-09-28",
        fechaVencimiento: "2025-11-28",
        proveedor: "Agrícola La Montaña",
        icon: "🥔"
    },
    {
        id: 4,
        nombre: "Plátano Hartón",
        categoria: "frutas",
        stockActual: 120,
        stockMinimo: 30,
        precio: 1500,
        fechaIngreso: "2025-10-03",
        fechaVencimiento: "2025-10-08",
        proveedor: "Platanera del Caribe",
        icon: "🍌"
    },
    {
        id: 5,
        nombre: "Cilantro",
        categoria: "hierbas",
        stockActual: 25,
        stockMinimo: 10,
        precio: 800,
        fechaIngreso: "2025-10-04",
        fechaVencimiento: "2025-10-06",
        proveedor: "Hierbas Aromáticas",
        icon: "🌿"
    }
];

// Elementos del DOM
const menuToggle = document.getElementById('menuToggle');
const sidebar = document.querySelector('.sidebar');
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const statusFilter = document.getElementById('statusFilter');
const inventoryTableBody = document.getElementById('inventoryTableBody');
const restockBtn = document.getElementById('restockBtn');
const restockModal = document.getElementById('restockModal');
const detailsModal = document.getElementById('detailsModal');
const closeRestock = document.getElementById('closeRestock');
const closeDetails = document.getElementById('closeDetails');
const cancelRestock = document.getElementById('cancelRestock');
const restockForm = document.getElementById('restockForm');
const restockProduct = document.getElementById('restockProduct');
const restockDate = document.getElementById('restockDate');
const exportBtn = document.getElementById('exportBtn');

// Toggle Sidebar
menuToggle?.addEventListener('click', () => {
    sidebar.classList.toggle('active');
});

// Calcular días hasta vencimiento
function getDaysUntilExpiry(expiryDate) {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const diffTime = expiry - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
}

// Determinar estado del producto
function getProductStatus(item) {
    const daysUntilExpiry = getDaysUntilExpiry(item.fechaVencimiento);
    
    if (item.stockActual === 0) {
        return { status: 'critical', label: 'Agotado', icon: 'times-circle' };
    } else if (item.stockActual < item.stockMinimo) {
        return { status: 'low', label: 'Stock Bajo', icon: 'exclamation-triangle' };
    } else if (daysUntilExpiry <= 7) {
        return { status: 'expiring', label: 'Por Vencer', icon: 'clock' };
    }
    return { status: 'normal', label: 'Normal', icon: 'check-circle' };
}

// Generar alertas
function generateAlerts() {
    const alertsSection = document.getElementById('alertsSection');
    const alerts = [];

    inventory.forEach(item => {
        const daysUntilExpiry = getDaysUntilExpiry(item.fechaVencimiento);
        
        if (item.stockActual === 0) {
            alerts.push({
                type: 'danger',
                title: 'Producto Agotado',
                message: `${item.nombre} está completamente agotado. Reabastecer urgentemente.`,
                icon: 'times-circle'
            });
        } else if (item.stockActual < item.stockMinimo) {
            alerts.push({
                type: 'warning',
                title: 'Stock Bajo',
                message: `${item.nombre} tiene solo ${item.stockActual} unidades (mínimo: ${item.stockMinimo}).`,
                icon: 'exclamation-triangle'
            });
        }
        
        if (daysUntilExpiry <= 7 && daysUntilExpiry > 0) {
            alerts.push({
                type: 'warning',
                title: 'Próximo a Vencer',
                message: `${item.nombre} vence en ${daysUntilExpiry} día(s). Considere promociones.`,
                icon: 'clock'
            });
        } else if (daysUntilExpiry <= 0) {
            alerts.push({
                type: 'danger',
                title: 'Producto Vencido',
                message: `${item.nombre} ha vencido. Retirar del inventario inmediatamente.`,
                icon: 'ban'
            });
        }
    });

    if (alerts.length === 0) {
        alertsSection.innerHTML = '';
        return;
    }

    alertsSection.innerHTML = alerts.map((alert, index) => `
        <div class="alert alert-${alert.type}">
            <i class="fas fa-${alert.icon}"></i>
            <div class="alert-content">
                <div class="alert-title">${alert.title}</div>
                <div class="alert-message">${alert.message}</div>
            </div>
            <button class="alert-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `).join('');
}

// Actualizar estadísticas
function updateStats() {
    const total = inventory.length;
    const totalValue = inventory.reduce((sum, item) => sum + (item.precio * item.stockActual), 0);
    
    let inStock = 0, lowStock = 0, outStock = 0, expiring = 0;
    
    inventory.forEach(item => {
        const status = getProductStatus(item);
        if (status.status === 'normal') inStock++;
        else if (status.status === 'low') lowStock++;
        else if (status.status === 'critical') outStock++;
        else if (status.status === 'expiring') expiring++;
    });

    document.getElementById('totalItems').textContent = total;
    document.getElementById('totalValue').textContent = `Valor: $${totalValue.toLocaleString('es-CO')}`;
    document.getElementById('inStock').textContent = inStock;
    document.getElementById('lowStock').textContent = lowStock;
    document.getElementById('outStock').textContent = outStock;
    document.getElementById('expiring').textContent = expiring;
}

// Renderizar inventario
function renderInventory() {
    const searchTerm = searchInput.value.toLowerCase();
    const categoryValue = categoryFilter.value;
    const statusValue = statusFilter.value;

    let filtered = inventory.filter(item => {
        const matchSearch = item.nombre.toLowerCase().includes(searchTerm);
        const matchCategory = !categoryValue || item.categoria === categoryValue;
        
        let matchStatus = true;
        if (statusValue) {
            const status = getProductStatus(item);
            if (statusValue === 'normal') matchStatus = status.status === 'normal';
            else if (statusValue === 'bajo') matchStatus = status.status === 'low';
            else if (statusValue === 'agotado') matchStatus = status.status === 'critical';
            else if (statusValue === 'vencimiento') matchStatus = status.status === 'expiring';
        }

        return matchSearch && matchCategory && matchStatus;
    });

    inventoryTableBody.innerHTML = filtered.map(item => {
        const status = getProductStatus(item);
        const daysUntilExpiry = getDaysUntilExpiry(item.fechaVencimiento);
        const stockPercent = (item.stockActual / (item.stockMinimo * 2)) * 100;
        const progressClass = item.stockActual === 0 ? 'critical' : 
                             item.stockActual < item.stockMinimo ? 'low' : 'normal';
        const valorTotal = item.precio * item.stockActual;

        return `
            <tr>
                <td>
                    <div class="product-cell">
                        <span class="product-icon">${item.icon}</span>
                        <span class="product-name">${item.nombre}</span>
                    </div>
                </td>
                <td style="text-transform: capitalize;">${item.categoria}</td>
                <td>
                    <div class="stock-cell">
                        <span class="stock-current">${item.stockActual}</span>
                        <div class="stock-progress">
                            <div class="stock-progress-bar ${progressClass}" 
                                 style="width: ${Math.min(stockPercent, 100)}%"></div>
                        </div>
                    </div>
                </td>
                <td>${item.stockMinimo}</td>
                <td>$${item.precio.toLocaleString('es-CO')}</td>
                <td>$${valorTotal.toLocaleString('es-CO')}</td>
                <td>${new Date(item.fechaIngreso).toLocaleDateString('es-CO')}</td>
                <td>
                    ${daysUntilExpiry <= 7 ? 
                        `<span class="expiry-warning">${new Date(item.fechaVencimiento).toLocaleDateString('es-CO')}</span>
                         <br><small>(${daysUntilExpiry} días)</small>` :
                        new Date(item.fechaVencimiento).toLocaleDateString('es-CO')
                    }
                </td>
                <td>
                    <span class="status-badge ${status.status}">
                        <i class="fas fa-${status.icon}"></i>
                        ${status.label}
                    </span>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-view" onclick="viewDetails(${item.id})">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn-restock-item" onclick="openRestockModal(${item.id})">
                            <i class="fas fa-box"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// Abrir modal de reabastecimiento
function openRestockModal(productId = null) {
    restockProduct.innerHTML = '<option value="">Seleccionar producto</option>' +
        inventory.map(item => `
            <option value="${item.id}" ${productId === item.id ? 'selected' : ''}>
                ${item.nombre} (Stock actual: ${item.stockActual})
            </option>
        `).join('');
    
    restockDate.valueAsDate = new Date();
    restockForm.reset();
    if (productId) {
        restockProduct.value = productId;
    }
    restockModal.classList.add('active');
}

restockBtn.addEventListener('click', () => openRestockModal());

// Cerrar modales
closeRestock.addEventListener('click', () => restockModal.classList.remove('active'));
closeDetails.addEventListener('click', () => detailsModal.classList.remove('active'));
cancelRestock.addEventListener('click', () => restockModal.classList.remove('active'));

window.addEventListener('click', (e) => {
    if (e.target === restockModal) restockModal.classList.remove('active');
    if (e.target === detailsModal) detailsModal.classList.remove('active');
});

// Procesar reabastecimiento
restockForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const productId = parseInt(restockProduct.value);
    const quantity = parseInt(document.getElementById('restockQuantity').value);
    const expiry = document.getElementById('restockExpiry').value;
    
    const product = inventory.find(p => p.id === productId);
    if (product) {
        product.stockActual += quantity;
        product.fechaIngreso = document.getElementById('restockDate').value;
        product.fechaVencimiento = expiry;
        product.proveedor = document.getElementById('restockSupplier').value;
    }
    
    restockModal.classList.remove('active');
    renderInventory();
    updateStats();
    generateAlerts();
    
    alert(`Se agregaron ${quantity} unidades de ${product.nombre}`);
});

// Ver detalles
function viewDetails(productId) {
    const product = inventory.find(p => p.id === productId);
    if (!product) return;
    
    const status = getProductStatus(product);
    const daysUntilExpiry = getDaysUntilExpiry(product.fechaVencimiento);
    const valorTotal = product.precio * product.stockActual;
    
    document.getElementById('detailsContent').innerHTML = `
        <div class="detail-section">
            <h3>Información General</h3>
            <div class="detail-grid">
                <div class="detail-item">
                    <div class="detail-label">Producto</div>
                    <div class="detail-value">${product.icon} ${product.nombre}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Categoría</div>
                    <div class="detail-value" style="text-transform: capitalize;">${product.categoria}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Estado</div>
                    <div class="detail-value">
                        <span class="status-badge ${status.status}">
                            <i class="fas fa-${status.icon}"></i> ${status.label}
                        </span>
                    </div>
                </div>
            </div>
        </div>

        <div class="detail-section">
            <h3>Stock</h3>
            <div class="detail-grid">
                <div class="detail-item">
                    <div class="detail-label">Stock Actual</div>
                    <div class="detail-value">${product.stockActual} unidades</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Stock Mínimo</div>
                    <div class="detail-value">${product.stockMinimo} unidades</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Diferencia</div>
                    <div class="detail-value">${product.stockActual - product.stockMinimo}</div>
                </div>
            </div>
        </div>

        <div class="detail-section">
            <h3>Información Financiera</h3>
            <div class="detail-grid">
                <div class="detail-item">
                    <div class="detail-label">Precio Unitario</div>
                    <div class="detail-value">$${product.precio.toLocaleString('es-CO')}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Valor Total</div>
                    <div class="detail-value">$${valorTotal.toLocaleString('es-CO')}</div>
                </div>
            </div>
        </div>

        <div class="detail-section">
            <h3>Fechas</h3>
            <div class="detail-grid">
                <div class="detail-item">
                    <div class="detail-label">Fecha de Ingreso</div>
                    <div class="detail-value">${new Date(product.fechaIngreso).toLocaleDateString('es-CO')}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Fecha de Vencimiento</div>
                    <div class="detail-value ${daysUntilExpiry <= 7 ? 'expiry-warning' : ''}">
                        ${new Date(product.fechaVencimiento).toLocaleDateString('es-CO')}
                        <br><small>(${daysUntilExpiry} días restantes)</small>
                    </div>
                </div>
            </div>
        </div>

        <div class="detail-section">
            <h3>Proveedor</h3>
            <div class="detail-grid">
                <div class="detail-item">
                    <div class="detail-label">Nombre</div>
                    <div class="detail-value">${product.proveedor}</div>
                </div>
            </div>
        </div>
    `;
    
    detailsModal.classList.add('active');
}

// Exportar inventario
exportBtn.addEventListener('click', () => {
    alert('Funcionalidad de exportación a Excel requiere librería adicional (ej: SheetJS)');
});

// Búsqueda y filtros
searchInput.addEventListener('input', renderInventory);
categoryFilter.addEventListener('change', renderInventory);
statusFilter.addEventListener('change', renderInventory);

// Inicializar
renderInventory();
updateStats();
generateAlerts();

// Simular actualización en tiempo real
setInterval(() => {
    updateStats();
    generateAlerts();
}, 30000); // Cada 30 segundos
