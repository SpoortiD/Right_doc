/* =========================================================
   RIGHT DOC - COMPLETE CLIENT APPLICATION
   (CONNECTED TO MONGODB BACKEND - PATIENT & DOCTOR SYSTEMS)
   ========================================================= */

// Support running on port 5000, Live Server (port 5500), or file protocol
const API_BASE = (window.location.protocol === "file:" || window.location.port !== "5000")
    ? "http://localhost:5000"
    : "";

/* ================= DOCTOR DATA (FALLBACK / LIVE CACHE) ================= */

let doctors = [];
let selectedSpecialist = "";
let selectedDoctor = null;

// Currently consulting appointment in Doctor Portal
let currentConsultAppointmentId = null;
let cachedDoctorAppointments = [];
let cachedDoctorPatientHistory = [];

/* ================= FETCH DOCTORS FROM MONGODB ================= */

async function loadDoctorsFromBackend() {
    try {
        const response = await fetch(`${API_BASE}/api/doctors`);
        if (response.ok) {
            const data = await response.json();
            if (Array.isArray(data) && data.length > 0) {
                doctors = data;
            }
        }
    } catch (err) {
        console.warn("Could not fetch doctors from backend, using cache if available:", err);
    }
}

/* ================= PAGE NAVIGATION ================= */

function showPage(pageName) {
    const pages = document.querySelectorAll(".page");

    pages.forEach(function(page) {
        page.classList.remove("active");
    });

    const selectedPage = document.getElementById(pageName);
    if (selectedPage) {
        selectedPage.classList.add("active");
    }

    const navbar = document.getElementById("mainNavbar");
    const currentPatient = getCurrentPatient();

    // Hide patient navbar on auth pages and doctor dashboard
    if (pageName === "login" || pageName === "register" || pageName === "doctor-login" || pageName === "doctor-register" || pageName === "doctor-dashboard") {
        if (navbar) navbar.style.display = "none";
    } else if (currentPatient) {
        if (navbar) navbar.style.display = "flex";
    }

    window.scrollTo(0, 0);

    if (pageName === "appointments") {
        displayAppointments();
    }

    if (pageName === "history") {
        displayHistory();
    }

    if (pageName === "dashboard") {
        displayPatientInfo();
    }

    if (pageName === "doctor-dashboard") {
        loadDoctorDashboard();
    }
}

/* =========================================================
   PATIENT REGISTRATION (SAVED TO MONGODB)
   ========================================================= */

