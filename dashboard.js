// Toggle Sidebar
const menuToggle = document.getElementById('menuToggle');
const sidebar = document.querySelector('.sidebar');

menuToggle?.addEventListener('click', () => {
    sidebar.classList.toggle('active');
});

// Fecha actual
function updateDate() {
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    const today = new Date();
    document.getElementById('currentDate').textContent = 
        today.toLocaleDateString('es-CO', options);
}
updateDate();

// Notificaciones
const notificationBtn = document.getElementById('notificationBtn');
const notificationPanel = document.getElementById('notificationPanel');
const closeNotifications = document.getElementById('closeNotifications');

notificationBtn?.addEventListener('click', () => {
    notificationPanel.classList.toggle('active');
});

closeNotifications?.addEventListener('click', () => {
    notificationPanel.classList.remove('active');
});

// Cerrar panel al hacer clic fuera
document.addEventListener('click', (e) => {
    if (!notificationPanel.contains(e.target) && !notificationBtn.contains(e.target)) {
        notificationPanel.classList.remove('active');
    }
});

// Configuración de Chart.js
Chart.defaults.font.family = "'Poppins', sans-serif";
Chart.defaults.color = '#7f8c8d';

const colors = {
    primary: '#9D50BB',
    primaryDark: '#6E48AA',
    secondary: '#4CAF50',
    danger: '#FF6B6B',
    warning: '#FFA726',
    info: '#4ECDC4'
};

// Gráfico de Ventas
const ventasChart = new Chart(document.getElementById('ventasChart'), {
    type: 'line',
    data: {
        labels: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
        datasets: [{
            label: 'Ventas',
            data: [300000, 450000, 400000, 600000, 550000, 520000, 650000],
            borderColor: colors.primary,
            backgroundColor: colors.primary + '20',
            borderWidth: 3,
            fill: true,
            tension: 0.4,
            pointBackgroundColor: colors.primary,
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
            pointRadius: 6,
            pointHoverRadius: 8
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: false
            },
            tooltip: {
                backgroundColor: 'rgba(44, 62, 80, 0.9)',
                padding: 15,
                titleColor: '#fff',
                bodyColor: '#fff',
                cornerRadius: 10,
                displayColors: false,
                callbacks: {
                    label: (context) => {
                        return '$' + context.parsed.y.toLocaleString('es-CO');
                    }
                }
            }
        },
        scales: {
            y: {
                beginAtZero: true,
                grid: {
                    color: '#f0f0f0',
                    drawBorder: false
                },
                ticks: {
                    callback: (value) => '$' + (value / 1000) + 'K'
                }
            },
            x: {
                grid: {
                    display: false,
                    drawBorder: false
                }
            }
        }
    }
});

// Gráfico de Categorías (Dona)
new Chart(document.getElementById('categoriasChart'), {
    type: 'doughnut',
    data: {
        labels: ['Frutas', 'Verduras', 'Tubérculos', 'Hierbas', 'Otros'],
        datasets: [{
            data: [35, 28, 20, 12, 5],
            backgroundColor: [
                colors.primary,
                colors.secondary,
                colors.warning,
                colors.info,
                colors.danger
            ],
            borderWidth: 0,
            cutout: '70%'
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: false
            },
            tooltip: {
                backgroundColor: 'rgba(44, 62, 80, 0.9)',
                padding: 12,
                cornerRadius: 8,
                callbacks: {
                    label: (context) => {
                        return context.label + ': ' + context.parsed + '%';
                    }
                }
            }
        }
    }
});

// Cambiar período del gráfico
document.getElementById('chartPeriod')?.addEventListener('change', (e) => {
    console.log('Período seleccionado:', e.target.value + ' días');
    // Aquí actualizarías los datos del gráfico
});

// Animación de números
function animateValue(element, start, end, duration) {
    if (!element) return;
    
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        
        if (element.textContent.includes('$')) {
            element.textContent = '$' + Math.floor(progress * (end - start) + start).toLocaleString('es-CO');
        } else {
            element.textContent = Math.floor(progress * (end - start) + start);
        }
        
        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    };
    window.requestAnimationFrame(step);
}

// Animar estadísticas al cargar
window.addEventListener('load', () => {
    animateValue(document.getElementById('inventarioTotal'), 0, 150, 1000);
    animateValue(document.getElementById('clientesActivos'), 0, 48, 1000);
});

// Botón de refrescar actividad
document.querySelector('.btn-refresh')?.addEventListener('click', function() {
    this.style.transform = 'rotate(360deg)';
    setTimeout(() => {
        this.style.transform = 'rotate(0deg)';
    }, 500);
    console.log('Actualizando actividad...');
});

// Simulación de actualización en tiempo real
setInterval(() => {
    const badge = document.querySelector('.notification-badge');
    if (badge) {
        const current = parseInt(badge.textContent);
        badge.textContent = current < 9 ? current + 1 : 1;
    }
}, 30000); // Cada 30 segundos

console.log('Dashboard cargado exitosamente ✅');
