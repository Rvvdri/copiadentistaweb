// dentista.js - JavaScript del panel de dentistas
const API_URL = 'http://localhost:3000/api';
let currentToken = localStorage.getItem('dentistaToken');
let currentUser = JSON.parse(localStorage.getItem('dentistaUser') || 'null');

// Verificar si ya está logueado
if (currentToken && currentUser && currentUser.rol === 'DENTISTA') {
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
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        if (!response.ok) {
            throw new Error('Credenciales inválidas');
        }

        const data = await response.json();
        
        // Verificar que sea un dentista
        if (data.usuario.rol !== 'DENTISTA') {
            throw new Error('Este panel es solo para dentistas');
        }

        currentToken = data.token;
        currentUser = data.usuario;
        localStorage.setItem('dentistaToken', currentToken);
        localStorage.setItem('dentistaUser', JSON.stringify(currentUser));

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
    
    document.getElementById('userName').textContent = currentUser?.nombre || 'Dentista';
    document.getElementById('userEspecialidad').textContent = currentUser?.especialidad || 'Odontólogo General';
    document.getElementById('salaAsignada').textContent = currentUser?.salaAsignada || 'No asignada';
    
    // Iniciar reloj
    actualizarReloj();
    setInterval(actualizarReloj, 1000);
    
    // Cargar datos
    cargarMarcajes();
    cargarEstadisticas();
    cargarAgenda();
    
    // Auto-refresh cada 60 segundos
    setInterval(() => {
        cargarEstadisticas();
        cargarAgenda();
        cargarMarcajes();
    }, 60000);
}

// Reloj en tiempo real
function actualizarReloj() {
    const ahora = new Date();
    const opciones = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    };
    document.getElementById('relojTiempoReal').textContent = 
        ahora.toLocaleDateString('es-CL', opciones);
}

// Logout
function logout() {
    localStorage.removeItem('dentistaToken');
    localStorage.removeItem('dentistaUser');
    location.reload();
}

// ==================== MARCAJE ====================

async function cargarMarcajes() {
    try {
        const response = await fetch(`${API_URL}/marcaje/mis-marcajes`, {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });

        if (!response.ok) throw new Error('Error al cargar marcajes');

        const data = await response.json();
        
        // Mostrar último marcaje
        if (data.ultimoMarcaje) {
            const hora = new Date(data.ultimoMarcaje.timestamp).toLocaleTimeString('es-CL');
            const tipo = data.ultimoMarcaje.tipo;
            const icono = tipo === 'entrada' ? '🟢' : '🔴';
            
            document.getElementById('marcajeInfo').innerHTML = 
                `${icono} ${tipo.toUpperCase()}: ${hora}`;
            
            // Mostrar botón correspondiente
            if (tipo === 'entrada') {
                document.getElementById('btnMarcarEntrada').style.display = 'none';
                document.getElementById('btnMarcarSalida').style.display = 'inline-block';
            } else {
                document.getElementById('btnMarcarEntrada').style.display = 'inline-block';
                document.getElementById('btnMarcarSalida').style.display = 'none';
            }
        } else {
            document.getElementById('btnMarcarEntrada').style.display = 'inline-block';
            document.getElementById('btnMarcarSalida').style.display = 'none';
        }
        
        // Mostrar horas trabajadas
        document.getElementById('horasTrabajadas').textContent = data.horasTrabajadas || '0.00';

    } catch (error) {
        console.error('Error cargando marcajes:', error);
    }
}

async function marcar(tipo) {
    try {
        const response = await fetch(`${API_URL}/marcaje`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${currentToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ tipo })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error);
        }

        const data = await response.json();
        alert(`✅ ${tipo === 'entrada' ? 'Entrada' : 'Salida'} marcada exitosamente`);
        
        cargarMarcajes();

    } catch (error) {
        alert('❌ ' + error.message);
    }
}

// ==================== ESTADÍSTICAS ====================

async function cargarEstadisticas() {
    try {
        const response = await fetch(`${API_URL}/estadisticas/hoy`, {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });

        if (!response.ok) throw new Error('Error al cargar estadísticas');

        const stats = await response.json();
        
        document.getElementById('citasHoy').textContent = stats.total || 0;
        document.getElementById('pendientes').textContent = stats.pendientes || 0;
        document.getElementById('completadas').textContent = stats.completadas || 0;

    } catch (error) {
        console.error('Error cargando estadísticas:', error);
    }
}

// ==================== AGENDA ====================

async function cargarAgenda() {
    const loadingDiv = document.getElementById('loading');
    const agendaDiv = document.getElementById('agendaContainer');
    const emptyDiv = document.getElementById('emptyState');
    
    loadingDiv.style.display = 'block';
    agendaDiv.style.display = 'none';
    emptyDiv.style.display = 'none';

    try {
        const hoy = new Date().toISOString().split('T')[0];
        
        const response = await fetch(`${API_URL}/citas?fecha=${hoy}`, {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });

        if (!response.ok) throw new Error('Error al cargar agenda');

        const citas = await response.json();
        
        loadingDiv.style.display = 'none';

        if (citas.length === 0) {
            emptyDiv.style.display = 'block';
        } else {
            agendaDiv.style.display = 'block';
            renderizarAgenda(citas);
        }

    } catch (error) {
        console.error('Error cargando agenda:', error);
        loadingDiv.style.display = 'none';
        emptyDiv.style.display = 'block';
    }
}