async function registerPatient() {
    const nameInput = document.getElementById("registerName");
    const emailInput = document.getElementById("registerEmail");
    const phoneInput = document.getElementById("registerPhone");
    const passwordInput = document.getElementById("registerPassword");
    const confirmPasswordInput = document.getElementById("registerConfirmPassword");
    const error = document.getElementById("registerError");

    const name = nameInput.value.trim();
    const email = emailInput.value.trim().toLowerCase();
    const phone = phoneInput.value.trim();
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    if (
        name === "" ||
        email === "" ||
        phone === "" ||
        password === "" ||
        confirmPassword === ""
    ) {
        error.textContent = "Please fill all the fields.";
        return;
    }

    if (password !== confirmPassword) {
        error.textContent = "Passwords do not match.";
        return;
    }

    error.textContent = "";

    try {
        const response = await fetch(`${API_BASE}/api/patients/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: name,
                email: email,
                phone: phone,
                password: password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            error.textContent = data.message || "Failed to create account.";
            return;
        }

        alert("Patient account created successfully in MongoDB! Please login.");

        nameInput.value = "";
        emailInput.value = "";
        phoneInput.value = "";
        passwordInput.value = "";
        confirmPasswordInput.value = "";
        error.textContent = "";

        const loginEmailInput = document.getElementById("loginEmail");
        if (loginEmailInput) {
            loginEmailInput.value = email;
        }

        showPage("login");
    } catch (err) {
        console.error("Register error:", err);
        error.textContent = "Could not connect to server. Please ensure backend is running.";
    }
}

/* =========================================================
   PATIENT LOGIN (AUTHENTICATED FROM MONGODB)
   ========================================================= */

async function loginPatient() {
    const emailInput = document.getElementById("loginEmail");
    const passwordInput = document.getElementById("loginPassword");
    const error = document.getElementById("loginError");

    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;

    if (email === "" || password === "") {
        error.textContent = "Please enter email and password.";
        return;
    }

    error.textContent = "";

    try {
        let response = await fetch(`${API_BASE}/api/patients/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        let data = await response.json();

        if (!response.ok) {
            error.textContent = data.message || "Invalid email or password.";
            return;
        }

        const patientData = data.patient || {
            name: email.split("@")[0],
            email: email,
            phone: ""
        };

        localStorage.setItem("currentPatient", JSON.stringify(patientData));
        localStorage.setItem("currentPatientId", patientData.id || patientData._id || "");

        emailInput.value = "";
        passwordInput.value = "";
        error.textContent = "";

        const navbar = document.getElementById("mainNavbar");
        if (navbar) {
            navbar.style.display = "flex";
        }

        displayPatientInfo();
        showPage("dashboard");
    } catch (err) {
        console.error("Login error:", err);
        error.textContent = "Could not connect to server. Please ensure backend is running.";
    }
}

function getCurrentPatient() {
    try {
        const stored = localStorage.getItem("currentPatient");
        if (stored) {
            return JSON.parse(stored);
        }
    } catch (e) {
        console.error("Error reading current patient from storage:", e);
    }
    return null;
}

function displayPatientInfo() {
    const patient = getCurrentPatient();
    if (!patient) return;

    const patientNameEl = document.getElementById("patientName");
    const dashNameEl = document.getElementById("dashboardName");
    const dashEmailEl = document.getElementById("dashboardEmail");
    const dashPhoneEl = document.getElementById("dashboardPhone");

    if (patientNameEl) patientNameEl.textContent = patient.name;
    if (dashNameEl) dashNameEl.textContent = patient.name;
    if (dashEmailEl) dashEmailEl.textContent = patient.email;
    if (dashPhoneEl) dashPhoneEl.textContent = patient.phone || "Not provided";
}

function logoutPatient() {
    localStorage.removeItem("currentPatient");
    localStorage.removeItem("currentPatientId");

    selectedDoctor = null;
    selectedSpecialist = "";

    const navbar = document.getElementById("mainNavbar");
    if (navbar) {
        navbar.style.display = "none";
    }

    alert("You have been logged out.");
    showPage("login");
}

/* =========================================================
   DOCTOR AUTHENTICATION & PORTAL MANAGEMENT
   ========================================================= */

function getCurrentDoctor() {
    try {
        const stored = localStorage.getItem("currentDoctor");
        if (stored) {
            return JSON.parse(stored);
        }
    } catch (e) {
        console.error("Error reading current doctor from storage:", e);
    }
    return null;
}

function getDoctorToken() {
    return localStorage.getItem("doctorToken") || "";
}

function openDoctorPortal() {
    const doc = getCurrentDoctor();
    if (doc) {
        showPage("doctor-dashboard");
    } else {
        showPage("doctor-login");
    }
}

async function registerDoctor() {
    const name = document.getElementById("docRegName").value.trim();
    const email = document.getElementById("docRegEmail").value.trim().toLowerCase();
    const phone = document.getElementById("docRegPhone").value.trim();
    const degree = document.getElementById("docRegDegree").value.trim();
    const specialization = document.getElementById("docRegSpecialization").value.trim();
    const experience = document.getElementById("docRegExperience").value.trim();
    const hospitalName = document.getElementById("docRegHospitalName").value.trim();
    const hospitalLocation = document.getElementById("docRegHospitalLocation").value.trim();
    const hospitalPhone = document.getElementById("docRegHospitalPhone").value.trim();
    const password = document.getElementById("docRegPassword").value;
    const confirmPassword = document.getElementById("docRegConfirmPassword").value;
    const error = document.getElementById("docRegError");

    if (!name || !email || !phone || !degree || !specialization || !experience || !hospitalName || !hospitalLocation || !password) {
        error.textContent = "Please fill all required fields marked with *.";
        return;
    }

    if (password !== confirmPassword) {
        error.textContent = "Passwords do not match.";
        return;
    }

    error.textContent = "";

    try {
        const response = await fetch(`${API_BASE}/api/doctors/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name,
                email,
                phone,
                degree,
                specialization,
                experience,
                hospitalName,
                hospitalLocation,
                hospitalPhone,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            error.textContent = data.message || "Failed to register doctor.";
            return;
        }

        alert("Doctor registered successfully in MongoDB! Please log in.");

        // Reload live doctors list so new doctor appears immediately on patient side
        await loadDoctorsFromBackend();

        // Pre-fill login
        const loginEmailInput = document.getElementById("doctorLoginEmail");
        if (loginEmailInput) loginEmailInput.value = email;

        showPage("doctor-login");
    } catch (err) {
        console.error("Doctor register error:", err);
        error.textContent = "Could not connect to server. Please try again.";
    }
}

async function loginDoctor() {
    const email = document.getElementById("doctorLoginEmail").value.trim().toLowerCase();
    const password = document.getElementById("doctorLoginPassword").value;
    const error = document.getElementById("doctorLoginError");

    if (!email || !password) {
        error.textContent = "Please enter both email and password.";
        return;
    }

    error.textContent = "";

    try {
        const response = await fetch(`${API_BASE}/api/doctors/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            error.textContent = data.message || "Invalid doctor email or password.";
            return;
        }

        // Save doctor session
        localStorage.setItem("currentDoctor", JSON.stringify(data.doctor));
        localStorage.setItem("doctorToken", data.token || data.doctor._id || data.doctor.id);

        document.getElementById("doctorLoginEmail").value = "";
        document.getElementById("doctorLoginPassword").value = "";

        showPage("doctor-dashboard");
    } catch (err) {
        console.error("Doctor login error:", err);
        error.textContent = "Could not connect to server. Please try again.";
    }
}

function logoutDoctor() {
    localStorage.removeItem("currentDoctor");
    localStorage.removeItem("doctorToken");

    alert("Doctor has been logged out.");
    showPage("doctor-login");
}

function toggleDoctorSidebar() {
    const sidebar = document.getElementById("doctorSidebar");
    if (sidebar) sidebar.classList.toggle("open");
}

/* =========================================================
   DOCTOR DASHBOARD MANAGEMENT
   ========================================================= */

function switchDoctorTab(tabName) {
    const navLinks = document.querySelectorAll(".doc-nav-link");
    navLinks.forEach(link => {
        if (link.getAttribute("data-tab") === tabName) {
            link.classList.add("active");
        } else {
            link.classList.remove("active");
        }
    });

    const tabViews = document.querySelectorAll(".doc-tab-view");
    tabViews.forEach(view => view.classList.remove("active"));

    const activeView = document.getElementById(`docTab-${tabName}`);
    if (activeView) activeView.classList.add("active");

    const sidebar = document.getElementById("doctorSidebar");
    if (sidebar) sidebar.classList.remove("open");

    // Load data for specific tab
    if (tabName === "overview") {
        loadDoctorOverview();
    } else if (tabName === "appointments") {
        loadDoctorAppointments();
    } else if (tabName === "patient-history") {
        loadDoctorPatientHistory();
    } else if (tabName === "profile") {
        loadDoctorProfileForm();
    }
}

async function loadDoctorDashboard() {
    const doctor = getCurrentDoctor();
    if (!doctor) {
        showPage("doctor-login");
        return;
    }

    // Set sidebar doctor badge
    const sideName = document.getElementById("sideDoctorName");
    const sideSpec = document.getElementById("sideDoctorSpec");
    const topName = document.getElementById("docTopBarName");
    const welcomeName = document.getElementById("docWelcomeName");

    if (sideName) sideName.textContent = doctor.name;
    if (sideSpec) sideSpec.textContent = `${doctor.degree || "Doctor"} - ${doctor.specialization}`;
    if (topName) topName.textContent = doctor.name;
    if (welcomeName) welcomeName.textContent = doctor.name;

    // Default to overview tab
    switchDoctorTab("overview");
}

async function loadDoctorOverview() {
    await loadDoctorStats();
    await loadDoctorRecentAppointments();
}

async function loadDoctorStats() {
    const token = getDoctorToken();
    if (!token) return;

    try {
        const response = await fetch(`${API_BASE}/api/doctors/stats`, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (response.ok) {
            const stats = await response.json();
            document.getElementById("statTotalAppointments").textContent = stats.total || 0;
            document.getElementById("statTodayAppointments").textContent = stats.today || 0;
            document.getElementById("statPendingAppointments").textContent = stats.pending || 0;
            document.getElementById("statCompletedAppointments").textContent = stats.completed || 0;
        }
    } catch (err) {
        console.error("Error loading doctor stats:", err);
    }
}

async function loadDoctorRecentAppointments() {
    const token = getDoctorToken();
    const listEl = document.getElementById("docOverviewUpcomingList");
    if (!listEl) return;

    try {
        const response = await fetch(`${API_BASE}/api/doctors/appointments`, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!response.ok) throw new Error("Failed to load appointments");

        const appointments = await response.json();
        cachedDoctorAppointments = appointments;

        if (!appointments || appointments.length === 0) {
            listEl.innerHTML = `
                <div class="no-data">
                    <p>No appointments scheduled yet.</p>
                </div>
            `;
            return;
        }

        // Show top 3 recent / upcoming
        const top3 = appointments.slice(0, 3);
        listEl.innerHTML = "";

        top3.forEach(appt => {
            const item = createDoctorAppointmentCard(appt);
            listEl.appendChild(item);
        });
    } catch (err) {
        console.error("Error loading recent appointments:", err);
        listEl.innerHTML = `<div class="no-data"><p>Failed to load appointments.</p></div>`;
    }
}

/* =========================================================
   DATE-WISE APPOINTMENT MANAGEMENT
   ========================================================= */

function setDocDateFilterToday() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const todayStr = `${yyyy}-${mm}-${dd}`;

    const dateInput = document.getElementById("docDateFilter");
    if (dateInput) {
        dateInput.value = todayStr;
        loadDoctorAppointments();
    }
}

function clearDocDateFilter() {
    const dateInput = document.getElementById("docDateFilter");
    if (dateInput) {
        dateInput.value = "";
        loadDoctorAppointments();
    }
}

async function loadDoctorAppointments() {
    const token = getDoctorToken();
    const listEl = document.getElementById("doctorAppointmentsList");
    if (!listEl) return;

    const dateFilter = document.getElementById("docDateFilter") ? document.getElementById("docDateFilter").value : "";
    const statusFilter = document.getElementById("docStatusFilter") ? document.getElementById("docStatusFilter").value : "";

    listEl.innerHTML = `<div class="no-data"><p>Loading appointments from database...</p></div>`;

    try {
        let url = `${API_BASE}/api/doctors/appointments?`;
        if (dateFilter) url += `date=${encodeURIComponent(dateFilter)}&`;
        if (statusFilter) url += `status=${encodeURIComponent(statusFilter)}&`;

        const response = await fetch(url, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!response.ok) throw new Error("Failed to load appointments");

        const appointments = await response.json();
        cachedDoctorAppointments = appointments;

        if (!appointments || appointments.length === 0) {
            listEl.innerHTML = `
                <div class="no-data">
                    <p>No appointments found ${dateFilter ? `for ${dateFilter}` : ""} ${statusFilter ? `with status "${statusFilter}"` : ""}.</p>
                </div>
            `;
            return;
        }

        listEl.innerHTML = "";
        appointments.forEach(appt => {
            const card = createDoctorAppointmentCard(appt);
            listEl.appendChild(card);
        });
    } catch (err) {
        console.error("Error loading doctor appointments:", err);
        listEl.innerHTML = `<div class="no-data"><p>Could not connect to database.</p></div>`;
    }
}

function createDoctorAppointmentCard(appt) {
    const card = document.createElement("div");
    card.className = "doc-appointment-item";

    const isPending = (appt.status || "Pending") === "Pending";
    const statusBadgeClass = isPending ? "badge-pending" : "badge-completed";
    const statusLabel = isPending ? "Pending Consultation" : "Completed";

    const ageDisplay = appt.patientAge ? `Age: ${appt.patientAge}` : "Age: N/A";
    const reasonText = appt.reason || "General health consultation";

    card.innerHTML = `
        <div class="appt-top-line">
            <div class="patient-main-info">
                <h4>
                    👤 ${appt.patientName}
                    <span class="age-tag">${ageDisplay}</span>
                </h4>
            </div>
            <span class="appt-status-badge ${statusBadgeClass}">
                ${statusLabel}
            </span>
        </div>

        <div class="appt-meta-grid">
            <p><strong>📅 Date:</strong> ${appt.appointmentDate}</p>
            <p><strong>🕐 Time:</strong> ${appt.appointmentTime}</p>
            <p><strong>📞 Phone:</strong> ${appt.phone || "Not provided"}</p>
            <p><strong>✉️ Email:</strong> ${appt.email || "Not provided"}</p>
        </div>

        <div class="appt-statement-box">
            <strong>🩺 Patient's Stated Health Problem / Symptoms:</strong>
            <p>${reasonText}</p>
        </div>

        <div class="appt-actions-row">
            <button class="secondary-btn btn-small" onclick="openPatientDetailsModal('${encodeURIComponent(appt.email)}', '${appt._id}')">
                👁️ View Patient Details
            </button>

            ${isPending ? `
                <button class="consult-btn" onclick="openConsultationModal('${appt._id}')">
                    🩺 Consult & Prescribe
                </button>
            ` : `
                <button class="completed-view-btn" onclick="openConsultationModal('${appt._id}')">
                    📄 View Diagnosis & Rx
                </button>
            `}
        </div>
    `;

    return card;
}

/* =========================================================
   PATIENT DETAILS & MEDICAL HISTORY MODAL
   ========================================================= */

async function openPatientDetailsModal(patientEmailEncoded, appointmentId) {
    const patientEmail = decodeURIComponent(patientEmailEncoded);
    const modal = document.getElementById("patientDetailsModal");
    if (!modal) return;

    modal.classList.add("active");

    // Find current appointment
    const currentAppt = cachedDoctorAppointments.find(a => String(a._id) === String(appointmentId));

    const nameEl = document.getElementById("modalPatientName");
    const metaEl = document.getElementById("modalPatientMeta");
    const reasonEl = document.getElementById("modalCurrentReason");
    const histListEl = document.getElementById("modalMedicalHistoryList");
    const pastConsultListEl = document.getElementById("modalPastConsultationsList");

    if (currentAppt) {
        nameEl.textContent = currentAppt.patientName;
        metaEl.textContent = `Age: ${currentAppt.patientAge || "N/A"} | Email: ${currentAppt.email} | Phone: ${currentAppt.phone || "N/A"}`;
        reasonEl.textContent = currentAppt.reason || "General medical consultation";
    }

    histListEl.innerHTML = `<p class="text-muted">Loading recorded medical history...</p>`;
    pastConsultListEl.innerHTML = `<p class="text-muted">Loading previous consultation records...</p>`;

    const token = getDoctorToken();

    try {
        const response = await fetch(`${API_BASE}/api/doctors/patients/${encodeURIComponent(patientEmail)}/full-history`, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!response.ok) throw new Error("Failed to load details");

        const data = await response.json();

        // 1. Render Medical History from MedicalHistory collection
        if (data.medicalHistory && data.medicalHistory.length > 0) {
            histListEl.innerHTML = "";
            data.medicalHistory.forEach(item => {
                const div = document.createElement("div");
                div.className = "history-item";
                div.innerHTML = `<strong>📋 ${item.condition}</strong> ${item.notes ? ` - ${item.notes}` : ""}`;
                histListEl.appendChild(div);
            });
        } else {
            histListEl.innerHTML = `<p class="text-muted">No previously recorded medical history conditions in profile.</p>`;
        }

        // 2. Render Previous Consultations with this doctor
        if (data.previousConsultations && data.previousConsultations.length > 0) {
            pastConsultListEl.innerHTML = "";
            data.previousConsultations.forEach(c => {
                const box = document.createElement("div");
                box.className = "timeline-entry completed";

                let rxRows = "";
                if (c.prescriptions && c.prescriptions.length > 0) {
                    rxRows = `
                        <table class="prescription-table">
                            <thead>
                                <tr>
                                    <th>Medicine</th>
                                    <th>Dosage</th>
                                    <th>Frequency</th>
                                    <th>Duration</th>
                                    <th>Instructions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${c.prescriptions.map(p => `
                                    <tr>
                                        <td><strong>${p.medicineName}</strong></td>
                                        <td>${p.dosage || "-"}</td>
                                        <td>${p.frequency || "-"}</td>
                                        <td>${p.duration || "-"}</td>
                                        <td>${p.instructions || "-"}</td>
                                    </tr>
                                `).join("")}
                            </tbody>
                        </table>
                    `;
                }

                box.innerHTML = `
                    <div class="timeline-header">
                        <span class="timeline-date">📅 Visit on ${c.date} at ${c.time}</span>
                        <span class="appt-status-badge badge-completed">Completed</span>
                    </div>
                    <p><strong>Patient Stated:</strong> ${c.symptoms || "Consultation"}</p>
                    <p><strong>Doctor Diagnosis:</strong> ${c.diagnosis || "No diagnosis specified"}</p>
                    ${c.notes ? `<p><strong>Clinical Notes:</strong> ${c.notes}</p>` : ""}
                    ${rxRows}
                `;
                pastConsultListEl.appendChild(box);
            });
        } else {
            pastConsultListEl.innerHTML = `<p class="text-muted">No previous completed consultations on record with this doctor.</p>`;
        }
    } catch (err) {
        console.error("Error fetching patient full history:", err);
        histListEl.innerHTML = `<p class="text-muted">Failed to load medical history records.</p>`;
        pastConsultListEl.innerHTML = `<p class="text-muted">Failed to load previous consultation history.</p>`;
    }
}

function closePatientDetailsModal() {
    const modal = document.getElementById("patientDetailsModal");
    if (modal) modal.classList.remove("active");
}

/* =========================================================
   CONSULTATION, DIAGNOSIS & PRESCRIPTION BUILDER
   ========================================================= */

function openConsultationModal(appointmentId) {
    currentConsultAppointmentId = appointmentId;
    const modal = document.getElementById("consultationModal");
    if (!modal) return;

    const appt = cachedDoctorAppointments.find(a => String(a._id) === String(appointmentId));
    if (!appt) return;

    document.getElementById("consultPatientName").textContent = appt.patientName;
    document.getElementById("consultPatientAge").textContent = appt.patientAge ? `Age ${appt.patientAge}` : "Age N/A";
    document.getElementById("consultPatientContact").textContent = `${appt.phone || ""} ${appt.email ? `(${appt.email})` : ""}`;
    document.getElementById("consultApptDate").textContent = appt.appointmentDate;
    document.getElementById("consultApptTime").textContent = appt.appointmentTime;
    document.getElementById("consultPatientReason").textContent = appt.reason || "General Consultation";

    const diagInput = document.getElementById("consultDiagnosis");
    const notesInput = document.getElementById("consultNotes");
    const rxList = document.getElementById("prescriptionItemsList");

    rxList.innerHTML = "";

    // If already has consultation info, pre-fill
    if (appt.consultation) {
        diagInput.value = appt.consultation.diagnosis || "";
        notesInput.value = appt.consultation.notes || "";
        if (Array.isArray(appt.consultation.prescriptions) && appt.consultation.prescriptions.length > 0) {
            appt.consultation.prescriptions.forEach(p => addPrescriptionRow(p));
        } else {
            addPrescriptionRow();
        }
    } else {
        diagInput.value = "";
        notesInput.value = "";
        addPrescriptionRow(); // Default empty row ready for typing
    }

    modal.classList.add("active");
}

function closeConsultationModal() {
    const modal = document.getElementById("consultationModal");
    if (modal) modal.classList.remove("active");
    currentConsultAppointmentId = null;
}

function addPrescriptionRow(data = {}) {
    const container = document.getElementById("prescriptionItemsList");
    if (!container) return;

    const row = document.createElement("div");
    row.className = "rx-row";

    row.innerHTML = `
        <input type="text" class="rx-name" placeholder="e.g. Paracetamol 650mg" value="${data.medicineName || ""}" required>
        <input type="text" class="rx-dosage" placeholder="e.g. 1 Tab / 500mg" value="${data.dosage || ""}">
        <select class="rx-frequency">
            <option value="1-0-1 (Twice daily)" ${data.frequency === "1-0-1 (Twice daily)" ? "selected" : ""}>1-0-1 (Twice daily)</option>
            <option value="1-1-1 (Thrice daily)" ${data.frequency === "1-1-1 (Thrice daily)" ? "selected" : ""}>1-1-1 (Thrice daily)</option>
            <option value="1-0-0 (Morning)" ${data.frequency === "1-0-0 (Morning)" ? "selected" : ""}>1-0-0 (Morning)</option>
            <option value="0-0-1 (Night)" ${data.frequency === "0-0-1 (Night)" ? "selected" : ""}>0-0-1 (Night)</option>
            <option value="Once daily" ${data.frequency === "Once daily" ? "selected" : ""}>Once daily</option>
            <option value="SOS (As needed)" ${data.frequency === "SOS (As needed)" ? "selected" : ""}>SOS (As needed)</option>
        </select>
        <input type="text" class="rx-duration" placeholder="e.g. 5 Days" value="${data.duration || ""}">
        <input type="text" class="rx-instructions" placeholder="e.g. After food / Bedtime" value="${data.instructions || ""}">
        <button type="button" class="rx-del-btn" onclick="this.parentElement.remove()" title="Delete Medicine">✕</button>
    `;

    container.appendChild(row);
}

async function submitCompletedConsultation() {
    if (!currentConsultAppointmentId) return;

    const diagnosis = document.getElementById("consultDiagnosis").value.trim();
    const notes = document.getElementById("consultNotes").value.trim();

    if (!diagnosis) {
        alert("Please enter a clinical diagnosis for this consultation.");
        return;
    }

    // Collect prescriptions
    const rows = document.querySelectorAll(".rx-row");
    const prescriptions = [];

    rows.forEach(row => {
        const name = row.querySelector(".rx-name").value.trim();
        const dosage = row.querySelector(".rx-dosage").value.trim();
        const freq = row.querySelector(".rx-frequency").value;
        const duration = row.querySelector(".rx-duration").value.trim();
        const instructions = row.querySelector(".rx-instructions").value.trim();

        if (name) {
            prescriptions.push({
                medicineName: name,
                dosage: dosage,
                frequency: freq,
                duration: duration,
                instructions: instructions
            });
        }
    });

    const token = getDoctorToken();

    try {
        const response = await fetch(`${API_BASE}/api/doctors/appointments/${currentConsultAppointmentId}/consultation`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                diagnosis,
                notes,
                prescriptions
            })
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Failed to save consultation.");
            return;
        }

        alert("Consultation and prescription saved! Appointment marked as Completed.");

        closeConsultationModal();

        // Refresh stats & appointment lists in real-time
        await loadDoctorStats();
        await loadDoctorAppointments();
    } catch (err) {
        console.error("Consultation submit error:", err);
        alert("Could not connect to server. Please try again.");
    }
}

