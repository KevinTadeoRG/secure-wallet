# 💳 SecureWallet — Prueba técnica

Aplicación web tipo **wallet** para administrar métodos de pago de forma segura.

---

## Índice

1. [Arquitectura](#arquitectura)
2. [Tecnologías](#tecnologías)
3. [Seguridad](#seguridad)
4. [Levantar el proyecto](#levantar-el-proyecto)
5. [Variables de entorno](#variables-de-entorno)
6. [Migraciones](#migraciones)
7. [API – Endpoints](#api--endpoints)
8. [Tests](#tests)
9. [Estructura de carpetas](#estructura-de-carpetas)

---

## Arquitectura

```
┌─────────────────────────────────────────────────────┐
│                    Browser (React)                   │
│  Register │ Login │ Dashboard │ PaymentMethods │ ...  │
└─────────────────────┬───────────────────────────────┘
                      │  HTTP / JSON  (JWT Bearer)
              ┌───────▼────────┐
              │  FastAPI API   │  /api/v1/*
              │  (Python 3.13) │
              └───────┬────────┘
           ┌──────────▼──────────┐
           │  SQLAlchemy ORM     │
           │  + Alembic          │
           └──────────┬──────────┘
                      │
              ┌───────▼────────┐
              │ SQLite / PgSQL │
              └────────────────┘
```

**Capas del backend:**

| Capa | Responsabilidad |
|------|-----------------|
| `api/v1/` | Routers HTTP, validación de entrada, respuesta |
| `services/` | Lógica de negocio, reglas de duplicados, auditoría |
| `models/` | Entidades SQLAlchemy (ORM) |
| `schemas/` | Contratos Pydantic (request / response) |
| `core/` | Configuración, DB engine, seguridad (JWT + Fernet) |

---

## Tecnologías

| Capa | Stack |
|------|-------|
| Backend | **Python 3.10+**, FastAPI, SQLAlchemy 2, Alembic |
| Autenticación | JWT (`python-jose`), bcrypt (`passlib`) |
| Encriptación de datos | `cryptography` – Fernet (AES-128-CBC) |
| Base de datos | **SQLite** (dev) — intercambiable con **PostgreSQL** |
| Frontend | **React 18** + Vite, React Router v6, Axios |

---

## Seguridad

| Mecanismo | Detalle |
|-----------|---------|
| **Contraseñas** | Hasheadas con bcrypt (costo 12) — nunca almacenadas en texto plano |
| **Identificadores sensibles** | Cifrados en BD con Fernet (clave simétrica en `.env`) |
| **Visualización** | Solo se muestran los últimos 4 dígitos en listados |
| **Reveal controlado** | El detalle completo solo lo ve el dueño autenticado y debe presionar "Ver" |
| **Autenticación** | JWT (`Bearer`) con expiración configurable |
| **CORS** | Solo orígenes en `ALLOWED_ORIGINS` |
| **FK enforcement** | `PRAGMA foreign_keys=ON` en SQLite |
| **Soft delete** | Los métodos eliminados se marcan `is_deleted=True`; nunca se borran físicamente |
| **Auditoría** | Tabla `audit_logs` registra: registro, login, logout, creación/cambio/eliminación de métodos |
| **Duplicados** | Restricción a nivel DB + validación en servicio (mismo usuario + tipo + last4 + institución) |

---

## Levantar el proyecto

### Requisitos previos

- Python 3.10+
- Node.js 18+

### 1 — Backend

```bash
cd backend

# Crear entorno virtual
python -m venv .venv

# Activar  (Windows)
.venv\Scripts\activate
# Activar  (Linux/Mac)
source .venv/bin/activate

# Instalar dependencias
pip install -r requirements.txt

# Copiar y configurar variables de entorno
cp .env.example .env
# Editar .env: generar SECRET_KEY y ENCRYPTION_KEY (ver instrucciones abajo)

# Opción A – Alembic (recomendado en producción)
alembic upgrade head

# Opción B – Creación automática de tablas al iniciar (modo dev)
# Las tablas se crean solas al arrancar el servidor

# Iniciar servidor
uvicorn app.main:app --reload --port 8000
```

Swagger UI disponible en → **http://localhost:8000/docs**

### 2 — Frontend

```bash
cd frontend
npm install
npm run dev        # → http://localhost:5173
```

El servidor de desarrollo ya tiene configurado un proxy hacia `http://localhost:8000` para las rutas `/api`.

---

## Variables de entorno

Copiar `backend/.env.example` a `backend/.env` y completar:

```env
SECRET_KEY=<resultado de: openssl rand -hex 32>
ENCRYPTION_KEY=<resultado de: python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())">
```

Para **PostgreSQL** en lugar de SQLite:

```env
DATABASE_URL=postgresql+psycopg2://user:password@localhost:5432/wallet_db
```

---

## Migraciones

```bash
# Aplicar todas las migraciones
alembic upgrade head

# Ver estado actual
alembic current

# Crear nueva migración (tras cambiar modelos)
alembic revision --autogenerate -m "descripción"

# Revertir última migración
alembic downgrade -1
```

El script SQL equivalente está en `alembic/versions/0001_initial_schema.py`.

---

## API – Endpoints

### Auth

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/v1/auth/register` | Registro de usuario |
| POST | `/api/v1/auth/login` | Inicio de sesión → JWT |
| POST | `/api/v1/auth/logout` | Cierre de sesión (audit log) |

### Usuario

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/v1/users/me` | Perfil del usuario autenticado |

### Métodos de pago

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/v1/payment-methods/` | Registrar método |
| GET | `/api/v1/payment-methods/` | Listar (paginado, filtros: `status`, `method_type`) |
| GET | `/api/v1/payment-methods/{id}` | Detalle con identificador descifrado |
| PATCH | `/api/v1/payment-methods/{id}/status` | Activar / desactivar |
| DELETE | `/api/v1/payment-methods/{id}` | Soft delete |

Documentación interactiva completa: **http://localhost:8000/docs**

---

## Tests

```bash
cd backend
pytest tests/ -v
```

**35 tests** organizados en 3 módulos:

| Módulo | Cobertura |
|--------|-----------|
| `test_auth.py` | Registro, login, logout, perfil |
| `test_payment_methods.py` | CRUD completo, duplicados, paginación, aislamiento entre usuarios |
| `test_security.py` | Hashing, JWT, Fernet, enmascaramiento |

---

## Estructura de carpetas

```
PRUEBA_ENTREVISTA/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── deps.py              # Dependencias compartidas (auth, meta)
│   │   │   └── v1/
│   │   │       ├── auth.py          # /register /login /logout
│   │   │       ├── users.py         # /users/me
│   │   │       └── payment_methods.py
│   │   ├── core/
│   │   │   ├── config.py            # Settings (pydantic-settings + .env)
│   │   │   ├── database.py          # Engine, SessionLocal, Base
│   │   │   └── security.py          # bcrypt, JWT, Fernet, masking
│   │   ├── models/
│   │   │   ├── user.py
│   │   │   ├── payment_method.py    # Datos sensibles cifrados
│   │   │   └── audit_log.py
│   │   ├── schemas/
│   │   │   ├── auth.py
│   │   │   ├── user.py
│   │   │   └── payment_method.py   # masked vs. detail response
│   │   ├── services/
│   │   │   ├── audit_service.py
│   │   │   ├── user_service.py
│   │   │   └── payment_service.py
│   │   └── main.py
│   ├── alembic/
│   │   └── versions/0001_initial_schema.py
│   ├── tests/
│   │   ├── conftest.py
│   │   ├── test_auth.py
│   │   ├── test_payment_methods.py
│   │   └── test_security.py
│   ├── .env.example
│   ├── alembic.ini
│   └── requirements.txt
│
└── frontend/
    ├── src/
    │   ├── context/AuthContext.jsx   # Estado global de autenticación
    │   ├── services/api.js           # Axios + interceptores JWT
    │   ├── components/
    │   │   ├── Navbar.jsx
    │   │   ├── ProtectedRoute.jsx
    │   │   └── ConfirmModal.jsx
    │   ├── pages/
    │   │   ├── LoginPage.jsx
    │   │   ├── RegisterPage.jsx
    │   │   ├── DashboardPage.jsx
    │   │   ├── ProfilePage.jsx
    │   │   ├── PaymentMethodsPage.jsx     # Lista + filtros + paginación
    │   │   ├── NewPaymentMethodPage.jsx   # Alta de método
    │   │   └── PaymentMethodDetailPage.jsx # Detalle + revelar/ocultar
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── index.html
    ├── package.json
    └── vite.config.js
```
