// setup.js - Script para crear el primer usuario administrador
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

// Modelo de Usuario (igual que en server.js)
const usuarioSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    nombre: { type: String, required: true },
    rol: { type: String, default: 'admin' }
});

const Usuario = mongoose.model('Usuario', usuarioSchema);

async function setup() {
    try {
        console.log('\n🔧 CONFIGURACIÓN INICIAL - CREAR USUARIO ADMINISTRADOR\n');

        // Conectar a MongoDB
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/clinica-dental', {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });

        console.log('✅ Conectado a MongoDB\n');

        // Verificar si ya existe un admin
        const adminExistente = await Usuario.findOne({ rol: 'admin' });
        if (adminExistente) {
            console.log('⚠️  Ya existe un usuario administrador en la base de datos.');
            console.log(`   Email: ${adminExistente.email}`);
            console.log(`   Nombre: ${adminExistente.nombre}\n`);
            
            const respuesta = await question('¿Deseas crear otro administrador? (s/n): ');
            if (respuesta.toLowerCase() !== 's') {
                console.log('\nSetup cancelado.');
                process.exit(0);
            }
        }

        // Solicitar datos del nuevo admin
        const nombre = await question('Nombre del administrador: ');
        const email = await question('Email: ');
        const password = await question('Contraseña: ');
        const confirmPassword = await question('Confirmar contraseña: ');

        // Validaciones
        if (!nombre || !email || !password) {
            console.log('\n❌ Error: Todos los campos son obligatorios');
            process.exit(1);
        }

        if (password !== confirmPassword) {
            console.log('\n❌ Error: Las contraseñas no coinciden');
            process.exit(1);
        }

        if (password.length < 6) {
            console.log('\n❌ Error: La contraseña debe tener al menos 6 caracteres');
            process.exit(1);
        }

        // Verificar si el email ya existe
        const emailExistente = await Usuario.findOne({ email });
        if (emailExistente) {
            console.log('\n❌ Error: Este email ya está registrado');
            process.exit(1);
        }

        // Hash de la contraseña
        const passwordHash = await bcrypt.hash(password, 10);

        // Crear usuario admin
        const nuevoAdmin = new Usuario({
            email,
            password: passwordHash,
            nombre,
            rol: 'admin'
        });

        await nuevoAdmin.save();

        console.log('\n✅ Usuario administrador creado exitosamente!');
        console.log('\n📋 CREDENCIALES DE ACCESO:');
        console.log(`   Email: ${email}`);
        console.log(`   Contraseña: ${password}`);
        console.log('\n⚠️  IMPORTANTE: Guarda estas credenciales en un lugar seguro.\n');
        console.log('🌐 Accede al panel admin en: http://localhost:3000/admin.html\n');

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

// Ejecutar setup
setup();