/* =========================================================
   PATIENT HISTORY SECTION (DOCTOR VIEW)
   ========================================================= */

async function loadDoctorPatientHistory(searchQuery = "") {
    const token = getDoctorToken();
    const listEl = document.getElementById("doctorPatientHistoryList");
    if (!listEl) return;

    listEl.innerHTML = `<div class="no-data"><p>Loading patient history records...</p></div>`;

    try {
        let url = `${API_BASE}/api/doctors/patient-history`;
        if (searchQuery) url += `?search=${encodeURIComponent(searchQuery)}`;

        const response = await fetch(url, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!response.ok) throw new Error("Failed to load patient history");

        const patients = await response.json();
        cachedDoctorPatientHistory = patients;

        if (!patients || patients.length === 0) {
            listEl.innerHTML = `
                <div class="no-data">
                    <p>No patient records found${searchQuery ? ` matching "${searchQuery}"` : ""}.</p>
                </div>
            `;
            return;
        }

        listEl.innerHTML = "";

        patients.forEach(patient => {
            const card = document.createElement("div");
            card.className = "patient-history-card";

            const timelineItems = patient.appointments.map(appt => {
                const isCompleted = appt.status === "Completed";
                const badgeClass = isCompleted ? "badge-completed" : "badge-pending";

                let rxSummary = "";
                if (isCompleted && appt.consultation && Array.isArray(appt.consultation.prescriptions) && appt.consultation.prescriptions.length > 0) {
                    rxSummary = `
                        <table class="prescription-table">
                            <thead>
                                <tr>
                                    <th>Medicine</th>
                                    <th>Dosage</th>
                                    <th>Frequency</th>
                                    <th>Duration</th>
                                    <th>Instructions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${appt.consultation.prescriptions.map(p => `
                                    <tr>
                                        <td><strong>${p.medicineName}</strong></td>
                                        <td>${p.dosage || "-"}</td>
                                        <td>${p.frequency || "-"}</td>
                                        <td>${p.duration || "-"}</td>
                                        <td>${p.instructions || "-"}</td>
                                    </tr>
                                `).join("")}
                            </tbody>
                        </table>
                    `;
                }

                return `
                    <div class="timeline-entry ${isCompleted ? "completed" : ""}">
                        <div class="timeline-header">
                            <span class="timeline-date">📅 ${appt.appointmentDate} at ${appt.appointmentTime}</span>
                            <span class="appt-status-badge ${badgeClass}">${appt.status}</span>
                        </div>
                        <p><strong>Patient Health Statement:</strong> ${appt.reason || "General Consultation"}</p>
                        ${isCompleted && appt.consultation ? `
                            <p><strong>Diagnosis:</strong> ${appt.consultation.diagnosis || "No diagnosis on file"}</p>
                            ${appt.consultation.notes ? `<p><strong>Consultation Notes:</strong> ${appt.consultation.notes}</p>` : ""}
                            ${rxSummary}
                        ` : `<p class="text-muted">⏳ Pending consultation</p>`}
                    </div>
                `;
            }).join("");

            card.innerHTML = `
                <div class="header-row">
                    <div>
                        <h3>👤 ${patient.patientName}</h3>
                        <p class="text-muted">
                            ${patient.patientAge ? `Age: ${patient.patientAge} | ` : ""}
                            Email: ${patient.email || "N/A"} | Phone: ${patient.phone || "N/A"}
                        </p>
                    </div>
                    <div>
                        <span class="appt-status-badge badge-completed">Total Consultations / Visits: ${patient.totalVisits}</span>
                    </div>
                </div>

                <div class="history-timeline">
                    ${timelineItems}
                </div>
            `;

            listEl.appendChild(card);
        });
    } catch (err) {
        console.error("Error loading patient history:", err);
        listEl.innerHTML = `<div class="no-data"><p>Failed to load patient history from database.</p></div>`;
    }
}

