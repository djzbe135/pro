/**
 * HNM Solution - Core Application Logic
 */

// --- DATA INITIALIZATION ---
const initialData = {
    consultants: [
        { id: 1, name: "Jean Dupont", skill: "React / Node.js", experience: "5 ans", status: "Disponible", image: "https://i.pravatar.cc/150?u=1" },
        { id: 2, name: "Marie Curie", skill: "Python / AI", experience: "3 ans", status: "En mission", image: "https://i.pravatar.cc/150?u=2" },
        { id: 3, name: "Lucas Bernard", skill: "DevOps / AWS", experience: "7 ans", status: "Disponible", image: "https://i.pravatar.cc/150?u=3" }
    ],
    missions: [
        { id: 1, title: "Refonte Plateforme E-commerce", client: "Amazon France", consultantId: 2, status: "En cours" },
        { id: 2, title: "Audit Sécurité Cloud", client: "Banque Nationale", consultantId: null, status: "À pourvoir" }
    ],
    clients: [
        { id: 1, name: "Amazon France", contact: "Marc Lefebvre" },
        { id: 2, name: "Banque Nationale", contact: "Sophie Martin" }
    ]
};

// Load from LocalStorage or use initial data
let appData = JSON.parse(localStorage.getItem('hnm_data')) || initialData;

function saveData() {
    localStorage.setItem('hnm_data', JSON.stringify(appData));
}

// --- NAVIGATION & ROUTING ---
const contentArea = document.getElementById('content-area');

function navigate(pageId) {
    contentArea.innerHTML = ''; // Clear current content
    
    switch(pageId) {
        case 'dashboard':
            renderDashboard();
            break;
        case 'consultants':
            renderConsultants();
            break;
        case 'missions':
            renderMissions();
            break;
        default:
            contentArea.innerHTML = `<h2>Page ${pageId} en construction...</h2>`;
    }
    
    // Update active class in sidebar
    document.querySelectorAll('.nav-links li').forEach(li => {
        li.classList.remove('active');
        if(li.dataset.page === pageId) li.classList.add('active');
    });
}

// --- RENDERING FUNCTIONS ---

function renderDashboard() {
    const available = appData.consultants.filter(c => c.status === "Disponible").length;
    const activeMissions = appData.missions.filter(m => m.status === "En cours").length;

    contentArea.innerHTML = `
        <div class="dashboard-grid">
            <div class="stat-card">
                <h3>Consultants Disponibles</h3>
                <div class="value">${available}</div>
                <p>Prêts pour de nouvelles missions</p>
            </div>
            <div class="stat-card" style="border-left-color: #f59e0b;">
                <h3>Missions en cours</h3>
                <div class="value">${activeMissions}</div>
                <p>Projets actifs actuellement</p>
            </div>
            <div class="stat-card" style="border-left-color: #22c55e;">
                <h3>Clients Actifs</h3>
                <div class="value">${appData.clients.length}</div>
                <p>Partenaires stratégiques</p>
            </div>
        </div>
        <div class="table-container">
            <h2>Missions Récentes</h2>
            <table>
                <thead>
                    <tr>
                        <th>Mission</th>
                        <th>Client</th>
                        <th>Statut</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    ${appData.missions.map(m => `
                        <tr>
                            <td>${m.title}</td>
                            <td>${m.client}</td>
                            <td><span class="badge">${m.status}</span></td>
                            <td><button onclick="showMissionDetails(${m.id})" class="btn-primary" style="padding:5px 10px; font-size:0.8rem">Détails</button></td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function renderConsultants() {
    contentArea.innerHTML = `
        <div class="table-container">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
                <h2>Gestion des Consultants</h2>
                <button class="btn-primary" onclick="openConsultantModal()">+ Ajouter un consultant</button>
            </div>
            <input type="text" id="consultantSearch" placeholder="Filtrer par nom ou compétence..." style="max-width: 400px; margin-bottom:20px;">
            <table>
                <thead>
                    <tr>
                        <th>Photo</th>
                        <th>Nom</th>
                        <th>Compétences</th>
                        <th>Expérience</th>
                        <th>Statut</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody id="consultant-table-body">
                    ${appData.consultants.map(c => `
                        <tr>
                            <td><img src="${c.image}" width="40" style="border-radius:50%"></td>
                            <td>${c.name}</td>
                            <td>${c.skill}</td>
                            <td>${c.experience}</td>
                            <td><span class="badge">${c.status}</span></td>
                            <td>
                                <button onclick="deleteConsultant(${c.id})" style="color:red; border:none; background:none; cursor:pointer;"><i class="fas fa-trash"></i></button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;

    // Dynamic Search Logic
    document.getElementById('consultantSearch').addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        const rows = document.querySelectorAll('#consultant-table-body tr');
        rows.forEach(row => {
            const text = row.innerText.toLowerCase();
            row.style.display = text.includes(term) ? '' : 'none';
        });
    });
}

