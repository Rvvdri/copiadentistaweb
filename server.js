// server.js - Servidor Backend con Node.js + Express + MongoDB
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const nodemailer = require('nodemailer');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Conectar a MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/clinica-dental', {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
.then(() => console.log('✅ Conectado a MongoDB'))
.catch(err => console.error('❌ Error conectando a MongoDB:', err));

// Modelo de Cita
const citaSchema = new mongoose.Schema({
    nombre: { type: String, required: true },
    email: { type: String, required: true },
    telefono: { type: String, required: true },
    fecha: { type: String, required: true },
    hora: { type: String, required: true },
    servicio: { type: String, required: true },
    mensaje: { type: String, default: '' },
    estado: { 
        type: String, 
        enum: ['pendiente', 'confirmada', 'cancelada', 'completada'],
        default: 'pendiente'
    },
    createdAt: { type: Date, default: Date.now },
    notificacionEnviada: { type: Boolean, default: false }
});

const Cita = mongoose.model('Cita', citaSchema);

// Modelo de Usuario Admin
const usuarioSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    nombre: { type: String, required: true },
    rol: { type: String, default: 'admin' }
});

const Usuario = mongoose.model('Usuario', usuarioSchema);

// Configurar nodemailer para enviar emails
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Función para enviar email
async function enviarEmail(destinatario, asunto, html) {
    try {
        await transporter.sendMail({
            from: `"Dr. Sonrisa" <${process.env.EMAIL_USER}>`,
            to: destinatario,
            subject: asunto,
            html: html
        });
        console.log('✅ Email enviado a:', destinatario);
        return true;
    } catch (error) {
        console.error('❌ Error enviando email:', error);
        return false;
    }
}

// Middleware de autenticación
function verificarToken(req, res, next) {
    const token = req.headers['authorization']?.split(' ')[1];
    
    if (!token) {
        return res.status(403).json({ error: 'Token no proporcionado' });
    }

    jwt.verify(token, process.env.JWT_SECRET || 'mi-secreto-super-seguro', (err, decoded) => {
        if (err) {
            return res.status(401).json({ error: 'Token inválido' });
        }
        req.usuario = decoded;
        next();
    });
}

// ==================== RUTAS PÚBLICAS ====================

