# 📁 GUÍA COMPLETA DE ORGANIZACIÓN DE ARCHIVOS

## 🎯 PROBLEMA ACTUAL

Tienes muchos archivos descargados pero no sabes cómo organizarlos ni cuál usar.

Tienes **DOS SISTEMAS DIFERENTES**:

1. **Sistema Simple** (1 solo admin) - Archivos originales
2. **Sistema Multi-Usuario** (dentistas, recepcionistas, limpieza) - Archivos nuevos

---

## 📦 ESTRUCTURA CORRECTA DE CARPETAS

Debes crear esta estructura en tu computadora:

```
📁 clinica-dental/
├── 📁 public/                    ← CARPETA PARA PÁGINAS WEB
│   ├── index.html               ← Página principal (para pacientes)
│   ├── styles.css               ← Estilos de la página principal
│   ├── script.js                ← JavaScript de la página principal
│   ├── admin.html               ← Panel admin simple
│   ├── admin.js                 ← JavaScript admin simple
│   ├── dentista.html            ← Panel para dentistas (NUEVO)
│   ├── dentista.js              ← JavaScript dentistas (NUEVO)
│   ├── limpieza.html            ← Panel para limpieza (NUEVO)
│   └── admin-multi.html         ← Panel admin multi (FALTA CREAR)
│
├── server.js                     ← Servidor SIMPLE (1 admin)
├── server-multi.js              ← Servidor MULTI-USUARIO (NUEVO)
├── setup.js                     ← Setup sistema simple
├── setup-multi.js               ← Setup sistema multi (NUEVO)
├── package.json                 ← Dependencias
├── .env                         ← Configuración (CREAR)
├── .env.example                 ← Ejemplo de configuración
├── README.md                    ← Instrucciones sistema simple
├── README-BACKEND.md            ← Instrucciones backend simple
└── README-SISTEMA-MULTI.md      ← Instrucciones sistema multi (NUEVO)
```

---

## 🔧 PASO A PASO - CONFIGURACIÓN COMPLETA

### **PASO 1: Crear la carpeta principal**

En tu computadora, crea una carpeta llamada `clinica-dental` donde quieras.

Ejemplo:
- Windows: `C:\Users\TuNombre\clinica-dental\`
- Mac/Linux: `/Users/tunombre/clinica-dental/`

---

### **PASO 2: Organizar los archivos descargados**

Todos los archivos que descargaste, organízalos así:

#### **A) Crear carpeta `public`**
Dentro de `clinica-dental`, crea una carpeta llamada `public`

#### **B) Mover archivos HTML, CSS, JS a `public`**
Mueve ESTOS archivos a la carpeta `public/`:
```
index.html          → public/index.html
styles.css          → public/styles.css
script.js           → public/script.js
admin.html          → public/admin.html
admin.js            → public/admin.js
dentista.html       → public/dentista.html
dentista.js         → public/dentista.js
limpieza.html       → public/limpieza.html
```

#### **C) Dejar archivos de servidor en la raíz**
Deja ESTOS archivos en `clinica-dental/` (NO en public):
```
server.js
server-multi.js
setup.js
setup-multi.js
package.json
.env.example
README.md
README-BACKEND.md
README-SISTEMA-MULTI.md
```

---

### **PASO 3: Crear archivo `.env`**

En la carpeta principal `clinica-dental/`, crea un archivo llamado `.env` (exactamente así, con el punto al inicio).

**Contenido del archivo `.env`:**
```env
# Puerto del servidor
PORT=3000

# Base de Datos MongoDB
# Opción 1: Local
MONGODB_URI=mongodb://localhost:27017/clinica-dental-multi

# Opción 2: MongoDB Atlas (nube - recomendado)
# MONGODB_URI=mongodb+srv://usuario:password@cluster.mongodb.net/clinica-dental