function renderMissions() {
    contentArea.innerHTML = `
        <div class="table-container">
            <h2>Gestion des Missions</h2>
            <button class="btn-primary" style="margin-bottom:20px;">+ Créer une mission</button>
            <table>
                <thead>
                    <tr>
                        <th>Mission</th>
                        <th>Client</th>
                        <th>Consultant Affecté</th>
                        <th>Statut</th>
                    </tr>
                </thead>
                <tbody>
                    ${appData.missions.map(m => `
                        <tr>
                            <td>${m.title}</td>
                            <td>${m.client}</td>
                            <td>${m.consultantId ? appData.consultants.find(c => c.id === m.consultantId).name : 'Non affecté'}</td>
                            <td><span class="badge">${m.status}</span></td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

// --- ACTIONS & MODALS ---

function openConsultantModal() {
    const modal = document.getElementById('modal-overlay');
    const body = document.getElementById('modal-body');
    document.getElementById('modal-title').innerText = "Ajouter un Consultant";
    
    body.innerHTML = `
        <form id="add-consultant-form" style="display:flex; flex-direction:column; gap:10px;">
            <input type="text" id="new-name" placeholder="Nom complet" required>
            <input type="text" id="new-skill" placeholder="Compétences (ex: React, Python)" required>
            <input type="number" id="new-exp" placeholder="Années d'expérience" required>
            <select id="new-status" style="padding:10px; border-radius:6px; border:1px solid #ccc;">
                <option value="Disponible">Disponible</option>
                <option value="En mission">En mission</option>
            </select>
        </form>
    `;
    modal.classList.remove('hidden');

    document.getElementById('modal-confirm').onclick = () => {
        const newC = {
            id: Date.now(),
            name: document.getElementById('new-name').value,
            skill: document.getElementById('new-skill').value,
            experience: document.getElementById('new-exp').value + " ans",
            status: document.getElementById('new-status').value,
            image: `https://i.pravatar.cc/150?u=${Date.now()}`
        };
        appData.consultants.push(newC);
        saveData();
        renderConsultants();
        modal.classList.add('hidden');
    };

    document.getElementById('modal-cancel').onclick = () => modal.classList.add('hidden');
}

function deleteConsultant(id) {
    if(confirm("Supprimer ce consultant ?")) {
        appData.consultants = appData.consultants.filter(c => c.id !== id);
        saveData();
        renderConsultants();
    }
}

// --- INITIALIZATION ---

document.getElementById('login-form').onsubmit = (e) => {
    e.preventDefault();
    document.getElementById('login-page').classList.add('hidden');
    document.getElementById('main-app').classList.remove('hidden');
    navigate('dashboard');
};

document.querySelectorAll('.nav-links li').forEach(li => {
    li.onclick = () => navigate(li.dataset.page);
});

document.getElementById('logout-btn').onclick = () => {
    location.reload(); // Simple reload to reset state
};

// Initial call (hidden until login)
