// Navegación móvil
const menuToggle = document.querySelector('.menu-toggle');
const navMenu = document.querySelector('.nav-menu');

menuToggle.addEventListener('click', () => {
    navMenu.classList.toggle('active');
});

// Cerrar menú al hacer click en un enlace
document.querySelectorAll('.nav-menu a').forEach(link => {
    link.addEventListener('click', () => {
        navMenu.classList.remove('active');
    });
});

// Scroll suave
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            window.scrollTo({
                top: target.offsetTop - 70,
                behavior: 'smooth'
            });
        }
    });
});

// Cambiar estilo del navbar al hacer scroll
window.addEventListener('scroll', () => {
    const navbar = document.querySelector('.navbar');
    if (window.scrollY > 50) {
        navbar.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
    } else {
        navbar.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.1)';
    }
});

// Sistema de agendamiento
const appointmentForm = document.getElementById('appointmentForm');
const modal = document.getElementById('confirmModal');
const closeBtn = document.querySelector('.close');

// Configurar fecha mínima (hoy)
const fechaInput = document.getElementById('fecha');
const today = new Date().toISOString().split('T')[0];
fechaInput.setAttribute('min', today);

// Simular base de datos de citas
let appointments = JSON.parse(localStorage.getItem('appointments')) || [];

// Manejar envío del formulario
appointmentForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    // Obtener datos del formulario
    const formData = {
        nombre: document.getElementById('nombre').value,
        email: document.getElementById('email').value,
        telefono: document.getElementById('telefono').value,
        fecha: document.getElementById('fecha').value,
        hora: document.getElementById('hora').value,
        servicio: document.getElementById('servicio').value,
        mensaje: document.getElementById('mensaje').value,
        id: Date.now(),
        estado: 'pendiente'
    };

    // Verificar disponibilidad
    const isAvailable = checkAvailability(formData.fecha, formData.hora);
    
    if (!isAvailable) {
        alert('Lo sentimos, ese horario ya está ocupado. Por favor selecciona otra hora.');
        return;
    }

    // Guardar cita
    appointments.push(formData);
    localStorage.setItem('appointments', JSON.stringify(appointments));

    // Mostrar modal de confirmación
    showModal();

    // Enviar email (simulado)
    sendConfirmationEmail(formData);

    // Limpiar formulario
    appointmentForm.reset();
});

// Verificar disponibilidad
function checkAvailability(fecha, hora) {
    return !appointments.some(apt => 
        apt.fecha === fecha && apt.hora === hora && apt.estado !== 'cancelada'
    );
}

// Mostrar modal
function showModal() {
    modal.style.display = 'block';
}

// Cerrar modal
function closeModal() {
    modal.style.display = 'none';
}

closeBtn.addEventListener('click', closeModal);

window.addEventListener('click', (e) => {
    if (e.target === modal) {
        closeModal();
    }
});

// Simular envío de email de confirmación
function sendConfirmationEmail(data) {
    console.log('Enviando email de confirmación a:', data.email);
    console.log('Detalles de la cita:', data);
    
    // En producción, aquí se haría una llamada a un servidor
    // para enviar el email real usando un servicio como:
    // - SendGrid
    // - Mailgun
    // - EmailJS
    // - Nodemailer (si tienes un backend Node.js)
    
    // Ejemplo de cómo sería con EmailJS:
    /*
    emailjs.send('service_id', 'template_id', {
        to_email: data.email,
        to_name: data.nombre,
        fecha: data.fecha,
        hora: data.hora,
        servicio: data.servicio
    });
    */
}

// Deshabilitar domingos y días pasados
fechaInput.addEventListener('input', (e) => {
    const selectedDate = new Date(e.target.value);
    const dayOfWeek = selectedDate.getDay();
    
    // Domingo = 0
    if (dayOfWeek === 0) {
        alert('No atendemos los domingos. Por favor selecciona otro día.');
        e.target.value = '';
    }
});

// Actualizar horas disponibles según el día
fechaInput.addEventListener('change', (e) => {
    const selectedDate = new Date(e.target.value);
    const dayOfWeek = selectedDate.getDay();
    const horaSelect = document.getElementById('hora');
    
    // Sábado = 6, solo disponible hasta las 2 PM
    if (dayOfWeek === 6) {
        // Deshabilitar opciones después de las 2 PM
        Array.from(horaSelect.options).forEach(option => {
            const hour = parseInt(option.value.split(':')[0]);
            if (hour >= 14) {
                option.disabled = true;
                option.style.display = 'none';
            } else {
                option.disabled = false;
                option.style.display = 'block';
            }
        });
    } else {
        // Habilitar todas las horas para días de semana
        Array.from(horaSelect.options).forEach(option => {
            option.disabled = false;
            option.style.display = 'block';
        });
    }
    
    // Resetear selección si era una hora deshabilitada
    if (horaSelect.options[horaSelect.selectedIndex]?.disabled) {
        horaSelect.value = '';
    }
});

// Animación de aparición al hacer scroll
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

// Observar elementos
document.querySelectorAll('.service-card, .about-content, .contact-item').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(el);
});

// Validación mejorada del formulario
function validatePhone(phone) {
    // Aceptar formato chileno: +56 9 1234 5678 o 912345678
    const phoneRegex = /^(\+?56)?[\s-]?9[\s-]?\d{4}[\s-]?\d{4}$/;
    return phoneRegex.test(phone.replace(/\s/g, ''));
}

document.getElementById('telefono').addEventListener('blur', (e) => {
    if (e.target.value && !validatePhone(e.target.value)) {
        e.target.style.borderColor = 'red';
        alert('Por favor ingresa un número de teléfono válido (ej: +56 9 1234 5678)');
    } else {
        e.target.style.borderColor = '#e0e0e0';
    }
});

// Función para administradores (opcional)
// Permite ver todas las citas agendadas
function viewAllAppointments() {
    const allAppointments = JSON.parse(localStorage.getItem('appointments')) || [];
    console.log('=== CITAS AGENDADAS ===');
    allAppointments.forEach((apt, index) => {
        console.log(`\nCita ${index + 1}:`);
        console.log(`Nombre: ${apt.nombre}`);
        console.log(`Fecha: ${apt.fecha}`);
        console.log(`Hora: ${apt.hora}`);
        console.log(`Servicio: ${apt.servicio}`);
        console.log(`Email: ${apt.email}`);
        console.log(`Estado: ${apt.estado}`);
    });
    return allAppointments;
}

// Función para cancelar una cita (opcional)
function cancelAppointment(appointmentId) {
    let appointments = JSON.parse(localStorage.getItem('appointments')) || [];
    const index = appointments.findIndex(apt => apt.id === appointmentId);
    
    if (index !== -1) {
        appointments[index].estado = 'cancelada';
        localStorage.setItem('appointments', JSON.stringify(appointments));
        console.log('Cita cancelada exitosamente');
        return true;
    }
    return false;
}

// Hacer funciones disponibles globalmente para testing
window.viewAllAppointments = viewAllAppointments;
window.cancelAppointment = cancelAppointment;
window.closeModal = closeModal;

// Log de bienvenida
console.log('Sistema de agendamiento cargado correctamente ✓');
console.log('Para ver todas las citas: viewAllAppointments()');
console.log('Para cancelar una cita: cancelAppointment(id)');