# Email (Gmail)
EMAIL_USER=tu-email@gmail.com
EMAIL_PASS=aqui-va-la-contraseña-de-aplicacion-de-gmail

# Email del admin
ADMIN_EMAIL=admin@clinica.cl

# Seguridad
JWT_SECRET=cambia-esto-por-algo-super-aleatorio-123456789
```

**⚠️ IMPORTANTE:**
- `EMAIL_USER`: Tu email de Gmail
- `EMAIL_PASS`: NO es tu contraseña normal, es una "contraseña de aplicación" que debes generar en Google

---

### **PASO 4: Instalar Node.js**

Si no lo tienes instalado:
1. Ve a https://nodejs.org
2. Descarga la versión LTS (recomendada)
3. Instala normalmente
4. Verifica en terminal/cmd:
```bash
node --version
```

---

### **PASO 5: Instalar MongoDB**

**Opción A: MongoDB Atlas (MÁS FÁCIL - Recomendado)**
1. Ve a https://www.mongodb.com/atlas
2. Crea cuenta gratis
3. Crea un cluster (botón "Build a Database" → Free)
4. Espera 3-5 minutos
5. Click en "Connect" → "Connect your application"
6. Copia el connection string
7. Pégalo en `.env` en `MONGODB_URI`

**Opción B: MongoDB Local**
1. Descarga de https://www.mongodb.com/try/download/community
2. Instala
3. Deja `MONGODB_URI=mongodb://localhost:27017/clinica-dental-multi` en `.env`

---

### **PASO 6: Configurar Gmail para emails**

1. Ve a tu cuenta de Google → Seguridad
2. Activa "Verificación en 2 pasos"
3. Ve a https://myaccount.google.com/apppasswords
4. Genera una contraseña para "Correo" → "Otro"
5. Copia la contraseña de 16 caracteres
6. Pégala en `.env` en `EMAIL_PASS`

---

### **PASO 7: Instalar dependencias**

Abre terminal/cmd en la carpeta `clinica-dental/` y ejecuta:

```bash
npm install
```

Esto descarga e instala:
- express
- mongoose
- cors
- nodemailer
- bcryptjs
- jsonwebtoken

---

### **PASO 8: Decidir qué sistema usar**

Ahora debes elegir:

#### **OPCIÓN A: Sistema Multi-Usuario** (El que creé nuevo)
- 5 Dentistas
- 4 Recepcionistas  
- 3 Personal de Limpieza
- 1 Admin
- Sistema de marcaje
- Gestión de salas

**Para usar este:**
```bash
# 1. Crear usuarios de ejemplo
npm run setup-multi

# 2. Iniciar servidor
npm run start-multi
```

**Abrir páginas:**
- Pacientes: http://localhost:3000/index.html
- Dentistas: http://localhost:3000/dentista.html
- Limpieza: http://localhost:3000/limpieza.html

#### **OPCIÓN B: Sistema Simple** (El original)
- Solo 1 Admin
- Sistema básico de citas
- Más simple

**Para usar este:**
```bash
# 1. Crear admin
npm run setup

# 2. Iniciar servidor
npm start
```

**Abrir páginas:**
- Pacientes: http://localhost:3000/index.html
- Admin: http://localhost:3000/admin.html

---

## 🎯 ESTRUCTURA FINAL (después de organizar)

```
clinica-dental/
│
├── public/                      ← Páginas web (HTML, CSS, JS)
│   ├── index.html              ← http://localhost:3000/index.html
│   ├── styles.css
│   ├── script.js
│   ├── admin.html              ← http://localhost:3000/admin.html
│   ├── admin.js
│   ├── dentista.html           ← http://localhost:3000/dentista.html
│   ├── dentista.js
│   └── limpieza.html           ← http://localhost:3000/limpieza.html
│
├── node_modules/               ← (se crea automático con npm install)
│
├── server.js                   ← Servidor simple
├── server-multi.js             ← Servidor multi-usuario ⭐
├── setup.js                    
├── setup-multi.js              ← Setup para multi-usuario ⭐
├── package.json
├── .env                        ← TU CONFIGURACIÓN (crear)
├── .env.example
└── README-SISTEMA-MULTI.md     ← LEER ESTE ⭐
```

