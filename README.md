# Right_Doc – Doctor Appointment, Prescription and Health Records System

##  Project Overview
Right_Doc is a web-based healthcare system that helps patients find suitable doctors based on their symptoms, book appointments, and access medical records and prescriptions. Doctors can manage appointments and provide digital prescriptions.

##  Key Features
- Separate doctor and patient registration and login.
- Symptom-based doctor search and recommendation.
- Online appointment booking and management.
- Doctor dashboard to manage appointments.
- Digital prescription creation and management.
- Patient medical history and appointment tracking.

##  Technologies Used
- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Node.js, Express.js
- **Database:** MongoDB, Mongoose

##  Installation and Setup

1. Install backend dependencies:
   ```bash
   cd backend
   npm install
   ```

2. Create a `.env` file inside the backend folder:
   ```env
   PORT=5000
   MONGO_URI=your_mongodb_connection_string
   ```

3. Start the backend:
   ```bash
   npm run dev
   ```

4. Open `frontend/index.html` using the VS Code Live Server extension.

##  Database
MongoDB stores doctor details, patient information, appointments, medical history, and prescriptions.

**Project Type:** Web-Based Healthcare Management System  
**Domain:** Healthcare
