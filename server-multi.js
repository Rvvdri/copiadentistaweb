// server-multi.js - Sistema completo de clínica dental multi-usuario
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
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/clinica-dental-multi', {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
.then(() => console.log('✅ Conectado a MongoDB'))
.catch(err => console.error('❌ Error conectando a MongoDB:', err));

// ==================== MODELOS ====================

// Modelo de Usuario (Dentistas, Recepcionistas, Limpieza, Admin)
const usuarioSchema = new mongoose.Schema({
    nombre: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    rol: { 
        type: String, 
        enum: ['ADMIN', 'DENTISTA', 'RECEPCIONISTA', 'LIMPIEZA'],
        required: true 
    },
    especialidad: { type: String }, // Solo para dentistas
    salaAsignada: { type: String }, // Solo para dentistas
    activo: { type: Boolean, default: true },
    telefono: { type: String },
    horarioLaboral: {
        lunes: { entrada: String, salida: String },
        martes: { entrada: String, salida: String },
        miercoles: { entrada: String, salida: String },
        jueves: { entrada: String, salida: String },
        viernes: { entrada: String, salida: String },
        sabado: { entrada: String, salida: String },
        domingo: { entrada: String, salida: String }
    },
    createdAt: { type: Date, default: Date.now }
});

const Usuario = mongoose.model('Usuario', usuarioSchema);

// Modelo de Paciente
const pacienteSchema = new mongoose.Schema({
    nombre: { type: String, required: true },
    email: { type: String, required: true },
    telefono: { type: String, required: true },
    rut: { type: String },
    fechaNacimiento: { type: Date },
    direccion: { type: String },
    alergias: [String],
    observaciones: { type: String },
    createdAt: { type: Date, default: Date.now }
});

const Paciente = mongoose.model('Paciente', pacienteSchema);

// Modelo de Cita
const citaSchema = new mongoose.Schema({
    paciente: {
        _id: { type: mongoose.Schema.Types.ObjectId, ref: 'Paciente' },
        nombre: { type: String, required: true },
        email: { type: String, required: true },
        telefono: { type: String, required: true }
    },
    dentista: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Usuario', 
        required: true 
    },
    sala: { type: String, required: true },
    fecha: { type: String, required: true },
    horaInicio: { type: String, required: true },
    horaFin: { type: String, required: true },
    servicio: { type: String, required: true },
    estado: { 
        type: String, 
        enum: ['pendiente', 'confirmada', 'en_atencion', 'completada', 'cancelada'],
        default: 'pendiente'
    },
    notas: { type: String, default: '' },
    creadaPor: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario' },
    createdAt: { type: Date, default: Date.now }
});

const Cita = mongoose.model('Cita', citaSchema);

// Modelo de Sala
const salaSchema = new mongoose.Schema({
    numero: { type: String, required: true, unique: true },
    nombre: { type: String },
    dentistaAsignado: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario' },
    estadoActual: { 
        type: String, 
        enum: ['disponible', 'ocupada', 'en_limpieza', 'mantenimiento'],
        default: 'disponible'
    },
    necesitaLimpieza: { type: Boolean, default: false },
    ultimaLimpieza: { type: Date },
    limpiadoPor: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario' },
    equipamiento: [String],
    activo: { type: Boolean, default: true }
});

const Sala = mongoose.model('Sala', salaSchema);

// Modelo de Marcaje (Entrada/Salida)
const marcajeSchema = new mongoose.Schema({
    usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
    tipo: { 
        type: String, 
        enum: ['entrada', 'salida'],
        required: true 
    },
    timestamp: { type: Date, default: Date.now },
    ubicacion: { type: String, default: 'Clínica Principal' },
    observaciones: { type: String }
});

const Marcaje = mongoose.model('Marcaje', marcajeSchema);