let historySearchTimer = null;
function filterPatientHistoryList() {
    clearTimeout(historySearchTimer);
    historySearchTimer = setTimeout(() => {
        const query = document.getElementById("docHistorySearchInput").value.trim();
        loadDoctorPatientHistory(query);
    }, 300);
}

/* =========================================================
   DOCTOR PROFILE VIEW & UPDATE
   ========================================================= */

async function loadDoctorProfileForm() {
    const token = getDoctorToken();
    if (!token) return;

    try {
        const response = await fetch(`${API_BASE}/api/doctors/profile`, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (response.ok) {
            const doc = await response.json();
            document.getElementById("profDocName").value = doc.name || "";
            document.getElementById("profDocEmail").value = doc.email || "";
            document.getElementById("profDocPhone").value = doc.phone || "";
            document.getElementById("profDocDegree").value = doc.degree || "";
            document.getElementById("profDocSpecialization").value = doc.specialization || "General Physician";
            document.getElementById("profDocExperience").value = doc.experience || "";
            document.getElementById("profDocHospitalName").value = doc.hospitalName || "";
            document.getElementById("profDocHospitalLocation").value = doc.hospitalLocation || doc.location || "";
            document.getElementById("profDocHospitalPhone").value = doc.hospitalPhone || "";
            document.getElementById("profDocAbout").value = doc.about || "";
        }
    } catch (err) {
        console.error("Error loading doctor profile:", err);
    }
}

async function updateDoctorProfile(event) {
    event.preventDefault();
    const token = getDoctorToken();
    const msgEl = document.getElementById("profUpdateMsg");

    const name = document.getElementById("profDocName").value.trim();
    const phone = document.getElementById("profDocPhone").value.trim();
    const degree = document.getElementById("profDocDegree").value.trim();
    const specialization = document.getElementById("profDocSpecialization").value.trim();
    const experience = document.getElementById("profDocExperience").value.trim();
    const hospitalName = document.getElementById("profDocHospitalName").value.trim();
    const hospitalLocation = document.getElementById("profDocHospitalLocation").value.trim();
    const hospitalPhone = document.getElementById("profDocHospitalPhone").value.trim();
    const about = document.getElementById("profDocAbout").value.trim();

    try {
        const response = await fetch(`${API_BASE}/api/doctors/profile`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                name,
                phone,
                degree,
                specialization,
                experience,
                hospitalName,
                hospitalLocation,
                hospitalPhone,
                about
            })
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Failed to update profile.");
            return;
        }

        // Update local session
        localStorage.setItem("currentDoctor", JSON.stringify(data.doctor));

        // Refresh sidebar badge
        document.getElementById("sideDoctorName").textContent = data.doctor.name;
        document.getElementById("sideDoctorSpec").textContent = `${data.doctor.degree} - ${data.doctor.specialization}`;
        document.getElementById("docTopBarName").textContent = data.doctor.name;

        msgEl.textContent = "Profile updated successfully in MongoDB!";
        setTimeout(() => { msgEl.textContent = ""; }, 4000);

        // Reload live doctors list so patient recommendations reflect updates immediately
        await loadDoctorsFromBackend();
    } catch (err) {
        console.error("Profile update error:", err);
        alert("Failed to update profile. Please try again.");
    }
}

