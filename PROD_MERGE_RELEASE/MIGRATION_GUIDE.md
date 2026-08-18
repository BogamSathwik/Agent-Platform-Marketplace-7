# Production Merge & Migration Guide - March 2026

This package contains the updates for the **Project & Document Management System**.

## 📦 Package Contents
- `backend/index.js`: Updated server with document upload endpoints and project tracking logic.
- `backend/package.json`: Updated dependencies (added `multer`).
- `frontend/src/pages/AdminDashboard.jsx`: New "Manage Projects" and "Project Tracking" UI.
- `frontend/src/pages/ExpertDashboard.jsx`: Added project document viewing for experts.

## 🚀 Migration Steps

### 1. Backend Update
1. **Directory Prep**: Ensure the production server has an `uploads/` directory in the backend root. If not, the application will attempt to create it, but ensure write permissions are enabled for the node process.
2. **File Replacement**: Replace the existing `index.js` in your production backend with the one provided.
3. **Dependencies**: 
   - Run `npm install` (or `pnpm install`) in the backend folder to install the new `multer` dependency.
   - Alternatively, manually run: `npm install multer --save`
4. **Environment Variables**: Ensure your `.env` file contains the correct `MONGODB_URI` and `MONGODB_DB_NAME`.
5. **Restart**: Restart the backend service (e.g., `pm2 restart all` or `systemctl restart node-app`).

### 2. Frontend Update
1. **File Replacement**: Replace the `AdminDashboard.jsx` and `ExpertDashboard.jsx` files in `src/pages/`.
2. **Icons**: Ensure `lucide-react` is installed in the frontend (it should be, based on existing imports).
3. **Build**: Run the production build command:
   ```bash
   npm run build
   ```
4. **Deploy**: Move the contents of the `dist/` or `build/` folder to your production web server.

### 3. Database Notes
- **MongoDB**: The system uses the `kf_vendor` collection. Ensure the production database has this collection. Records with `RECORD_TYPE: 'CONTRACT'` now store a `documents` array.
- **MySQL**: No SQL changes were required for this specific update, though the system continues to read from `admins` and `users` for authentication.

## 🔍 Verification Checklist
- [ ] Backend starts without errors (check port 11450).
- [ ] Admin can see "Manage Projects" tab.
- [ ] File uploads to `.doc`, `.pdf`, `.txt` work and save to the `uploads/` folder.
- [ ] Experts can see uploaded artifacts on their dashboard for assigned projects.