// Modelo de Limpieza de Salas
const limpiezaSchema = new mongoose.Schema({
    sala: { type: mongoose.Schema.Types.ObjectId, ref: 'Sala', required: true },
    personalLimpieza: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
    fecha: { type: String, required: true },
    horaInicio: { type: Date, required: true },
    horaFin: { type: Date },
    estado: { 
        type: String, 
        enum: ['pendiente', 'en_proceso', 'completada'],
        default: 'pendiente'
    },
    notas: { type: String }
});

const Limpieza = mongoose.model('Limpieza', limpiezaSchema);

// Configurar nodemailer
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
            from: `"Clínica Dental" <${process.env.EMAIL_USER}>`,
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

// ==================== MIDDLEWARE DE AUTENTICACIÓN ====================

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

// Middleware de verificación de roles
function verificarRol(...rolesPermitidos) {
    return (req, res, next) => {
        if (!rolesPermitidos.includes(req.usuario.rol)) {
            return res.status(403).json({ error: 'No tienes permisos para esta acción' });
        }
        next();
    };
}

// ==================== RUTAS DE AUTENTICACIÓN ====================

// Login universal
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const usuario = await Usuario.findOne({ email, activo: true });
        if (!usuario) {
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }

        const passwordValido = await bcrypt.compare(password, usuario.password);
        if (!passwordValido) {
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }

        const token = jwt.sign(
            { 
                id: usuario._id, 
                email: usuario.email, 
                rol: usuario.rol,
                nombre: usuario.nombre,
                salaAsignada: usuario.salaAsignada
            },
            process.env.JWT_SECRET || 'mi-secreto-super-seguro',
            { expiresIn: '24h' }
        );

        res.json({ 
            token, 
            usuario: { 
                id: usuario._id,
                nombre: usuario.nombre, 
                email: usuario.email, 
                rol: usuario.rol,
                especialidad: usuario.especialidad,
                salaAsignada: usuario.salaAsignada
            } 
        });
    } catch (error) {
        console.error('Error en login:', error);
        res.status(500).json({ error: 'Error en el login' });
    }
});

// ==================== RUTAS DE MARCAJE ====================

// Crear marcaje (entrada/salida)
app.post('/api/marcaje', verificarToken, async (req, res) => {
    try {
        const { tipo, observaciones } = req.body;

        // Obtener el último marcaje del usuario hoy
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);
        
        const ultimoMarcaje = await Marcaje.findOne({
            usuario: req.usuario.id,
            timestamp: { $gte: hoy }
        }).sort({ timestamp: -1 });

        // Validar que no haga dos entradas o dos salidas seguidas
        if (ultimoMarcaje && ultimoMarcaje.tipo === tipo) {
            return res.status(400).json({ 
                error: `No puedes marcar ${tipo} dos veces seguidas` 
            });
        }

        const nuevoMarcaje = new Marcaje({
            usuario: req.usuario.id,
            tipo,
            observaciones
        });

        await nuevoMarcaje.save();

        res.status(201).json({ 
            mensaje: `${tipo === 'entrada' ? 'Entrada' : 'Salida'} registrada exitosamente`,
            marcaje: nuevoMarcaje
        });

    } catch (error) {
        console.error('Error al crear marcaje:', error);
        res.status(500).json({ error: 'Error al registrar marcaje' });
    }
});

// Obtener marcajes del usuario actual (hoy)
app.get('/api/marcaje/mis-marcajes', verificarToken, async (req, res) => {
    try {
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);
        
        const marcajes = await Marcaje.find({
            usuario: req.usuario.id,
            timestamp: { $gte: hoy }
        }).sort({ timestamp: 1 });

        // Calcular horas trabajadas
        let horasTrabajadas = 0;
        for (let i = 0; i < marcajes.length - 1; i += 2) {
            if (marcajes[i].tipo === 'entrada' && marcajes[i + 1]?.tipo === 'salida') {
                const diff = marcajes[i + 1].timestamp - marcajes[i].timestamp;
                horasTrabajadas += diff / (1000 * 60 * 60); // convertir a horas
            }
        }

        res.json({ 
            marcajes,
            horasTrabajadas: horasTrabajadas.toFixed(2),
            ultimoMarcaje: marcajes[marcajes.length - 1] || null
        });

    } catch (error) {
        console.error('Error al obtener marcajes:', error);
        res.status(500).json({ error: 'Error al obtener marcajes' });
    }
});

