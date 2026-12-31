# Employee Management System (RBAC) — React + Django + MySQL

A full-stack Employee Management System with **Role-Based Access Control (RBAC)** supporting three roles:
- **ADMIN**: Full CRUD over employees, roles, and departments.
- **MANAGER**: View employees and update non-admin employee details.
- **EMPLOYEE**: View own profile and update personal contact info.

## Project Structure
- `backend/` — Django REST Framework API + JWT Authentication + MySQL support (deploy to Railway/Render)
- `frontend/` — React + Vite SPA with role-protected routes (deploy to Vercel/Netlify)

---

## 1. Local Development Setup

### Backend (Django + MySQL)
```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate
# macOS/Linux: source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Edit .env with your local MySQL credentials (or leave DATABASE_URL blank to test with SQLite)

python manage.py makemigrations employees
python manage.py migrate
python manage.py seed_admin
python manage.py runserver
```

### Frontend (React + Vite)
```bash
cd frontend
npm install
cp .env.example .env
# Ensure VITE_API_URL=http://127.0.0.1:8000 in .env

npm run dev
```

Default seeded Admin credentials (override via `.env`):
- **Username:** `admin`
- **Password:** `Admin@123`

---

## 2. Production Deployment

### Step 1: Database & Backend on Railway
1. Create a Railway project and add a **MySQL** service.
2. Add your GitHub repo as a service and set **Root Directory** to `/backend`.
3. Add the following **Environment Variables** in Railway:
   - `SECRET_KEY` = `<strong-random-string>`
   - `DEBUG` = `False`
   - `DATABASE_URL` = `${{MySQL.MYSQL_URL}}`
   - `ALLOWED_HOSTS` = `<your-backend-domain>.up.railway.app`
   - `CORS_ALLOWED_ORIGINS` = `https://<your-frontend>.vercel.app`
   - `ADMIN_USERNAME` = `admin`
   - `ADMIN_EMAIL` = `admin@company.com`
   - `ADMIN_PASSWORD` = `<strong-admin-password>`
4. Run migrations and seed the admin account (as a pre-deploy command or via Railway shell):
   ```bash
   python manage.py migrate && python manage.py collectstatic --noinput && python manage.py seed_admin
   ```

### Step 2: Frontend on Vercel
1. Import the same GitHub repo in **Vercel** and set **Root Directory** to `frontend`.
2. Add the Environment Variable:
   - `VITE_API_URL` = `https://<your-backend-domain>.up.railway.app`
3. Deploy. The included `vercel.json` ensures refreshing protected routes (like `/admin`) will not return 404.