/* =========================================================
   SPECIALIST MATCHING (PRESERVED MAIN FEATURE)
   ========================================================= */

function findSpecialist() {
    const symptomInput = document.getElementById("symptomInput");
    const error = document.getElementById("symptomError");
    const symptoms = symptomInput.value.toLowerCase().trim();

    if (symptoms === "") {
        error.textContent = "Please enter your symptoms.";
        return;
    }

    error.textContent = "";

    // Cardiologist
    if (
        symptoms.includes("chest pain") ||
        symptoms.includes("chest pressure") ||
        symptoms.includes("heart pain") ||
        symptoms.includes("heart problem") ||
        symptoms.includes("heart disease") ||
        symptoms.includes("heart attack") ||
        symptoms.includes("high blood pressure") ||
        symptoms.includes("hypertension") ||
        symptoms.includes("palpitation") ||
        symptoms.includes("irregular heartbeat") ||
        symptoms.includes("shortness of breath") ||
        symptoms.includes("breathing problem")
    ) {
        selectedSpecialist = "Cardiologist";
    }
    // Dermatologist
    else if (
        symptoms.includes("skin") ||
        symptoms.includes("rash") ||
        symptoms.includes("itching") ||
        symptoms.includes("acne") ||
        symptoms.includes("pimple") ||
        symptoms.includes("eczema") ||
        symptoms.includes("psoriasis") ||
        symptoms.includes("skin allergy") ||
        symptoms.includes("hair loss") ||
        symptoms.includes("dandruff") ||
        symptoms.includes("nail problem")
    ) {
        selectedSpecialist = "Dermatologist";
    }
    // Gynecologist (Women's Health)
    else if (
        symptoms.includes("pregnancy") ||
        symptoms.includes("pregnant") ||
        symptoms.includes("period") ||
        symptoms.includes("menstrual") ||
        symptoms.includes("vaginal") ||
        symptoms.includes("ovary") ||
        symptoms.includes("ovarian") ||
        symptoms.includes("pcod") ||
        symptoms.includes("pcos") ||
        symptoms.includes("uterus") ||
        symptoms.includes("pelvic pain")
    ) {
        selectedSpecialist = "Gynecologist";
    }
    // Psychiatrist (Mental Health)
    else if (
        symptoms.includes("depression") ||
        symptoms.includes("anxiety") ||
        symptoms.includes("panic") ||
        symptoms.includes("mental") ||
        symptoms.includes("insomnia") ||
        symptoms.includes("sleep problem") ||
        symptoms.includes("bipolar") ||
        symptoms.includes("stress") ||
        symptoms.includes("hallucination") ||
        symptoms.includes("mood swings")
    ) {
        selectedSpecialist = "Psychiatrist";
    }
    // Endocrinologist
    else if (
        symptoms.includes("diabetes") ||
        symptoms.includes("blood sugar") ||
        symptoms.includes("high sugar") ||
        symptoms.includes("low sugar") ||
        symptoms.includes("thyroid") ||
        symptoms.includes("hormone") ||
        symptoms.includes("insulin")
    ) {
        selectedSpecialist = "Endocrinologist";
    }
    // Gastroenterologist
    else if (
        symptoms.includes("stomach pain") ||
        symptoms.includes("stomach ache") ||
        symptoms.includes("abdominal pain") ||
        symptoms.includes("acidity") ||
        symptoms.includes("acid reflux") ||
        symptoms.includes("heartburn") ||
        symptoms.includes("ulcer") ||
        symptoms.includes("indigestion") ||
        symptoms.includes("constipation") ||
        symptoms.includes("diarrhea") ||
        symptoms.includes("loose motion") ||
        symptoms.includes("vomiting") ||
        symptoms.includes("digestive problem") ||
        symptoms.includes("gastric")
    ) {
        selectedSpecialist = "Gastroenterologist";
    }
    // Neurologist
    else if (
        symptoms.includes("migraine") ||
        symptoms.includes("severe headache") ||
        symptoms.includes("frequent headache") ||
        symptoms.includes("seizure") ||
        symptoms.includes("epilepsy") ||
        symptoms.includes("stroke") ||
        symptoms.includes("memory loss") ||
        symptoms.includes("numbness") ||
        symptoms.includes("tingling") ||
        symptoms.includes("nerve pain") ||
        symptoms.includes("dizziness")
    ) {
        selectedSpecialist = "Neurologist";
    }
    // Pediatrician
    else if (
        symptoms.includes("child") ||
        symptoms.includes("children") ||
        symptoms.includes("baby") ||
        symptoms.includes("infant") ||
        symptoms.includes("kid fever") ||
        symptoms.includes("child fever") ||
        symptoms.includes("child cough") ||
        symptoms.includes("child cold") ||
        symptoms.includes("pediatric")
    ) {
        selectedSpecialist = "Pediatrician";
    }
    // Dentist
    else if (
        symptoms.includes("tooth pain") ||
        symptoms.includes("toothache") ||
        symptoms.includes("teeth pain") ||
        symptoms.includes("teeth") ||
        symptoms.includes("tooth") ||
        symptoms.includes("gum pain") ||
        symptoms.includes("bleeding gums") ||
        symptoms.includes("cavity") ||
        symptoms.includes("dental") ||
        symptoms.includes("tongue pain") ||
        symptoms.includes("mouth pain") ||
        symptoms.includes("mouth ulcer")
    ) {
        selectedSpecialist = "Dentist";
    }
    // ENT Specialist
    else if (
        symptoms.includes("ear pain") ||
        symptoms.includes("earache") ||
        symptoms.includes("ear infection") ||
        symptoms.includes("hearing problem") ||
        symptoms.includes("hearing loss") ||
        symptoms.includes("tinnitus") ||
        symptoms.includes("ringing in ear") ||
        symptoms.includes("sinus") ||
        symptoms.includes("sinusitis") ||
        symptoms.includes("blocked nose") ||
        symptoms.includes("runny nose") ||
        symptoms.includes("nose problem") ||
        symptoms.includes("sore throat") ||
        symptoms.includes("throat pain") ||
        symptoms.includes("tonsillitis") ||
        symptoms.includes("swallowing problem") ||
        symptoms.includes("hoarseness") ||
        symptoms.includes("voice problem")
    ) {
        selectedSpecialist = "ENT Specialist";
    }
    // Ophthalmologist
    else if (
        symptoms.includes("eye pain") ||
        symptoms.includes("eye infection") ||
        symptoms.includes("red eye") ||
        symptoms.includes("itchy eye") ||
        symptoms.includes("watery eyes") ||
        symptoms.includes("blurred vision") ||
        symptoms.includes("blur vision") ||
        symptoms.includes("vision problem") ||
        symptoms.includes("poor vision") ||
        symptoms.includes("eyesight") ||
        symptoms.includes("cataract") ||
        symptoms.includes("glasses")
    ) {
        selectedSpecialist = "Ophthalmologist";
    }
    // Orthopedic / Orthopedist
    else if (
        symptoms.includes("broken hand") ||
        symptoms.includes("broken arm") ||
        symptoms.includes("broken leg") ||
        symptoms.includes("broken foot") ||
        symptoms.includes("broken bone") ||
        symptoms.includes("fracture") ||
        symptoms.includes("bone fracture") ||
        symptoms.includes("bone pain") ||
        symptoms.includes("bone problem") ||
        symptoms.includes("joint pain") ||
        symptoms.includes("joint problem") ||
        symptoms.includes("knee pain") ||
        symptoms.includes("back pain") ||
        symptoms.includes("neck pain") ||
        symptoms.includes("shoulder pain") ||
        symptoms.includes("elbow pain") ||
        symptoms.includes("wrist pain") ||
        symptoms.includes("ankle pain") ||
        symptoms.includes("hip pain") ||
        symptoms.includes("muscle pain") ||
        symptoms.includes("sprain") ||
        symptoms.includes("sports injury") ||
        symptoms.includes("ligament") ||
        symptoms.includes("tendon") ||
        symptoms.includes("arthritis") ||
        symptoms.includes("osteoporosis") ||
        symptoms.includes("bone") ||
        symptoms.includes("joint") ||
        symptoms.includes("orthopedic")
    ) {
        selectedSpecialist = "Orthopedic";
    } else {
        selectedSpecialist = "General Physician";
    }

    document.getElementById("specialistName").textContent = selectedSpecialist;
    document.getElementById("recommendationText").textContent =
        "Based on the symptoms you entered, we recommend consulting a " +
        selectedSpecialist + ".";

    showPage("recommendation");
}