// Ruta: Crear nueva cita
app.post('/api/citas', async (req, res) => {
    try {
        const { nombre, email, telefono, fecha, hora, servicio, mensaje } = req.body;

        // Validar datos
        if (!nombre || !email || !telefono || !fecha || !hora || !servicio) {
            return res.status(400).json({ error: 'Faltan datos obligatorios' });
        }

        // Verificar disponibilidad
        const citaExistente = await Cita.findOne({ fecha, hora, estado: { $ne: 'cancelada' } });
        if (citaExistente) {
            return res.status(409).json({ 
                error: 'Este horario ya está ocupado',
                disponible: false 
            });
        }

        // Crear nueva cita
        const nuevaCita = new Cita({
            nombre,
            email,
            telefono,
            fecha,
            hora,
            servicio,
            mensaje: mensaje || ''
        });

        await nuevaCita.save();

        // Enviar email al paciente
        const emailPaciente = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #00b4d8;">✅ Cita Agendada Exitosamente</h2>
                <p>Hola <strong>${nombre}</strong>,</p>
                <p>Tu cita ha sido agendada correctamente. Aquí están los detalles:</p>
                
                <div style="background: #f0f8ff; padding: 20px; border-radius: 10px; margin: 20px 0;">
                    <p><strong>📅 Fecha:</strong> ${fecha}</p>
                    <p><strong>🕐 Hora:</strong> ${hora}</p>
                    <p><strong>🦷 Servicio:</strong> ${servicio}</p>
                </div>

                <p><strong>Información importante:</strong></p>
                <ul>
                    <li>Por favor llega 10 minutos antes</li>
                    <li>Trae tu cédula de identidad</li>
                    <li>Si tienes seguro dental, trae tu tarjeta</li>
                </ul>

                <p><strong>Ubicación:</strong><br>
                Avenida Providencia 1234, Oficina 56<br>
                Providencia, Santiago</p>

                <p>Si necesitas cancelar o reprogramar, contáctanos al:<br>
                📞 +56 9 1234 5678<br>
                📧 contacto@drsonrisa.cl</p>

                <p style="margin-top: 30px; color: #666;">
                Saludos,<br>
                <strong>Dr. Sonrisa</strong>
                </p>
            </div>
        `;

        await enviarEmail(email, 'Confirmación de Cita - Dr. Sonrisa', emailPaciente);

        // Enviar email al dentista
        const emailDentista = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #00b4d8;">🔔 Nueva Cita Agendada</h2>
                
                <div style="background: #f0f8ff; padding: 20px; border-radius: 10px; margin: 20px 0;">
                    <h3>Información del Paciente:</h3>
                    <p><strong>Nombre:</strong> ${nombre}</p>
                    <p><strong>Email:</strong> ${email}</p>
                    <p><strong>Teléfono:</strong> ${telefono}</p>
                    
                    <h3 style="margin-top: 20px;">Detalles de la Cita:</h3>
                    <p><strong>📅 Fecha:</strong> ${fecha}</p>
                    <p><strong>🕐 Hora:</strong> ${hora}</p>
                    <p><strong>🦷 Servicio:</strong> ${servicio}</p>
                    
                    ${mensaje ? `<p><strong>📝 Mensaje:</strong> ${mensaje}</p>` : ''}
                </div>

                <p><a href="http://localhost:3000/admin.html" style="background: #00b4d8; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Ver Panel Admin</a></p>
            </div>
        `;

        await enviarEmail(
            process.env.ADMIN_EMAIL || 'admin@drsonrisa.cl', 
            `Nueva Cita: ${nombre} - ${fecha} ${hora}`, 
            emailDentista
        );

        res.status(201).json({ 
            mensaje: 'Cita creada exitosamente',
            cita: nuevaCita,
            emailEnviado: true
        });

    } catch (error) {
        console.error('Error al crear cita:', error);
        res.status(500).json({ error: 'Error al crear la cita' });
    }
});

// Ruta: Verificar disponibilidad
app.get('/api/disponibilidad/:fecha/:hora', async (req, res) => {
    try {
        const { fecha, hora } = req.params;
        
        const citaExistente = await Cita.findOne({ 
            fecha, 
            hora, 
            estado: { $ne: 'cancelada' } 
        });

        res.json({ disponible: !citaExistente });
    } catch (error) {
        res.status(500).json({ error: 'Error al verificar disponibilidad' });
    }
});

// ==================== RUTAS DE AUTENTICACIÓN ====================

// Ruta: Login
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const usuario = await Usuario.findOne({ email });
        if (!usuario) {
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }

        const passwordValido = await bcrypt.compare(password, usuario.password);
        if (!passwordValido) {
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }

        const token = jwt.sign(
            { id: usuario._id, email: usuario.email, rol: usuario.rol },
            process.env.JWT_SECRET || 'mi-secreto-super-seguro',
            { expiresIn: '24h' }
        );

        res.json({ 
            token, 
            usuario: { 
                nombre: usuario.nombre, 
                email: usuario.email, 
                rol: usuario.rol 
            } 
        });
    } catch (error) {
        res.status(500).json({ error: 'Error en el login' });
    }
});

// ==================== RUTAS PROTEGIDAS (ADMIN) ====================

// Ruta: Obtener todas las citas
app.get('/api/citas', verificarToken, async (req, res) => {
    try {
        const { estado, fecha } = req.query;
        
        let filtro = {};
        if (estado) filtro.estado = estado;
        if (fecha) filtro.fecha = fecha;

        const citas = await Cita.find(filtro).sort({ fecha: 1, hora: 1 });
        res.json(citas);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener citas' });
    }
});

