// admin.js - JavaScript para el Panel Administrativo
const API_URL = 'http://localhost:3000/api';
let currentToken = localStorage.getItem('adminToken');
let currentUser = JSON.parse(localStorage.getItem('adminUser') || 'null');

// Verificar si ya está logueado
if (currentToken && currentUser) {
    showDashboard();
} else {
    document.getElementById('loginPage').style.display = 'flex';
}

// Login
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const errorDiv = document.getElementById('loginError');

    try {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });

        if (!response.ok) {
            throw new Error('Credenciales inválidas');
        }

        const data = await response.json();
        
        // Guardar token y usuario
        currentToken = data.token;
        currentUser = data.usuario;
        localStorage.setItem('adminToken', currentToken);
        localStorage.setItem('adminUser', JSON.stringify(currentUser));

        // Mostrar dashboard
        showDashboard();

    } catch (error) {
        errorDiv.textContent = error.message;
        errorDiv.style.display = 'block';
    }
});

// Mostrar dashboard
function showDashboard() {
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('dashboard').style.display = 'block';
    document.getElementById('userName').textContent = currentUser?.nombre || 'Admin';
    
    loadStats();
    loadAppointments();
    
    // Auto-refresh cada 60 segundos
    setInterval(() => {
        loadStats();
        loadAppointments();
    }, 60000);
}

// Logout
function logout() {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    currentToken = null;
    currentUser = null;
    
    document.getElementById('dashboard').style.display = 'none';
    document.getElementById('loginPage').style.display = 'flex';
    document.getElementById('loginForm').reset();
}

// Cargar estadísticas del día
async function loadStats() {
    try {
        const response = await fetch(`${API_URL}/estadisticas/hoy`, {
            headers: {
                'Authorization': `Bearer ${currentToken}`
            }
        });

        if (!response.ok) throw new Error('Error al cargar estadísticas');

        const stats = await response.json();
        
        document.getElementById('totalHoy').textContent = stats.total;
        document.getElementById('pendientesHoy').textContent = stats.pendientes;
        document.getElementById('confirmadasHoy').textContent = stats.confirmadas;

    } catch (error) {
        console.error('Error cargando estadísticas:', error);
    }
}

// Cargar citas
async function loadAppointments() {
    const loadingDiv = document.getElementById('loading');
    const tableDiv = document.getElementById('tableContainer');
    const emptyDiv = document.getElementById('emptyState');
    
    loadingDiv.style.display = 'block';
    tableDiv.style.display = 'none';
    emptyDiv.style.display = 'none';

    try {
        // Obtener filtros
        const estado = document.getElementById('filterEstado').value;
        const fecha = document.getElementById('filterFecha').value;
        
        let url = `${API_URL}/citas?`;
        if (estado) url += `estado=${estado}&`;
        if (fecha) url += `fecha=${fecha}&`;

        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${currentToken}`
            }
        });

        if (!response.ok) throw new Error('Error al cargar citas');

        const citas = await response.json();
        
        loadingDiv.style.display = 'none';

        if (citas.length === 0) {
            emptyDiv.style.display = 'block';
        } else {
            tableDiv.style.display = 'block';
            renderAppointments(citas);
        }

    } catch (error) {
        console.error('Error cargando citas:', error);
        loadingDiv.style.display = 'none';
        emptyDiv.style.display = 'block';
    }
}

// Renderizar citas en la tabla
function renderAppointments(citas) {
    const tbody = document.getElementById('appointmentsBody');
    tbody.innerHTML = '';

    citas.forEach(cita => {
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td>${formatDate(cita.fecha)}</td>
            <td>${cita.hora}</td>
            <td>${cita.nombre}</td>
            <td>${cita.telefono}</td>
            <td>${cita.servicio}</td>
            <td><span class="badge ${cita.estado}">${capitalize(cita.estado)}</span></td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-info btn-small" onclick="viewDetail('${cita._id}')">
                        <i class="fas fa-eye"></i>
                    </button>
                    ${cita.estado === 'pendiente' ? `
                        <button class="btn btn-success btn-small" onclick="confirmAppointment('${cita._id}')">
                            <i class="fas fa-check"></i>
                        </button>
                    ` : ''}
                    ${cita.estado !== 'cancelada' ? `
                        <button class="btn btn-danger btn-small" onclick="cancelAppointment('${cita._id}')">
                            <i class="fas fa-times"></i>
                        </button>
                    ` : ''}
                </div>
            </td>
        `;
        
        tbody.appendChild(row);
    });
}