/* =========================================================
   DISPLAY RECOMMENDED REGISTERED DOCTORS (MONGODB DATA)
   ========================================================= */

function showDoctors() {
    const doctorList = document.getElementById("doctorList");
    const doctorsTitle = document.getElementById("doctorsTitle");

    doctorsTitle.textContent = selectedSpecialist;
    doctorList.innerHTML = "";

    // Match specialization (handle Orthopedic / Orthopedist interchangeably)
    const matchingDoctors = doctors.filter(function(doctor) {
        if (!doctor.specialization) return false;
        const s1 = doctor.specialization.toLowerCase();
        const s2 = selectedSpecialist.toLowerCase();

        if (s1 === s2) return true;
        if (s1.startsWith("orthop") && s2.startsWith("orthop")) return true;
        return false;
    });

    if (matchingDoctors.length === 0) {
        doctorList.innerHTML = `
            <div class="no-data">
                <p>No registered doctors found currently for ${selectedSpecialist}.</p>
                <p class="text-muted" style="margin-top: 10px;">You can also consult a General Physician for initial medical triage.</p>
                <button class="primary-btn" style="margin-top: 15px;" onclick="selectedSpecialist = 'General Physician'; showDoctors();">
                    View General Physicians
                </button>
            </div>
        `;
        showPage("doctors");
        return;
    }

    matchingDoctors.forEach(function(doctor) {
        const doctorCard = document.createElement("div");
        doctorCard.className = "doctor-card";

        const docId = doctor._id || doctor.id;
        const degree = doctor.degree || "MBBS";
        const experienceText =
            typeof doctor.experience === "number"
                ? `${doctor.experience} Years experience`
                : `${doctor.experience}`;

        const hospital = doctor.hospitalName || "Hospital / Medical Center";
        const location = doctor.hospitalLocation || doctor.location || "Belagavi";
        const phone = doctor.phone ? `📞 ${doctor.phone}` : "";
        const hospPhone = doctor.hospitalPhone ? `🏥 ${doctor.hospitalPhone}` : "";

        doctorCard.innerHTML = `
            <div>
                <div class="doctor-avatar">
                    👨‍⚕️
                </div>
                <h2>
                    ${doctor.name}
                </h2>
                <span class="doctor-degree-badge">
                    ${degree}
                </span>
                <p class="doctor-specialization">
                    ${doctor.specialization}
                </p>
                <p>
                    ⭐ ${doctor.rating || "4.8"}
                </p>
                <p>
                    ⏱️ ${experienceText}
                </p>
                <p class="doctor-hospital-info">
                    🏥 <strong>${hospital}</strong>
                </p>
                <p class="doctor-hospital-info">
                    📍 ${location}
                </p>
                ${phone ? `<p class="doctor-contact-info">${phone}</p>` : ""}
                ${hospPhone ? `<p class="doctor-contact-info">${hospPhone}</p>` : ""}
            </div>

            <div style="margin-top: 15px; display: flex; gap: 10px;">
                <button
                    class="secondary-btn btn-small"
                    style="flex: 1;"
                    onclick="viewDoctor('${docId}')"
                >
                    View Profile
                </button>
                <button
                    class="primary-btn btn-small"
                    style="flex: 1;"
                    onclick="startBookingWithDoctor('${docId}')"
                >
                    Book Appt
                </button>
            </div>
        `;

        doctorList.appendChild(doctorCard);
    });

    showPage("doctors");
}