// Ruta: Obtener cita por ID
app.get('/api/citas/:id', verificarToken, async (req, res) => {
    try {
        const cita = await Cita.findById(req.params.id);
        if (!cita) {
            return res.status(404).json({ error: 'Cita no encontrada' });
        }
        res.json(cita);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener cita' });
    }
});

// Ruta: Actualizar estado de cita
app.patch('/api/citas/:id/estado', verificarToken, async (req, res) => {
    try {
        const { estado } = req.body;
        
        const cita = await Cita.findByIdAndUpdate(
            req.params.id,
            { estado },
            { new: true }
        );

        if (!cita) {
            return res.status(404).json({ error: 'Cita no encontrada' });
        }

        // Enviar email al paciente sobre el cambio de estado
        let mensaje = '';
        if (estado === 'confirmada') {
            mensaje = `
                <h2 style="color: #28a745;">✅ Tu cita ha sido confirmada</h2>
                <p>Hola <strong>${cita.nombre}</strong>,</p>
                <p>Confirmamos tu cita para el <strong>${cita.fecha}</strong> a las <strong>${cita.hora}</strong>.</p>
                <p>¡Te esperamos!</p>
            `;
        } else if (estado === 'cancelada') {
            mensaje = `
                <h2 style="color: #dc3545;">❌ Tu cita ha sido cancelada</h2>
                <p>Hola <strong>${cita.nombre}</strong>,</p>
                <p>Tu cita para el <strong>${cita.fecha}</strong> a las <strong>${cita.hora}</strong> ha sido cancelada.</p>
                <p>Si deseas reagendar, contáctanos al +56 9 1234 5678</p>
            `;
        }

        if (mensaje) {
            await enviarEmail(cita.email, `Actualización de Cita - ${estado}`, mensaje);
        }

        res.json(cita);
    } catch (error) {
        res.status(500).json({ error: 'Error al actualizar cita' });
    }
});

// Ruta: Eliminar cita
app.delete('/api/citas/:id', verificarToken, async (req, res) => {
    try {
        const cita = await Cita.findByIdAndDelete(req.params.id);
        if (!cita) {
            return res.status(404).json({ error: 'Cita no encontrada' });
        }
        res.json({ mensaje: 'Cita eliminada exitosamente' });
    } catch (error) {
        res.status(500).json({ error: 'Error al eliminar cita' });
    }
});

// Ruta: Estadísticas del día
app.get('/api/estadisticas/hoy', verificarToken, async (req, res) => {
    try {
        const hoy = new Date().toISOString().split('T')[0];
        
        const citasHoy = await Cita.countDocuments({ fecha: hoy });
        const citasPendientes = await Cita.countDocuments({ fecha: hoy, estado: 'pendiente' });
        const citasConfirmadas = await Cita.countDocuments({ fecha: hoy, estado: 'confirmada' });
        
        res.json({
            total: citasHoy,
            pendientes: citasPendientes,
            confirmadas: citasConfirmadas
        });
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener estadísticas' });
    }
});

// Ruta: Crear usuario admin (solo para setup inicial)
app.post('/api/setup/admin', async (req, res) => {
    try {
        // Verificar si ya existe un admin
        const adminExistente = await Usuario.findOne({ rol: 'admin' });
        if (adminExistente) {
            return res.status(400).json({ error: 'Ya existe un usuario administrador' });
        }

        const { email, password, nombre } = req.body;
        
        const passwordHash = await bcrypt.hash(password, 10);
        
        const nuevoAdmin = new Usuario({
            email,
            password: passwordHash,
            nombre,
            rol: 'admin'
        });

        await nuevoAdmin.save();
        
        res.status(201).json({ mensaje: 'Usuario administrador creado exitosamente' });
    } catch (error) {
        res.status(500).json({ error: 'Error al crear usuario admin' });
    }
});

// Iniciar servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`\n🚀 Servidor corriendo en http://localhost:${PORT}`);
    console.log(`📊 Panel Admin: http://localhost:${PORT}/admin.html`);
    console.log(`🏥 Sitio Web: http://localhost:${PORT}/index.html\n`);
});