// Ver detalle de cita
async function viewDetail(id) {
    try {
        const response = await fetch(`${API_URL}/citas/${id}`, {
            headers: {
                'Authorization': `Bearer ${currentToken}`
            }
        });

        if (!response.ok) throw new Error('Error al cargar detalle');

        const cita = await response.json();
        
        const content = document.getElementById('detailContent');
        content.innerHTML = `
            <div class="detail-row">
                <div class="detail-label">Paciente:</div>
                <div>${cita.nombre}</div>
            </div>
            <div class="detail-row">
                <div class="detail-label">Email:</div>
                <div>${cita.email}</div>
            </div>
            <div class="detail-row">
                <div class="detail-label">Teléfono:</div>
                <div>${cita.telefono}</div>
            </div>
            <div class="detail-row">
                <div class="detail-label">Fecha:</div>
                <div>${formatDate(cita.fecha)}</div>
            </div>
            <div class="detail-row">
                <div class="detail-label">Hora:</div>
                <div>${cita.hora}</div>
            </div>
            <div class="detail-row">
                <div class="detail-label">Servicio:</div>
                <div>${cita.servicio}</div>
            </div>
            <div class="detail-row">
                <div class="detail-label">Estado:</div>
                <div><span class="badge ${cita.estado}">${capitalize(cita.estado)}</span></div>
            </div>
            ${cita.mensaje ? `
                <div class="detail-row">
                    <div class="detail-label">Mensaje:</div>
                    <div>${cita.mensaje}</div>
                </div>
            ` : ''}
            <div class="detail-row">
                <div class="detail-label">Creada:</div>
                <div>${formatDateTime(cita.createdAt)}</div>
            </div>
        `;

        document.getElementById('detailModal').style.display = 'block';

    } catch (error) {
        console.error('Error al ver detalle:', error);
        alert('Error al cargar el detalle de la cita');
    }
}

// Confirmar cita
async function confirmAppointment(id) {
    if (!confirm('¿Confirmar esta cita?')) return;

    try {
        const response = await fetch(`${API_URL}/citas/${id}/estado`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${currentToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ estado: 'confirmada' })
        });

        if (!response.ok) throw new Error('Error al confirmar cita');

        alert('✅ Cita confirmada. Se ha enviado un email al paciente.');
        loadStats();
        loadAppointments();

    } catch (error) {
        console.error('Error al confirmar cita:', error);
        alert('Error al confirmar la cita');
    }
}

// Cancelar cita
async function cancelAppointment(id) {
    if (!confirm('¿Cancelar esta cita? Se notificará al paciente por email.')) return;

    try {
        const response = await fetch(`${API_URL}/citas/${id}/estado`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${currentToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ estado: 'cancelada' })
        });

        if (!response.ok) throw new Error('Error al cancelar cita');

        alert('✅ Cita cancelada. Se ha enviado un email al paciente.');
        loadStats();
        loadAppointments();

    } catch (error) {
        console.error('Error al cancelar cita:', error);
        alert('Error al cancelar la cita');
    }
}

// Cerrar modal
function closeModal() {
    document.getElementById('detailModal').style.display = 'none';
}

// Resetear filtros
function resetFilters() {
    document.getElementById('filterEstado').value = '';
    document.getElementById('filterFecha').value = '';
    loadAppointments();
}

// Utilidades
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-CL', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function formatDateTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('es-CL');
}

function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// Cerrar modal al hacer click fuera
window.onclick = function(event) {
    const modal = document.getElementById('detailModal');
    if (event.target === modal) {
        closeModal();
    }
}