/* =========================================================
   DOCTOR PROFILE (PATIENT VIEW)
   ========================================================= */

function viewDoctor(doctorId) {
    selectedDoctor = doctors.find(function(doctor) {
        return String(doctor._id || doctor.id) === String(doctorId);
    });

    if (!selectedDoctor) {
        return;
    }

    const experienceText =
        typeof selectedDoctor.experience === "number"
            ? `${selectedDoctor.experience} Years`
            : selectedDoctor.experience;

    document.getElementById("profileName").textContent = selectedDoctor.name;
    document.getElementById("profileDegree").textContent = selectedDoctor.degree || "MBBS";
    document.getElementById("profileSpecialization").textContent = selectedDoctor.specialization;
    document.getElementById("profileRating").textContent = "⭐ " + (selectedDoctor.rating || "4.8");
    document.getElementById("profileExperience").textContent = experienceText;
    document.getElementById("profileHospital").textContent = selectedDoctor.hospitalName || "Hospital Care Center";
    document.getElementById("profileLocation").textContent = selectedDoctor.hospitalLocation || selectedDoctor.location || "Belagavi";

    const phoneEl = document.getElementById("profilePhone");
    const hospPhoneEl = document.getElementById("profileHospPhone");

    if (phoneEl) phoneEl.textContent = selectedDoctor.phone || "Available upon appointment booking";
    if (hospPhoneEl) hospPhoneEl.textContent = selectedDoctor.hospitalPhone || "Available during clinic hours";

    document.getElementById("profileAbout").textContent =
        selectedDoctor.about || `Consultant in ${selectedDoctor.specialization} offering patient healthcare, diagnosis, and clinical treatment.`;

    showPage("doctor-profile");
}

function startBookingWithDoctor(doctorId) {
    selectedDoctor = doctors.find(function(doctor) {
        return String(doctor._id || doctor.id) === String(doctorId);
    });

    if (!selectedDoctor) return;
    openBooking();
}

/* =========================================================
   OPEN BOOKING & CONFIRM BOOKING (SAVED TO MONGODB)
   ========================================================= */

function openBooking() {
    if (!selectedDoctor) {
        alert("Please select a doctor first.");
        showPage("doctors");
        return;
    }

    document.getElementById("bookingDoctor").textContent =
        `${selectedDoctor.name} (${selectedDoctor.degree || "Doctor"}) - ${selectedDoctor.specialization} at ${selectedDoctor.hospitalName || "Hospital"}`;

    document.getElementById("appointmentDate").value = "";
    document.getElementById("appointmentTime").value = "";
    document.getElementById("appointmentAge").value = "";
    document.getElementById("appointmentReason").value = "";
    document.getElementById("bookingError").textContent = "";

    showPage("booking");
}