---

## 🚀 COMANDOS IMPORTANTES

### **Para Sistema Multi-Usuario (Recomendado):**
```bash
# 1. Primera vez - crear usuarios de ejemplo
npm run setup-multi

# 2. Iniciar servidor
npm run start-multi

# 3. Abrir navegador en:
# - Pacientes: http://localhost:3000/index.html
# - Dentista: http://localhost:3000/dentista.html (dr.juanito@clinica.cl / dentista123)
# - Limpieza: http://localhost:3000/limpieza.html (limpieza1@clinica.cl / limpieza123)
```

### **Para Sistema Simple:**
```bash
# 1. Primera vez - crear admin
npm run setup

# 2. Iniciar servidor  
npm start

# 3. Abrir navegador en:
# - Pacientes: http://localhost:3000/index.html
# - Admin: http://localhost:3000/admin.html
```

---

## 📝 RESUMEN RÁPIDO

### **¿Qué archivo es cada cosa?**

| Archivo | ¿Qué hace? | ¿Dónde va? |
|---------|------------|------------|
| `index.html` | Página web para pacientes | `public/` |
| `styles.css` | Diseño de la página | `public/` |
| `script.js` | Funcionalidad página pacientes | `public/` |
| `dentista.html` | Panel para dentistas | `public/` |
| `dentista.js` | Funcionalidad panel dentistas | `public/` |
| `limpieza.html` | Panel para limpieza | `public/` |
| `admin.html` | Panel admin simple | `public/` |
| `server-multi.js` | ⭐ Servidor multi-usuario | raíz |
| `setup-multi.js` | ⭐ Crear usuarios | raíz |
| `package.json` | Dependencias | raíz |
| `.env` | ⭐ TU CONFIGURACIÓN | raíz (CREAR) |

---

## ✅ CHECKLIST ANTES DE EMPEZAR

- [ ] Node.js instalado (`node --version` funciona)
- [ ] Carpeta `clinica-dental/` creada
- [ ] Carpeta `public/` dentro de `clinica-dental/`
- [ ] Archivos HTML/CSS/JS movidos a `public/`
- [ ] Archivos server.js, package.json, etc. en raíz
- [ ] Archivo `.env` creado con tu configuración
- [ ] MongoDB configurado (Atlas o local)
- [ ] Gmail configurado (contraseña de aplicación)
- [ ] `npm install` ejecutado
- [ ] `npm run setup-multi` ejecutado
- [ ] `npm run start-multi` ejecutado
- [ ] Navegador abierto en http://localhost:3000

---

## 🆘 SI TIENES PROBLEMAS

### Error: "Cannot find module 'express'"
**Solución:** Ejecuta `npm install`

### Error: "Port 3000 already in use"
**Solución:** 
- Cambia `PORT=3001` en `.env`
- O detén el otro proceso que usa el puerto 3000

### No se ve la página
**Solución:**
- Verifica que el servidor esté corriendo (`npm run start-multi`)
- La URL debe ser exacta: `http://localhost:3000/index.html`
- NO olvides el `.html` al final

### No carga estilos/diseño
**Solución:**
- Verifica que `styles.css` esté en `public/`
- Abre la consola del navegador (F12) y busca errores

---

## 🎯 PRÓXIMO PASO

1. Organiza los archivos como indiqué arriba
2. Ejecuta `npm install`
3. Ejecuta `npm run setup-multi`
4. Ejecuta `npm run start-multi`
5. Abre http://localhost:3000/dentista.html
6. Login: dr.juanito@clinica.cl / dentista123

**¡Y listo! Todo funcionará.** 🎉