// Obtener marcajes de todos (solo admin)
app.get('/api/marcaje/todos', verificarToken, verificarRol('ADMIN'), async (req, res) => {
    try {
        const { fecha, usuario } = req.query;
        
        let filtro = {};
        if (fecha) {
            const fechaInicio = new Date(fecha);
            fechaInicio.setHours(0, 0, 0, 0);
            const fechaFin = new Date(fecha);
            fechaFin.setHours(23, 59, 59, 999);
            filtro.timestamp = { $gte: fechaInicio, $lte: fechaFin };
        }
        if (usuario) filtro.usuario = usuario;

        const marcajes = await Marcaje.find(filtro)
            .populate('usuario', 'nombre email rol')
            .sort({ timestamp: -1 });

        res.json(marcajes);

    } catch (error) {
        console.error('Error al obtener marcajes:', error);
        res.status(500).json({ error: 'Error al obtener marcajes' });
    }
});

// ==================== RUTAS DE CITAS ====================

// Crear nueva cita (Paciente público o Recepcionista)
app.post('/api/citas', async (req, res) => {
    try {
        const { paciente, dentista, sala, fecha, horaInicio, horaFin, servicio, notas } = req.body;

        // Validar datos
        if (!paciente || !dentista || !fecha || !horaInicio || !horaFin || !servicio) {
            return res.status(400).json({ error: 'Faltan datos obligatorios' });
        }

        // Verificar disponibilidad del dentista
        const citaExistente = await Cita.findOne({ 
            dentista,
            fecha, 
            $or: [
                { horaInicio: { $lte: horaInicio }, horaFin: { $gt: horaInicio } },
                { horaInicio: { $lt: horaFin }, horaFin: { $gte: horaFin } }
            ],
            estado: { $ne: 'cancelada' } 
        });

        if (citaExistente) {
            return res.status(409).json({ 
                error: 'Este horario ya está ocupado para este dentista',
                disponible: false 
            });
        }

        // Crear nueva cita
        const nuevaCita = new Cita({
            paciente,
            dentista,
            sala: sala || 'Por asignar',
            fecha,
            horaInicio,
            horaFin,
            servicio,
            notas: notas || ''
        });

        await nuevaCita.save();

        // Poblar información del dentista
        await nuevaCita.populate('dentista', 'nombre email especialidad');

        // Enviar email al paciente
        const emailPaciente = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #00b4d8;">✅ Cita Agendada Exitosamente</h2>
                <p>Hola <strong>${paciente.nombre}</strong>,</p>
                <p>Tu cita ha sido agendada correctamente.</p>
                
                <div style="background: #f0f8ff; padding: 20px; border-radius: 10px; margin: 20px 0;">
                    <p><strong>👨‍⚕️ Dentista:</strong> ${nuevaCita.dentista.nombre}</p>
                    <p><strong>🏥 Especialidad:</strong> ${nuevaCita.dentista.especialidad || 'General'}</p>
                    <p><strong>📅 Fecha:</strong> ${fecha}</p>
                    <p><strong>🕐 Hora:</strong> ${horaInicio} - ${horaFin}</p>
                    <p><strong>🦷 Servicio:</strong> ${servicio}</p>
                    ${sala !== 'Por asignar' ? `<p><strong>🚪 Sala:</strong> ${sala}</p>` : ''}
                </div>

                <p><strong>Información importante:</strong></p>
                <ul>
                    <li>Por favor llega 10 minutos antes</li>
                    <li>Trae tu cédula de identidad</li>
                </ul>
            </div>
        `;

        await enviarEmail(paciente.email, 'Confirmación de Cita - Clínica Dental', emailPaciente);

        // Enviar email al dentista
        const emailDentista = `
            <h2>🔔 Nueva Cita Agendada</h2>
            <p><strong>Paciente:</strong> ${paciente.nombre}</p>
            <p><strong>Fecha:</strong> ${fecha}</p>
            <p><strong>Hora:</strong> ${horaInicio} - ${horaFin}</p>
            <p><strong>Servicio:</strong> ${servicio}</p>
            ${notas ? `<p><strong>Notas:</strong> ${notas}</p>` : ''}
        `;

        await enviarEmail(nuevaCita.dentista.email, `Nueva Cita: ${paciente.nombre}`, emailDentista);

        res.status(201).json({ 
            mensaje: 'Cita creada exitosamente',
            cita: nuevaCita
        });

    } catch (error) {
        console.error('Error al crear cita:', error);
        res.status(500).json({ error: 'Error al crear la cita' });
    }
});

// Obtener citas según el rol
app.get('/api/citas', verificarToken, async (req, res) => {
    try {
        const { estado, fecha } = req.query;
        
        let filtro = {};

        // Filtrar según el rol
        if (req.usuario.rol === 'DENTISTA') {
            // Dentistas solo ven sus propias citas
            filtro.dentista = req.usuario.id;
        }
        // Recepcionistas y Admin ven todas las citas

        if (estado) filtro.estado = estado;
        if (fecha) filtro.fecha = fecha;

        const citas = await Cita.find(filtro)
            .populate('dentista', 'nombre email especialidad salaAsignada')
            .populate('creadaPor', 'nombre rol')
            .sort({ fecha: 1, horaInicio: 1 });

        res.json(citas);

    } catch (error) {
        console.error('Error al obtener citas:', error);
        res.status(500).json({ error: 'Error al obtener citas' });
    }
});

// Obtener cita por ID
app.get('/api/citas/:id', verificarToken, async (req, res) => {
    try {
        const cita = await Cita.findById(req.params.id)
            .populate('dentista', 'nombre email especialidad salaAsignada telefono')
            .populate('creadaPor', 'nombre rol');

        if (!cita) {
            return res.status(404).json({ error: 'Cita no encontrada' });
        }

        // Verificar permisos: dentista solo ve sus citas
        if (req.usuario.rol === 'DENTISTA' && cita.dentista._id.toString() !== req.usuario.id) {
            return res.status(403).json({ error: 'No tienes permiso para ver esta cita' });
        }

        res.json(cita);

    } catch (error) {
        console.error('Error al obtener cita:', error);
        res.status(500).json({ error: 'Error al obtener cita' });
    }
});

// Actualizar estado de cita
app.patch('/api/citas/:id/estado', verificarToken, verificarRol('DENTISTA', 'RECEPCIONISTA', 'ADMIN'), async (req, res) => {
    try {
        const { estado } = req.body;
        
        const cita = await Cita.findById(req.params.id)
            .populate('dentista', 'nombre email');

        if (!cita) {
            return res.status(404).json({ error: 'Cita no encontrada' });
        }

        // Verificar permisos: dentista solo puede modificar sus citas
        if (req.usuario.rol === 'DENTISTA' && cita.dentista._id.toString() !== req.usuario.id) {
            return res.status(403).json({ error: 'No tienes permiso para modificar esta cita' });
        }

        cita.estado = estado;
        await cita.save();

        // Si la cita se marca como completada, marcar sala como necesita limpieza
        if (estado === 'completada') {
            await Sala.findOneAndUpdate(
                { numero: cita.sala },
                { necesitaLimpieza: true, estadoActual: 'disponible' }
            );
        }

        // Enviar email al paciente
        let mensaje = '';
        if (estado === 'confirmada') {
            mensaje = `
                <h2 style="color: #28a745;">✅ Tu cita ha sido confirmada</h2>
                <p>Hola <strong>${cita.paciente.nombre}</strong>,</p>
                <p>Confirmamos tu cita con <strong>${cita.dentista.nombre}</strong></p>
                <p>Fecha: <strong>${cita.fecha}</strong></p>
                <p>Hora: <strong>${cita.horaInicio}</strong></p>
            `;
        } else if (estado === 'cancelada') {
            mensaje = `
                <h2 style="color: #dc3545;">❌ Tu cita ha sido cancelada</h2>
                <p>Hola <strong>${cita.paciente.nombre}</strong>,</p>
                <p>Tu cita del <strong>${cita.fecha}</strong> a las <strong>${cita.horaInicio}</strong> ha sido cancelada.</p>
            `;
        }

        if (mensaje) {
            await enviarEmail(cita.paciente.email, `Actualización de Cita - ${estado}`, mensaje);
        }

        res.json(cita);

    } catch (error) {
        console.error('Error al actualizar cita:', error);
        res.status(500).json({ error: 'Error al actualizar cita' });
    }
});

// Estadísticas del día (por dentista o general)
app.get('/api/estadisticas/hoy', verificarToken, async (req, res) => {
    try {
        const hoy = new Date().toISOString().split('T')[0];
        
        let filtro = { fecha: hoy };
        
        // Si es dentista, solo sus estadísticas
        if (req.usuario.rol === 'DENTISTA') {
            filtro.dentista = req.usuario.id;
        }
        
        const total = await Cita.countDocuments(filtro);
        const pendientes = await Cita.countDocuments({ ...filtro, estado: 'pendiente' });
        const confirmadas = await Cita.countDocuments({ ...filtro, estado: 'confirmada' });
        const enAtencion = await Cita.countDocuments({ ...filtro, estado: 'en_atencion' });
        const completadas = await Cita.countDocuments({ ...filtro, estado: 'completada' });
        
        res.json({
            total,
            pendientes,
            confirmadas,
            enAtencion,
            completadas
        });

    } catch (error) {
        console.error('Error al obtener estadísticas:', error);
        res.status(500).json({ error: 'Error al obtener estadísticas' });
    }
});

// ==================== RUTAS DE SALAS ====================

// Obtener todas las salas
app.get('/api/salas', verificarToken, async (req, res) => {
    try {
        const salas = await Sala.find({ activo: true })
            .populate('dentistaAsignado', 'nombre especialidad')
            .populate('limpiadoPor', 'nombre');

        res.json(salas);

    } catch (error) {
        console.error('Error al obtener salas:', error);
        res.status(500).json({ error: 'Error al obtener salas' });
    }
});

// Obtener salas disponibles para limpieza
app.get('/api/salas/disponibles-limpieza', verificarToken, verificarRol('LIMPIEZA', 'ADMIN'), async (req, res) => {
    try {
        const ahora = new Date();
        const horaActual = `${ahora.getHours().toString().padStart(2, '0')}:${ahora.getMinutes().toString().padStart(2, '0')}`;
        const fechaHoy = ahora.toISOString().split('T')[0];

        // Obtener todas las salas que necesitan limpieza o están disponibles
        const salas = await Sala.find({ 
            activo: true,
            estadoActual: { $in: ['disponible'] }
        }).populate('dentistaAsignado', 'nombre');

        // Para cada sala, verificar cuándo estará disponible
        const salasConDisponibilidad = await Promise.all(salas.map(async (sala) => {
            // Buscar próxima cita en esta sala
            const proximaCita = await Cita.findOne({
                sala: sala.numero,
                fecha: fechaHoy,
                horaInicio: { $gt: horaActual },
                estado: { $ne: 'cancelada' }
            }).sort({ horaInicio: 1 });

            // Buscar cita actual
            const citaActual = await Cita.findOne({
                sala: sala.numero,
                fecha: fechaHoy,
                horaInicio: { $lte: horaActual },
                horaFin: { $gt: horaActual },
                estado: { $in: ['confirmada', 'en_atencion'] }
            }).populate('paciente');

            return {
                ...sala.toObject(),
                disponibleAhora: !citaActual,
                disponibleHasta: proximaCita ? proximaCita.horaInicio : '18:00',
                citaActual: citaActual ? {
                    paciente: citaActual.paciente.nombre,
                    horaFin: citaActual.horaFin
                } : null
            };
        }));

        res.json(salasConDisponibilidad);

    } catch (error) {
        console.error('Error al obtener salas disponibles:', error);
        res.status(500).json({ error: 'Error al obtener salas disponibles' });
    }
});

// Iniciar limpieza de sala
app.post('/api/limpieza/iniciar', verificarToken, verificarRol('LIMPIEZA', 'ADMIN'), async (req, res) => {
    try {
        const { salaId } = req.body;

        const sala = await Sala.findById(salaId);
        if (!sala) {
            return res.status(404).json({ error: 'Sala no encontrada' });
        }

        if (sala.estadoActual === 'en_limpieza') {
            return res.status(400).json({ error: 'Esta sala ya está en limpieza' });
        }

        // Actualizar estado de la sala
        sala.estadoActual = 'en_limpieza';
        await sala.save();

        // Crear registro de limpieza
        const nuevaLimpieza = new Limpieza({
            sala: salaId,
            personalLimpieza: req.usuario.id,
            fecha: new Date().toISOString().split('T')[0],
            horaInicio: new Date(),
            estado: 'en_proceso'
        });

        await nuevaLimpieza.save();

        res.json({ 
            mensaje: 'Limpieza iniciada',
            limpieza: nuevaLimpieza,
            sala 
        });

    } catch (error) {
        console.error('Error al iniciar limpieza:', error);
        res.status(500).json({ error: 'Error al iniciar limpieza' });
    }
});

// Finalizar limpieza de sala
app.post('/api/limpieza/finalizar/:id', verificarToken, verificarRol('LIMPIEZA', 'ADMIN'), async (req, res) => {
    try {
        const { notas } = req.body;

        const limpieza = await Limpieza.findById(req.params.id);
        if (!limpieza) {
            return res.status(404).json({ error: 'Registro de limpieza no encontrado' });
        }

        if (limpieza.personalLimpieza.toString() !== req.usuario.id && req.usuario.rol !== 'ADMIN') {
            return res.status(403).json({ error: 'No puedes finalizar una limpieza que no iniciaste' });
        }

        // Actualizar limpieza
        limpieza.horaFin = new Date();
        limpieza.estado = 'completada';
        limpieza.notas = notas || '';
        await limpieza.save();

        // Actualizar sala
        const sala = await Sala.findById(limpieza.sala);
        sala.estadoActual = 'disponible';
        sala.necesitaLimpieza = false;
        sala.ultimaLimpieza = new Date();
        sala.limpiadoPor = req.usuario.id;
        await sala.save();

        res.json({ 
            mensaje: 'Limpieza finalizada',
            limpieza,
            sala 
        });

    } catch (error) {
        console.error('Error al finalizar limpieza:', error);
        res.status(500).json({ error: 'Error al finalizar limpieza' });
    }
});

// Obtener historial de limpiezas
app.get('/api/limpieza/historial', verificarToken, async (req, res) => {
    try {
        const { fecha, sala } = req.query;
        
        let filtro = {};
        if (fecha) filtro.fecha = fecha;
        if (sala) filtro.sala = sala;

        // Si es personal de limpieza, solo ver su historial
        if (req.usuario.rol === 'LIMPIEZA') {
            filtro.personalLimpieza = req.usuario.id;
        }

        const limpiezas = await Limpieza.find(filtro)
            .populate('sala', 'numero nombre')
            .populate('personalLimpieza', 'nombre')
            .sort({ horaInicio: -1 });

        res.json(limpiezas);

    } catch (error) {
        console.error('Error al obtener historial:', error);
        res.status(500).json({ error: 'Error al obtener historial' });
    }
});

// ==================== RUTAS DE USUARIOS (ADMIN) ====================

// Crear usuario (solo admin)
app.post('/api/usuarios', verificarToken, verificarRol('ADMIN'), async (req, res) => {
    try {
        const { nombre, email, password, rol, especialidad, salaAsignada, telefono, horarioLaboral } = req.body;

        // Verificar si el email ya existe
        const usuarioExistente = await Usuario.findOne({ email });
        if (usuarioExistente) {
            return res.status(400).json({ error: 'Este email ya está registrado' });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const nuevoUsuario = new Usuario({
            nombre,
            email,
            password: passwordHash,
            rol,
            especialidad,
            salaAsignada,
            telefono,
            horarioLaboral
        });

        await nuevoUsuario.save();

        res.status(201).json({ 
            mensaje: 'Usuario creado exitosamente',
            usuario: {
                id: nuevoUsuario._id,
                nombre: nuevoUsuario.nombre,
                email: nuevoUsuario.email,
                rol: nuevoUsuario.rol
            }
        });

    } catch (error) {
        console.error('Error al crear usuario:', error);
        res.status(500).json({ error: 'Error al crear usuario' });
    }
});

// Obtener todos los usuarios (admin y recepcionista)
app.get('/api/usuarios', verificarToken, verificarRol('ADMIN', 'RECEPCIONISTA'), async (req, res) => {
    try {
        const { rol } = req.query;
        
        let filtro = { activo: true };
        if (rol) filtro.rol = rol;

        const usuarios = await Usuario.find(filtro).select('-password');

        res.json(usuarios);

    } catch (error) {
        console.error('Error al obtener usuarios:', error);
        res.status(500).json({ error: 'Error al obtener usuarios' });
    }
});

// Obtener dentistas con sus horarios disponibles
app.get('/api/dentistas/disponibilidad', verificarToken, async (req, res) => {
    try {
        const { fecha } = req.query;

        const dentistas = await Usuario.find({ 
            rol: 'DENTISTA', 
            activo: true 
        }).select('-password');

        // Para cada dentista, obtener sus citas del día
        const dentistasConDisponibilidad = await Promise.all(dentistas.map(async (dentista) => {
            const citas = await Cita.find({
                dentista: dentista._id,
                fecha: fecha,
                estado: { $ne: 'cancelada' }
            }).select('horaInicio horaFin');

            return {
                ...dentista.toObject(),
                citasDelDia: citas
            };
        }));

        res.json(dentistasConDisponibilidad);

    } catch (error) {
        console.error('Error al obtener disponibilidad:', error);
        res.status(500).json({ error: 'Error al obtener disponibilidad' });
    }
});

// ==================== CONFIGURACIÓN INICIAL ====================

// Crear usuario inicial (solo si no hay ningún admin)
app.post('/api/setup/inicial', async (req, res) => {
    try {
        const adminExistente = await Usuario.findOne({ rol: 'ADMIN' });
        if (adminExistente) {
            return res.status(400).json({ error: 'Ya existe un usuario administrador' });
        }

        const { nombre, email, password } = req.body;
        
        const passwordHash = await bcrypt.hash(password, 10);
        
        const nuevoAdmin = new Usuario({
            nombre,
            email,
            password: passwordHash,
            rol: 'ADMIN'
        });

        await nuevoAdmin.save();
        
        res.status(201).json({ mensaje: 'Usuario administrador creado exitosamente' });

    } catch (error) {
        console.error('Error al crear admin:', error);
        res.status(500).json({ error: 'Error al crear usuario admin' });
    }
});

// Iniciar servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`\n🚀 Servidor corriendo en http://localhost:${PORT}`);
    console.log(`🏥 Sistema Multi-Usuario de Clínica Dental`);
    console.log(`👨‍⚕️ Panel Dentista: http://localhost:${PORT}/dentista.html`);
    console.log(`👩‍💼 Panel Recepcionista: http://localhost:${PORT}/recepcionista.html`);
    console.log(`🧹 Panel Limpieza: http://localhost:${PORT}/limpieza.html`);
    console.log(`⚙️  Panel Admin: http://localhost:${PORT}/admin-multi.html\n`);
});