async function confirmBooking() {
    const patient = getCurrentPatient();

    if (!patient) {
        alert("Please login first as a patient to book an appointment.");
        showPage("login");
        return;
    }

    if (!selectedDoctor) {
        alert("Please select a doctor first.");
        showPage("doctors");
        return;
    }

    const date = document.getElementById("appointmentDate").value;
    const time = document.getElementById("appointmentTime").value;
    const age = document.getElementById("appointmentAge").value.trim();
    const reason = document.getElementById("appointmentReason").value.trim();
    const error = document.getElementById("bookingError");

    if (date === "" || time === "") {
        error.textContent = "Please select both date and time.";
        return;
    }

    error.textContent = "";

    try {
        const response = await fetch(`${API_BASE}/api/appointments`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                patientName: patient.name,
                patientAge: age || "Not specified",
                email: patient.email,
                phone: patient.phone,
                doctorId: selectedDoctor._id || selectedDoctor.id,
                appointmentDate: date,
                appointmentTime: time,
                reason: reason || `Consultation for ${selectedDoctor.specialization}`
            })
        });

        const data = await response.json();

        if (!response.ok) {
            error.textContent = data.message || "Failed to book appointment.";
            return;
        }

        document.getElementById("confirmationDoctor").textContent = selectedDoctor.name;
        document.getElementById("confirmationSpecialization").textContent = selectedDoctor.specialization;
        document.getElementById("confirmationDate").textContent = date;
        document.getElementById("confirmationTime").textContent = time;

        showPage("confirmation");
    } catch (err) {
        console.error("Booking error:", err);
        error.textContent = "Could not save appointment to server. Please try again.";
    }
}

/* =========================================================
   PATIENT APPOINTMENTS DISPLAY (LOADED FROM MONGODB)
   ========================================================= */

async function displayAppointments() {
    const appointmentList = document.getElementById("appointmentList");
    const patient = getCurrentPatient();

    if (!patient) {
        appointmentList.innerHTML = `
            <div class="no-data">
                <p>Please login to view your appointments.</p>
            </div>
        `;
        return;
    }

    appointmentList.innerHTML = `
        <div class="no-data">
            <p>Loading appointments from database...</p>
        </div>
    `;

    try {
        const response = await fetch(
            `${API_BASE}/api/appointments?email=` + encodeURIComponent(patient.email)
        );

        if (!response.ok) {
            throw new Error("Failed to load appointments");
        }

        const appointments = await response.json();

        if (!appointments || appointments.length === 0) {
            appointmentList.innerHTML = `
                <div class="no-data">
                    <p>You have no appointments booked yet.</p>
                </div>
            `;
            return;
        }

        appointmentList.innerHTML = "";

        appointments.forEach(function(appointment) {
            const card = document.createElement("div");
            card.className = "appointment-card";

            const docName =
                appointment.doctorName ||
                (appointment.doctorId && appointment.doctorId.name) ||
                "Doctor";

            const docSpecialization =
                appointment.specialization ||
                (appointment.doctorId && appointment.doctorId.specialization) ||
                "Specialist";

            const hospital =
                appointment.hospitalName ||
                (appointment.doctorId && (appointment.doctorId.hospitalName || appointment.doctorId.location)) ||
                "";

            const apptDate = appointment.appointmentDate || appointment.date || "N/A";
            const apptTime = appointment.appointmentTime || appointment.time || "N/A";
            const status = appointment.status || "Pending";

            let consultInfoHtml = "";
            if (status === "Completed" && appointment.consultation) {
                const diag = appointment.consultation.diagnosis || "";
                consultInfoHtml = `
                    <div style="margin-top: 10px; padding: 10px; background: #f0fdf4; border-radius: 8px; font-size: 13px;">
                        <p><strong>🩺 Completed Diagnosis:</strong> ${diag}</p>
                        ${appointment.consultation.prescriptions && appointment.consultation.prescriptions.length > 0 ? `
                            <p><strong>℞ Prescriptions:</strong> ${appointment.consultation.prescriptions.map(p => p.medicineName).join(", ")}</p>
                        ` : ""}
                    </div>
                `;
            }

            card.innerHTML = `
                <div class="doctor-avatar">
                    👨‍⚕️
                </div>
                <div style="flex-grow: 1;">
                    <h2>
                        ${docName}
                    </h2>
                    <p>
                        ${docSpecialization} ${hospital ? `• ${hospital}` : ""}
                    </p>
                    <p>
                        📅 ${apptDate} &nbsp; 🕐 ${apptTime}
                    </p>
                    <p>
                        <strong>Symptoms / Statement:</strong> ${appointment.reason || "General Consultation"}
                    </p>
                    ${consultInfoHtml}
                </div>
                <span class="status ${status === 'Completed' ? 'badge-completed' : 'badge-pending'}">
                    ${status}
                </span>
            `;

            appointmentList.appendChild(card);
        });
    } catch (err) {
        console.error("Error loading appointments:", err);
        appointmentList.innerHTML = `
            <div class="no-data">
                <p>Failed to load appointments from server. Please check your connection.</p>
            </div>
        `;
    }
}

/* =========================================================
   PATIENT MEDICAL HISTORY (LOADED FROM MONGODB)
   ========================================================= */

async function addHistory() {
    const patient = getCurrentPatient();

    if (!patient) {
        alert("Please login first.");
        showPage("login");
        return;
    }

    const input = document.getElementById("historyInput");
    const text = input.value.trim();

    if (text === "") {
        alert("Please enter medical history.");
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/api/history`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                patientName: patient.name,
                email: patient.email,
                condition: text,
                notes: ""
            })
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Failed to add medical history.");
            return;
        }

        input.value = "";
        displayHistory();
    } catch (err) {
        console.error("Error adding history:", err);
        alert("Failed to save medical history to server.");
    }
}

async function displayHistory() {
    const historyList = document.getElementById("historyList");
    const patient = getCurrentPatient();

    if (!patient) {
        historyList.innerHTML = `
            <div class="no-data">
                <p>Please login to view medical history.</p>
            </div>
        `;
        return;
    }

    historyList.innerHTML = `
        <div class="no-data">
            <p>Loading medical history from database...</p>
        </div>
    `;

    try {
        const response = await fetch(
            `${API_BASE}/api/history?email=` + encodeURIComponent(patient.email)
        );

        if (!response.ok) {
            throw new Error("Failed to load medical history");
        }

        const historyItems = await response.json();

        if (!historyItems || historyItems.length === 0) {
            historyList.innerHTML = `
                <div class="no-data">
                    <p>No medical history added yet.</p>
                </div>
            `;
            return;
        }

        historyList.innerHTML = "";

        historyItems.forEach(function(item) {
            const div = document.createElement("div");
            div.className = "history-item";
            const text = item.condition || item.text || "Record";
            div.textContent = "📋 " + text;
            historyList.appendChild(div);
        });
    } catch (err) {
        console.error("Error displaying history:", err);
        historyList.innerHTML = `
            <div class="no-data">
                <p>Failed to load medical history from server.</p>
            </div>
        `;
    }
}

/* =========================================================
   INITIALIZATION
   ========================================================= */

document.addEventListener("DOMContentLoaded", async function() {
    // 1. Fetch live doctors from MongoDB
    await loadDoctorsFromBackend();

    // 2. Check if a doctor is currently logged in
    const currentDoctor = getCurrentDoctor();
    const currentPatient = getCurrentPatient();
    const navbar = document.getElementById("mainNavbar");

    if (currentDoctor && window.location.hash === "#doctor") {
        showPage("doctor-dashboard");
    } else if (currentPatient) {
        if (navbar) navbar.style.display = "flex";
        displayPatientInfo();
        showPage("dashboard");
    } else {
        if (navbar) navbar.style.display = "none";
        showPage("login");
    }
});