function renderizarAgenda(citas) {
    const container = document.getElementById('agendaContainer');
    container.innerHTML = '';

    // Generar horarios del día (8:00 - 18:00)
    const horarios = generarHorarios();
    let horasLibres = 0;

    horarios.forEach(({ inicio, fin }) => {
        // Buscar si hay una cita en este horario
        const cita = citas.find(c => c.horaInicio === inicio);
        
        const citaDiv = document.createElement('div');
        
        if (cita) {
            // Hay una cita
            citaDiv.className = 'cita-item';
            citaDiv.innerHTML = `
                <div class="cita-hora">
                    <i class="fas fa-clock"></i> ${inicio} - ${fin}
                </div>
                <div class="cita-paciente">
                    <div style="font-weight: bold; font-size: 1.1rem;">${cita.paciente.nombre}</div>
                    <div style="color: #666; font-size: 0.9rem;">
                        <i class="fas fa-phone"></i> ${cita.paciente.telefono}
                    </div>
                    <div style="color: #666; font-size: 0.9rem;">
                        <i class="fas fa-tooth"></i> ${cita.servicio}
                    </div>
                </div>
                <div>
                    <span class="badge ${cita.estado}">${formatearEstado(cita.estado)}</span>
                </div>
                <div>
                    ${renderizarBotonesAccion(cita)}
                </div>
            `;
        } else {
            // Horario libre
            horasLibres++;
            citaDiv.className = 'cita-item libre';
            citaDiv.innerHTML = `
                <div class="cita-hora">
                    <i class="fas fa-clock"></i> ${inicio} - ${fin}
                </div>
                <div class="cita-paciente">
                    <div style="font-weight: bold; color: var(--success);">
                        🟢 LIBRE
                    </div>
                    <div style="color: #666; font-size: 0.9rem;">
                        Sala disponible para limpieza
                    </div>
                </div>
                <div></div>
                <div></div>
            `;
        }
        
        container.appendChild(citaDiv);
    });

    // Actualizar tiempo libre
    document.getElementById('tiempoLibre').textContent = horasLibres;
}

function generarHorarios() {
    const horarios = [];
    for (let h = 8; h < 18; h++) {
        const inicio = `${h.toString().padStart(2, '0')}:00`;
        const fin = `${(h + 1).toString().padStart(2, '0')}:00`;
        horarios.push({ inicio, fin });
    }
    return horarios;
}

function renderizarBotonesAccion(cita) {
    const ahora = new Date();
    const horaActual = `${ahora.getHours().toString().padStart(2, '0')}:${ahora.getMinutes().toString().padStart(2, '0')}`;
    
    let botones = '';
    
    if (cita.estado === 'pendiente') {
        botones += `
            <button class="btn btn-success" style="margin: 5px;" onclick="confirmarCita('${cita._id}')">
                <i class="fas fa-check"></i> Confirmar
            </button>
        `;
    }
    
    if (cita.estado === 'confirmada' && cita.horaInicio <= horaActual && cita.horaFin >= horaActual) {
        botones += `
            <button class="btn btn-primary" style="margin: 5px;" onclick="iniciarAtencion('${cita._id}')">
                <i class="fas fa-play"></i> Iniciar
            </button>
        `;
    }
    
    if (cita.estado === 'en_atencion') {
        botones += `
            <button class="btn btn-success" style="margin: 5px;" onclick="completarCita('${cita._id}')">
                <i class="fas fa-check-circle"></i> Completar
            </button>
        `;
    }
    
    if (cita.estado !== 'completada' && cita.estado !== 'cancelada') {
        botones += `
            <button class="btn btn-danger" style="margin: 5px;" onclick="cancelarCita('${cita._id}')">
                <i class="fas fa-times"></i> Cancelar
            </button>
        `;
    }
    
    return botones;
}

async function confirmarCita(id) {
    if (!confirm('¿Confirmar esta cita?')) return;
    await cambiarEstadoCita(id, 'confirmada');
}

async function iniciarAtencion(id) {
    if (!confirm('¿Iniciar atención de este paciente?')) return;
    await cambiarEstadoCita(id, 'en_atencion');
}

async function completarCita(id) {
    if (!confirm('¿Marcar esta cita como completada?')) return;
    await cambiarEstadoCita(id, 'completada');
}

async function cancelarCita(id) {
    if (!confirm('¿Cancelar esta cita? Se notificará al paciente.')) return;
    await cambiarEstadoCita(id, 'cancelada');
}

async function cambiarEstadoCita(id, estado) {
    try {
        const response = await fetch(`${API_URL}/citas/${id}/estado`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${currentToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ estado })
        });

        if (!response.ok) throw new Error('Error al actualizar cita');

        alert('✅ Cita actualizada exitosamente');
        cargarEstadisticas();
        cargarAgenda();

    } catch (error) {
        alert('❌ ' + error.message);
    }
}

function formatearEstado(estado) {
    const estados = {
        'pendiente': 'Pendiente',
        'confirmada': 'Confirmada',
        'en_atencion': 'En Atención',
        'completada': 'Completada',
        'cancelada': 'Cancelada'
    };
    return estados[estado] || estado;
}
