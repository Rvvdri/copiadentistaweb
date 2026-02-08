// setup-multi.js - Configuración inicial del sistema multi-usuario
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

// Modelos (igual que en server-multi.js)
const usuarioSchema = new mongoose.Schema({
    nombre: String,
    email: { type: String, unique: true },
    password: String,
    rol: String,
    especialidad: String,
    salaAsignada: String,
    activo: { type: Boolean, default: true },
    telefono: String,
    horarioLaboral: Object
});

const salaSchema = new mongoose.Schema({
    numero: { type: String, unique: true },
    nombre: String,
    dentistaAsignado: mongoose.Schema.Types.ObjectId,
    estadoActual: { type: String, default: 'disponible' },
    necesitaLimpieza: { type: Boolean, default: false },
    activo: { type: Boolean, default: true }
});

const Usuario = mongoose.model('Usuario', usuarioSchema);
const Sala = mongoose.model('Sala', salaSchema);

async function setup() {
    try {
        console.log('\n🏥 CONFIGURACIÓN INICIAL - SISTEMA MULTI-USUARIO\n');

        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/clinica-dental-multi');
        console.log('✅ Conectado a MongoDB\n');

        // Verificar si ya hay datos
        const usuariosCount = await Usuario.countDocuments();
        if (usuariosCount > 0) {
            console.log('⚠️  Ya existen usuarios en el sistema.');
            const respuesta = await question('¿Deseas borrar todo y empezar de cero? (s/n): ');
            if (respuesta.toLowerCase() === 's') {
                await Usuario.deleteMany({});
                await Sala.deleteMany({});
                console.log('✅ Base de datos limpiada\n');
            } else {
                console.log('\nSetup cancelado.');
                process.exit(0);
            }
        }

        console.log('🔧 CREANDO DATOS DE EJEMPLO...\n');

        // ==================== CREAR SALAS ====================
        console.log('📍 Creando salas...');
        const salas = await Sala.insertMany([
            { numero: 'Sala 1', nombre: 'Consultorio Principal', estadoActual: 'disponible' },
            { numero: 'Sala 2', nombre: 'Consultorio 2', estadoActual: 'disponible' },
            { numero: 'Sala 3', nombre: 'Consultorio 3', estadoActual: 'disponible' },
            { numero: 'Sala 4', nombre: 'Consultorio 4', estadoActual: 'disponible' },
            { numero: 'Sala 5', nombre: 'Consultorio 5', estadoActual: 'disponible' }
        ]);
        console.log(`✅ ${salas.length} salas creadas\n`);

        // ==================== CREAR USUARIOS ====================

        // 1. ADMINISTRADOR
        console.log('👤 Creando administrador...');
        const adminPassword = await bcrypt.hash('admin123', 10);
        await Usuario.create({
            nombre: 'Administrador General',
            email: 'admin@clinica.cl',
            password: adminPassword,
            rol: 'ADMIN',
            telefono: '+56912345678'
        });
        console.log('✅ Admin creado: admin@clinica.cl / admin123\n');

        // 2. DENTISTAS (5)
        console.log('🦷 Creando dentistas...');
        const passwordDentista = await bcrypt.hash('dentista123', 10);
        const dentistas = await Usuario.insertMany([
            {
                nombre: 'Dr. Juan Pérez',
                email: 'dr.juanito@clinica.cl',
                password: passwordDentista,
                rol: 'DENTISTA',
                especialidad: 'Endodoncia',
                salaAsignada: 'Sala 1',
                telefono: '+56987654321',
                horarioLaboral: {
                    lunes: { entrada: '08:00', salida: '18:00' },
                    martes: { entrada: '08:00', salida: '18:00' },
                    miercoles: { entrada: '08:00', salida: '18:00' },
                    jueves: { entrada: '08:00', salida: '18:00' },
                    viernes: { entrada: '08:00', salida: '14:00' }
                }
            },
            {
                nombre: 'Dra. María López',
                email: 'dra.maria@clinica.cl',
                password: passwordDentista,
                rol: 'DENTISTA',
                especialidad: 'Ortodoncia',
                salaAsignada: 'Sala 2',
                telefono: '+56911111111'
            },
            {
                nombre: 'Dr. Carlos Gómez',
                email: 'dr.carlos@clinica.cl',
                password: passwordDentista,
                rol: 'DENTISTA',
                especialidad: 'Odontología General',
                salaAsignada: 'Sala 3',
                telefono: '+56922222222'
            },
            {
                nombre: 'Dra. Ana Martínez',
                email: 'dra.ana@clinica.cl',
                password: passwordDentista,
                rol: 'DENTISTA',
                especialidad: 'Periodoncia',
                salaAsignada: 'Sala 4',
                telefono: '+56933333333'
            },
            {
                nombre: 'Dr. Luis Torres',
                email: 'dr.luis@clinica.cl',
                password: passwordDentista,
                rol: 'DENTISTA',
                especialidad: 'Implantología',
                salaAsignada: 'Sala 5',
                telefono: '+56944444444'
            }
        ]);
        console.log(`✅ ${dentistas.length} dentistas creados\n`);

        // Asignar dentistas a salas
        for (let i = 0; i < salas.length; i++) {
            await Sala.findByIdAndUpdate(salas[i]._id, { dentistaAsignado: dentistas[i]._id });
        }

        // 3. RECEPCIONISTAS (4)
        console.log('👩‍💼 Creando recepcionistas...');
        const passwordRecep = await bcrypt.hash('recep123', 10);
        const recepcionistas = await Usuario.insertMany([
            { nombre: 'Ana Recepción', email: 'recep1@clinica.cl', password: passwordRecep, rol: 'RECEPCIONISTA' },
            { nombre: 'Carmen Recepción', email: 'recep2@clinica.cl', password: passwordRecep, rol: 'RECEPCIONISTA' },
            { nombre: 'Laura Recepción', email: 'recep3@clinica.cl', password: passwordRecep, rol: 'RECEPCIONISTA' },
            { nombre: 'Patricia Recepción', email: 'recep4@clinica.cl', password: passwordRecep, rol: 'RECEPCIONISTA' }
        ]);
        console.log(`✅ ${recepcionistas.length} recepcionistas creadas\n`);

        // 4. PERSONAL DE LIMPIEZA (3)
        console.log('🧹 Creando personal de limpieza...');
        const passwordLimp = await bcrypt.hash('limpieza123', 10);
        const limpieza = await Usuario.insertMany([
            { nombre: 'María González', email: 'limpieza1@clinica.cl', password: passwordLimp, rol: 'LIMPIEZA' },
            { nombre: 'Carmen Flores', email: 'limpieza2@clinica.cl', password: passwordLimp, rol: 'LIMPIEZA' },
            { nombre: 'Rosa Jiménez', email: 'limpieza3@clinica.cl', password: passwordLimp, rol: 'LIMPIEZA' }
        ]);
        console.log(`✅ ${limpieza.length} personal de limpieza creado\n`);

        // ==================== RESUMEN ====================
        console.log('\n╔════════════════════════════════════════════════════════════╗');
        console.log('║           SISTEMA CONFIGURADO EXITOSAMENTE                ║');
        console.log('╠════════════════════════════════════════════════════════════╣');
        console.log('║                                                            ║');
        console.log('║  📋 CREDENCIALES DE ACCESO:                               ║');
        console.log('║                                                            ║');
        console.log('║  👨‍💼 ADMINISTRADOR:                                        ║');
        console.log('║     Email: admin@clinica.cl                                ║');
        console.log('║     Contraseña: admin123                                   ║');
        console.log('║     URL: http://localhost:3000/admin-multi.html            ║');
        console.log('║                                                            ║');
        console.log('║  🦷 DENTISTAS (5 usuarios):                               ║');
        console.log('║     Email: dr.juanito@clinica.cl                          ║');
        console.log('║     Email: dra.maria@clinica.cl                           ║');
        console.log('║     Email: dr.carlos@clinica.cl                           ║');
        console.log('║     Email: dra.ana@clinica.cl                             ║');
        console.log('║     Email: dr.luis@clinica.cl                             ║');
        console.log('║     Contraseña (todos): dentista123                       ║');
        console.log('║     URL: http://localhost:3000/dentista.html               ║');
        console.log('║                                                            ║');
        console.log('║  👩‍💼 RECEPCIONISTAS (4 usuarios):                         ║');
        console.log('║     Email: recep1@clinica.cl a recep4@clinica.cl          ║');
        console.log('║     Contraseña: recep123                                   ║');
        console.log('║     URL: http://localhost:3000/recepcionista.html          ║');
        console.log('║                                                            ║');
        console.log('║  🧹 LIMPIEZA (3 usuarios):                                ║');
        console.log('║     Email: limpieza1@clinica.cl a limpieza3@clinica.cl    ║');
        console.log('║     Contraseña: limpieza123                                ║');
        console.log('║     URL: http://localhost:3000/limpieza.html               ║');
        console.log('║                                                            ║');
        console.log('║  🏥 SALAS CREADAS: 5                                      ║');
        console.log('║                                                            ║');
        console.log('╚════════════════════════════════════════════════════════════╝\n');

        console.log('⚠️  IMPORTANTE: Guarda estas credenciales en un lugar seguro.\n');
        console.log('🚀 Para iniciar el servidor ejecuta: npm start\n');

        process.exit(0);

    } catch (error) {
        console.error('\n❌ Error durante el setup:', error.message);
        process.exit(1);
    }
}

function question(prompt) {
    return new Promise((resolve) => {
        rl.question(prompt, (answer) => {
            resolve(answer);
        });
    });
}

setup();
