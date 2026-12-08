/**
 * HNM Solution - Core Application Logic
 */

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
        { id: 1, name: "Amazon France", contact: "Marc Lefebvre", sector: "E-commerce", status: "Actif" },
        { id: 2, name: "Banque Nationale", contact: "Sophie Martin", sector: "Finance", status: "Actif" }
    ],
    skills: [
        { id: 1, name: "React", category: "Frontend", level: "Expert", description: "" },
        { id: 2, name: "Node.js", category: "Backend", level: "Avancé", description: "" },
        { id: 3, name: "Python", category: "Backend", level: "Avancé", description: "" },
        { id: 4, name: "AWS", category: "Cloud & DevOps", level: "Intermédiaire", description: "" }
    ],
    assignments: []
};

const storedValue = localStorage.getItem('hnm_data');
const storedData = storedValue ? JSON.parse(storedValue) : null;
if (storedData !== null && (typeof storedData !== 'object' || Array.isArray(storedData))) {
    throw new Error('Les données HNM enregistrées sont dans un format invalide.');
}

const appData = storedData || JSON.parse(JSON.stringify(initialData));

['consultants', 'missions', 'clients'].forEach(key => {
    if (!Array.isArray(appData[key])) appData[key] = [];
});
if (!Array.isArray(appData.skills)) appData.skills = JSON.parse(JSON.stringify(initialData.skills));

function saveData() {
    localStorage.setItem('hnm_data', JSON.stringify(appData));
}

function sameId(left, right) {
    return String(left) === String(right);
}

function createId(collection) {
    let id = Date.now();
    while (collection.some(item => sameId(item.id, id))) id += 1;
    return id;
}

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

function normalizeText(value) {
    return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr');
}

let migratedData = false;
if (!Array.isArray(appData.assignments)) {
    appData.assignments = [];
    migratedData = true;
}
appData.consultants.forEach(consultant => {
    if (!Array.isArray(consultant.skills)) {
        consultant.skills = String(consultant.skill || '').split(/\s*[,/;]\s*/).filter(Boolean);
        migratedData = true;
    }
    if (!Array.isArray(consultant.experiences)) {
        consultant.experiences = consultant.experience ? [String(consultant.experience)] : [];
        migratedData = true;
    }
});
appData.missions.forEach(mission => {
    if (mission.consultantId === null || mission.consultantId === undefined || mission.consultantId === '') return;
    const alreadyAssigned = appData.assignments.some(assignment =>
        sameId(assignment.missionId, mission.id) && sameId(assignment.consultantId, mission.consultantId)
    );
    if (!alreadyAssigned) {
        appData.assignments.push({
            id: createId(appData.assignments),
            missionId: mission.id,
            consultantId: mission.consultantId,
            startDate: mission.startDate || '',
            endDate: mission.endDate || '',
            allocation: 100
        });
        migratedData = true;
    }
});
if (migratedData) saveData();

const contentArea = document.getElementById('content-area');
const modal = document.getElementById('modal-overlay');
const modalBody = document.getElementById('modal-body');
const modalTitle = document.getElementById('modal-title');
const modalConfirm = document.getElementById('modal-confirm');
const modalCancel = document.getElementById('modal-cancel');

function findItem(collection, id) {
    return collection.find(item => sameId(item.id, id));
}

function todayString() {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
}

function formatDate(value) {
    if (!value) return 'Non définie';
    const [year, month, day] = String(value).split('-');
    return year && month && day ? `${day}/${month}/${year}` : escapeHtml(value);
}

function consultantSkills(consultant) {
    return Array.isArray(consultant.skills)
        ? consultant.skills.filter(Boolean)
        : String(consultant.skill || '').split(/\s*[,/;]\s*/).filter(Boolean);
}

function missionSkills(mission) {
    return Array.isArray(mission.requiredSkills)
        ? mission.requiredSkills
        : String(mission.requiredSkills || '').split(',').map(value => value.trim()).filter(Boolean);
}

function consultantAssignments(consultant) {
    return appData.assignments.filter(assignment => sameId(assignment.consultantId, consultant.id));
}

function assignmentPhase(assignment) {
    if (!assignment.startDate || !assignment.endDate) return 'Dates à définir';
    const today = todayString();
    if (assignment.endDate < today) return 'Terminée';
    if (assignment.startDate > today) return 'Planifiée';
    return 'En cours';
}

function consultantStatus(consultant) {
    if (consultant.status === 'Indisponible') return 'Indisponible';
    if (consultantAssignments(consultant).some(assignment => assignmentPhase(assignment) === 'En cours')) return 'En mission';
    const datedAssignments = consultantAssignments(consultant).some(assignment => assignment.startDate && assignment.endDate);
    if (consultant.status === 'En mission' && !datedAssignments) return 'En mission';
    return 'Disponible';
}

function statusClass(status) {
    return ['Terminée', 'Annulée', 'Inactif', 'Indisponible', 'Planifiée', 'Dates à définir', 'Brouillon', 'En pause'].includes(status)
        ? 'muted'
        : '';
}

function navigate(pageId) {
    switch (pageId) {
        case 'dashboard':
            renderDashboard();
            break;
        case 'consultants':
            renderConsultants();
            break;
        case 'skills':
            renderSkills();
            break;
        case 'clients':
            renderClients();
            break;
        case 'missions':
            renderMissions();
            break;
        case 'assignments':
            renderAssignments();
            break;
        default:
            contentArea.innerHTML = `<div class="page-heading"><h1>${escapeHtml(pageId)}</h1><p>Cette page sera disponible prochainement.</p></div>`;
    }

    document.querySelectorAll('.nav-links li').forEach(item => {
        item.classList.toggle('active', item.dataset.page === pageId);
    });
}

function renderDashboard() {
    const available = appData.consultants.filter(consultant => consultantStatus(consultant) === 'Disponible').length;
    const activeMissions = appData.missions.filter(mission => mission.status === 'En cours').length;
    const activeAssignments = appData.assignments.filter(assignment => assignmentPhase(assignment) === 'En cours').length;
    const recentMissions = [...appData.missions].sort((a, b) => String(b.startDate || '').localeCompare(String(a.startDate || ''))).slice(0, 5);

    contentArea.innerHTML = `
        <div class="page-heading">
            <div><p class="eyebrow">VOTRE ACTIVITÉ</p><h1>Tableau de bord</h1><p>Vue d'ensemble de votre activité et de vos équipes.</p></div>
        </div>
        <div class="dashboard-grid">
            <div class="stat-card"><span class="stat-icon blue"><i class="fas fa-user-check"></i></span><h3>Consultants disponibles</h3><div class="value">${available}</div><p>Sur ${appData.consultants.length} consultants enregistrés</p></div>
            <div class="stat-card"><span class="stat-icon amber"><i class="fas fa-briefcase"></i></span><h3>Missions en cours</h3><div class="value">${activeMissions}</div><p>Sur ${appData.missions.length} missions enregistrées</p></div>
            <div class="stat-card"><span class="stat-icon green"><i class="fas fa-building"></i></span><h3>Clients actifs</h3><div class="value">${appData.clients.filter(client => (client.status || 'Actif') === 'Actif').length}</div><p>Sur ${appData.clients.length} clients enregistrés</p></div>
            <div class="stat-card"><span class="stat-icon blue"><i class="fas fa-calendar-check"></i></span><h3>Affectations en cours</h3><div class="value">${activeAssignments}</div><p>${appData.assignments.length} affectation${appData.assignments.length > 1 ? 's' : ''} au total</p></div>
        </div>
        <div class="table-container">
            <div class="section-heading"><div><h2>Missions récentes</h2><p>Suivi des projets et de leurs échéances.</p></div><button class="btn-secondary" data-navigate="missions">Toutes les missions</button></div>
            <div class="table-scroll"><table><thead><tr><th>Mission</th><th>Client</th><th>Période</th><th>Statut</th><th>Action</th></tr></thead>
            <tbody>${recentMissions.length ? recentMissions.map(mission => `
                <tr><td class="primary-cell">${escapeHtml(mission.title)}</td><td>${escapeHtml(mission.client)}</td>
                <td>${formatDate(mission.startDate)} – ${formatDate(mission.endDate)}</td>
                <td><span class="status-badge ${statusClass(mission.status)}">${escapeHtml(mission.status || 'Brouillon')}</span></td>
                <td><button class="btn-secondary" data-action="view-mission" data-id="${escapeHtml(mission.id)}">Détails</button></td></tr>
            `).join('') : '<tr><td colspan="5" class="empty-state">Aucune mission enregistrée pour le moment.</td></tr>'}</tbody></table></div>
        </div>`;
}

function renderConsultants() {
    contentArea.innerHTML = `
        <div class="page-heading"><div><p class="eyebrow">ÉQUIPE</p><h1>Consultants</h1><p>Gérez votre vivier de talents et leurs disponibilités.</p></div>
        <button class="btn-primary" id="add-consultant"><i class="fas fa-plus"></i> Ajouter un consultant</button></div>
        <div class="table-container">
            <div class="toolbar"><label class="search-field"><i class="fas fa-search"></i><input type="search" id="consultantSearch" placeholder="Nom, e-mail ou compétence..."></label>
                <label class="filter-field"><span>Disponibilité</span><select id="consultantStatusFilter"><option value="">Tous les statuts</option><option>Disponible</option><option>En mission</option><option>Indisponible</option></select></label></div>
            <div class="table-scroll"><table><thead><tr><th>Consultant</th><th>Compétences</th><th>Expérience</th><th>Disponibilité</th><th>Actions</th></tr></thead>
            <tbody id="consultant-table-body"></tbody></table></div>
            <p class="table-footnote" id="consultant-result-count"></p>
        </div>`;
    document.getElementById('add-consultant').addEventListener('click', () => openConsultantModal());
    document.getElementById('consultantSearch').addEventListener('input', updateConsultantRows);
    document.getElementById('consultantStatusFilter').addEventListener('change', updateConsultantRows);
    updateConsultantRows();
}

function updateConsultantRows() {
    const term = normalizeText(document.getElementById('consultantSearch').value);
    const status = document.getElementById('consultantStatusFilter').value;
    const consultants = appData.consultants.filter(consultant =>
        normalizeText(`${consultant.name} ${consultant.email || ''} ${consultantSkills(consultant).join(' ')}`).includes(term) &&
        (!status || consultantStatus(consultant) === status)
    );
    document.getElementById('consultant-table-body').innerHTML = consultants.length ? consultants.map(consultant => {
        const skills = consultantSkills(consultant);
        const availability = consultantStatus(consultant);
        const picture = consultant.image
            ? `<img src="${escapeHtml(consultant.image)}" alt="">`
            : `<span class="person-avatar">${escapeHtml((consultant.name || '?').slice(0, 1).toUpperCase())}</span>`;
        return `<tr><td><div class="person-cell">${picture}<span>${escapeHtml(consultant.name)}</span></div></td>
            <td>${escapeHtml(skills.join(', ') || '—')}</td><td>${escapeHtml(consultant.experience || '—')}</td>
            <td><span class="status-badge ${statusClass(availability)}">${escapeHtml(availability)}</span></td>
            <td><div class="row-actions">
                <button class="icon-button" data-action="view-consultant" data-id="${escapeHtml(consultant.id)}" aria-label="Voir ${escapeHtml(consultant.name)}"><i class="fas fa-eye"></i></button>
                <button class="icon-button" data-action="edit-consultant" data-id="${escapeHtml(consultant.id)}" aria-label="Modifier ${escapeHtml(consultant.name)}"><i class="fas fa-pen"></i></button>
                <button class="icon-button danger" data-action="delete-consultant" data-id="${escapeHtml(consultant.id)}" aria-label="Supprimer ${escapeHtml(consultant.name)}"><i class="fas fa-trash"></i></button>
            </div></td></tr>`;
    }).join('') : '<tr><td colspan="5" class="empty-state">Aucun consultant ne correspond à votre recherche.</td></tr>';
    document.getElementById('consultant-result-count').textContent = `${consultants.length} consultant${consultants.length > 1 ? 's' : ''} affiché${consultants.length > 1 ? 's' : ''}`;
}

function renderMissions() {
    contentArea.innerHTML = `
        <div class="page-heading"><div><p class="eyebrow">PROJETS</p><h1>Missions</h1><p>Planifiez vos projets, besoins et échéances.</p></div>
        <button class="btn-primary" id="add-mission"><i class="fas fa-plus"></i> Ajouter une mission</button></div>
        <div class="table-container"><div class="toolbar">
            <label class="search-field"><i class="fas fa-search"></i><input type="search" id="missionSearch" placeholder="Rechercher une mission, un client..."></label>
            <label class="filter-field"><span>Statut</span><select id="missionStatusFilter"><option value="">Tous les statuts</option>${missionStatuses.map(status => `<option>${escapeHtml(status)}</option>`).join('')}</select></label>
        </div><div class="table-scroll"><table><thead><tr><th>Mission</th><th>Client</th><th>Consultants</th><th>Période</th><th>Échéance</th><th>Statut</th><th>Actions</th></tr></thead>
        <tbody id="mission-table-body"></tbody></table></div><p class="table-footnote" id="mission-result-count"></p></div>`;
    document.getElementById('add-mission').addEventListener('click', () => openMissionModal());
    document.getElementById('missionSearch').addEventListener('input', updateMissionRows);
    document.getElementById('missionStatusFilter').addEventListener('change', updateMissionRows);
    updateMissionRows();
}

const missionStatuses = ['Brouillon', 'À pourvoir', 'En cours', 'En pause', 'Terminée', 'Annulée'];

function missionConsultants(mission) {
    return appData.assignments
        .filter(assignment => sameId(assignment.missionId, mission.id))
        .map(assignment => findItem(appData.consultants, assignment.consultantId))
        .filter(Boolean);
}

function updateMissionRows() {
    const term = normalizeText(document.getElementById('missionSearch').value);
    const status = document.getElementById('missionStatusFilter').value;
    const missions = appData.missions.filter(mission =>
        normalizeText(`${mission.title} ${mission.client} ${mission.description || ''} ${missionSkills(mission).join(' ')}`).includes(term) &&
        (!status || mission.status === status)
    );
    document.getElementById('mission-table-body').innerHTML = missions.length ? missions.map(mission => {
        const consultants = missionConsultants(mission);
        return `<tr><td class="primary-cell">${escapeHtml(mission.title)}</td><td>${escapeHtml(mission.client || '—')}</td>
            <td>${escapeHtml(consultants.map(consultant => consultant.name).join(', ') || 'Non affecté')}</td>
            <td>${formatDate(mission.startDate)} – ${formatDate(mission.endDate)}</td><td>${formatDate(mission.deadline)}</td>
            <td><span class="status-badge ${statusClass(mission.status)}">${escapeHtml(mission.status || 'Brouillon')}</span></td>
            <td><div class="row-actions">
                <button class="icon-button" data-action="view-mission" data-id="${escapeHtml(mission.id)}" aria-label="Voir ${escapeHtml(mission.title)}"><i class="fas fa-eye"></i></button>
                <button class="icon-button" data-action="edit-mission" data-id="${escapeHtml(mission.id)}" aria-label="Modifier ${escapeHtml(mission.title)}"><i class="fas fa-pen"></i></button>
                <button class="icon-button danger" data-action="delete-mission" data-id="${escapeHtml(mission.id)}" aria-label="Supprimer ${escapeHtml(mission.title)}"><i class="fas fa-trash"></i></button>
            </div></td></tr>`;
    }).join('') : '<tr><td colspan="7" class="empty-state">Aucune mission ne correspond à votre recherche.</td></tr>';
    document.getElementById('mission-result-count').textContent = `${missions.length} mission${missions.length > 1 ? 's' : ''} affichée${missions.length > 1 ? 's' : ''}`;
}

function renderAssignments() {
    contentArea.innerHTML = `
        <div class="page-heading"><div><p class="eyebrow">PLANIFICATION</p><h1>Affectations</h1><p>Planifiez la disponibilité des consultants et détectez les chevauchements.</p></div>
        <button class="btn-primary" id="add-assignment"><i class="fas fa-plus"></i> Nouvelle affectation</button></div>
        <div class="summary-strip"><div><span class="summary-number">${appData.assignments.length}</span><span>Affectations au total</span></div>
            <div><span class="summary-number">${appData.assignments.filter(item => assignmentPhase(item) === 'En cours').length}</span><span>En cours</span></div>
            <div><span class="summary-number">${appData.assignments.filter(item => assignmentPhase(item) === 'Planifiée').length}</span><span>Planifiées</span></div></div>
        <div class="table-container"><div class="toolbar">
            <label class="search-field"><i class="fas fa-search"></i><input type="search" id="assignmentSearch" placeholder="Consultant, mission ou client..."></label>
            <label class="filter-field"><span>Planning</span><select id="assignmentPhaseFilter"><option value="">Toutes les périodes</option><option>En cours</option><option>Planifiée</option><option>Terminée</option><option>Dates à définir</option></select></label>
        </div><div class="table-scroll"><table><thead><tr><th>Consultant</th><th>Mission</th><th>Client</th><th>Début</th><th>Fin</th><th>Charge</th><th>Disponibilité</th><th>Actions</th></tr></thead>
        <tbody id="assignment-table-body"></tbody></table></div><p class="table-footnote" id="assignment-result-count"></p></div>`;
    document.getElementById('add-assignment').addEventListener('click', () => openAssignmentModal());
    document.getElementById('assignmentSearch').addEventListener('input', updateAssignmentRows);
    document.getElementById('assignmentPhaseFilter').addEventListener('change', updateAssignmentRows);
    updateAssignmentRows();
}

function updateAssignmentRows() {
    const term = normalizeText(document.getElementById('assignmentSearch').value);
    const phase = document.getElementById('assignmentPhaseFilter').value;
    const assignments = appData.assignments.filter(assignment => {
        const consultant = findItem(appData.consultants, assignment.consultantId);
        const mission = findItem(appData.missions, assignment.missionId);
        return normalizeText(`${consultant?.name || ''} ${mission?.title || ''} ${mission?.client || ''}`).includes(term) &&
            (!phase || assignmentPhase(assignment) === phase);
    });
    document.getElementById('assignment-table-body').innerHTML = assignments.length ? assignments.map(assignment => {
        const consultant = findItem(appData.consultants, assignment.consultantId);
        const mission = findItem(appData.missions, assignment.missionId);
        const currentPhase = assignmentPhase(assignment);
        return `<tr><td class="primary-cell">${escapeHtml(consultant?.name || 'Consultant supprimé')}</td>
            <td>${escapeHtml(mission?.title || 'Mission supprimée')}</td><td>${escapeHtml(mission?.client || '—')}</td>
            <td>${formatDate(assignment.startDate)}</td><td>${formatDate(assignment.endDate)}</td><td>${escapeHtml(assignment.allocation ?? 100)} %</td>
            <td><span class="status-badge ${statusClass(currentPhase)}">${escapeHtml(currentPhase)}</span></td>
            <td><div class="row-actions">
                <button class="icon-button" data-action="edit-assignment" data-id="${escapeHtml(assignment.id)}" aria-label="Modifier l'affectation"><i class="fas fa-pen"></i></button>
                <button class="icon-button danger" data-action="delete-assignment" data-id="${escapeHtml(assignment.id)}" aria-label="Supprimer l'affectation"><i class="fas fa-trash"></i></button>
            </div></td></tr>`;
    }).join('') : '<tr><td colspan="8" class="empty-state">Aucune affectation ne correspond à votre recherche.</td></tr>';
    document.getElementById('assignment-result-count').textContent = `${assignments.length} affectation${assignments.length > 1 ? 's' : ''} affichée${assignments.length > 1 ? 's' : ''}`;
}

function renderClients() {
    const activeClients = appData.clients.filter(client => (client.status || 'Actif') === 'Actif').length;
    contentArea.innerHTML = `
        <div class="page-heading"><div><p class="eyebrow">RELATION CLIENT</p><h1>Clients</h1><p>Centralisez les coordonnées et le suivi de vos partenaires.</p></div>
        <button class="btn-primary" id="add-client"><i class="fas fa-plus"></i> Ajouter un client</button></div>
        <div class="summary-strip"><div><span class="summary-number">${appData.clients.length}</span><span>Clients au total</span></div>
            <div><span class="summary-number">${activeClients}</span><span>Clients actifs</span></div></div>
        <div class="table-container">
            <div class="toolbar">
                <label class="search-field"><i class="fas fa-search"></i><input type="search" id="clientSearch" placeholder="Nom, contact, e-mail, secteur..."></label>
                <label class="filter-field"><span>Statut</span><select id="clientStatusFilter"><option value="">Tous les statuts</option><option value="Actif">Actif</option><option value="Inactif">Inactif</option></select></label>
            </div>
            <div class="table-scroll"><table><thead><tr><th>Entreprise</th><th>Contact principal</th><th>E-mail</th><th>Secteur</th><th>Statut</th><th>Actions</th></tr></thead>
            <tbody id="client-table-body"></tbody></table></div>
            <p class="table-footnote" id="client-result-count"></p>
        </div>`;
    document.getElementById('add-client').addEventListener('click', () => openClientModal());
    document.getElementById('clientSearch').addEventListener('input', updateClientRows);
    document.getElementById('clientStatusFilter').addEventListener('change', updateClientRows);
    updateClientRows();
}

function updateClientRows() {
    const term = normalizeText(document.getElementById('clientSearch').value);
    const status = document.getElementById('clientStatusFilter').value;
    const clients = appData.clients.filter(client => {
        const matchesText = normalizeText([
            client.name, client.contact, client.email, client.phone, client.sector, client.notes
        ].join(' ')).includes(term);
        return matchesText && (!status || (client.status || 'Actif') === status);
    });
    const tbody = document.getElementById('client-table-body');
    tbody.innerHTML = clients.length ? clients.map(client => `
        <tr>
            <td><div class="company-cell"><span class="company-avatar">${escapeHtml((client.name || '?').slice(0, 1).toUpperCase())}</span><span class="primary-cell">${escapeHtml(client.name)}</span></div></td>
            <td>${escapeHtml(client.contact || '—')}</td><td>${client.email ? `<a class="table-link" href="mailto:${escapeHtml(client.email)}">${escapeHtml(client.email)}</a>` : '—'}</td>
            <td>${escapeHtml(client.sector || '—')}</td><td><span class="status-badge ${statusClass(client.status === 'Inactif' ? 'Inactif' : '')}">${escapeHtml(client.status || 'Actif')}</span></td>
            <td><div class="row-actions">
                <button class="icon-button" data-action="view-client" data-id="${escapeHtml(client.id)}" aria-label="Voir ${escapeHtml(client.name)}"><i class="fas fa-eye"></i></button>
                <button class="icon-button" data-action="edit-client" data-id="${escapeHtml(client.id)}" aria-label="Modifier ${escapeHtml(client.name)}"><i class="fas fa-pen"></i></button>
                <button class="icon-button danger" data-action="delete-client" data-id="${escapeHtml(client.id)}" aria-label="Supprimer ${escapeHtml(client.name)}"><i class="fas fa-trash"></i></button>
            </div></td>
        </tr>`).join('') : '<tr><td colspan="6" class="empty-state">Aucun client ne correspond à votre recherche.</td></tr>';
    document.getElementById('client-result-count').textContent = `${clients.length} client${clients.length > 1 ? 's' : ''} affiché${clients.length > 1 ? 's' : ''}`;
}

function renderSkills() {
    const categories = [...new Set(appData.skills.map(skill => skill.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'));
    const levels = ['Débutant', 'Intermédiaire', 'Avancé', 'Expert'];
    contentArea.innerHTML = `
        <div class="page-heading"><div><p class="eyebrow">RÉFÉRENTIEL</p><h1>Compétences</h1><p>Structurez les technologies et les niveaux de maîtrise de votre équipe.</p></div>
        <button class="btn-primary" id="add-skill"><i class="fas fa-plus"></i> Ajouter une compétence</button></div>
        <div class="summary-strip"><div><span class="summary-number">${appData.skills.length}</span><span>Technologies référencées</span></div>
            <div><span class="summary-number">${categories.length}</span><span>Catégories</span></div></div>
        <div class="table-container">
            <div class="toolbar">
                <label class="search-field"><i class="fas fa-search"></i><input type="search" id="skillSearch" placeholder="Rechercher une technologie..."></label>
                <label class="filter-field"><span>Catégorie</span><select id="skillCategoryFilter"><option value="">Toutes les catégories</option>${categories.map(category => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join('')}</select></label>
                <label class="filter-field"><span>Niveau</span><select id="skillLevelFilter"><option value="">Tous les niveaux</option>${levels.map(level => `<option value="${escapeHtml(level)}">${escapeHtml(level)}</option>`).join('')}</select></label>
            </div>
            <div class="table-scroll"><table><thead><tr><th>Technologie</th><th>Catégorie</th><th>Maîtrise</th><th>Description</th><th>Actions</th></tr></thead>
            <tbody id="skill-table-body"></tbody></table></div>
            <p class="table-footnote" id="skill-result-count"></p>
        </div>`;
    document.getElementById('add-skill').addEventListener('click', () => openSkillModal());
    document.getElementById('skillSearch').addEventListener('input', updateSkillRows);
    document.getElementById('skillCategoryFilter').addEventListener('change', updateSkillRows);
    document.getElementById('skillLevelFilter').addEventListener('change', updateSkillRows);
    updateSkillRows();
}

function updateSkillRows() {
    const term = normalizeText(document.getElementById('skillSearch').value);
    const category = document.getElementById('skillCategoryFilter').value;
    const level = document.getElementById('skillLevelFilter').value;
    const skills = appData.skills.filter(skill =>
        normalizeText(`${skill.name} ${skill.category} ${skill.description}`).includes(term) &&
        (!category || skill.category === category) &&
        (!level || skill.level === level)
    );
    document.getElementById('skill-table-body').innerHTML = skills.length ? skills.map(skill => `
        <tr><td><div class="technology-cell"><span class="technology-icon"><i class="fas fa-code"></i></span><span class="primary-cell">${escapeHtml(skill.name)}</span></div></td>
            <td><span class="category-chip">${escapeHtml(skill.category)}</span></td>
            <td><span class="level-label">${escapeHtml(skill.level)}</span><span class="level-meter"><span style="width:${({ 'Débutant': 25, 'Intermédiaire': 50, 'Avancé': 75, 'Expert': 100 })[skill.level] || 0}%"></span></span></td>
            <td class="description-cell">${escapeHtml(skill.description || '—')}</td>
            <td><div class="row-actions">
                <button class="icon-button" data-action="edit-skill" data-id="${escapeHtml(skill.id)}" aria-label="Modifier ${escapeHtml(skill.name)}"><i class="fas fa-pen"></i></button>
                <button class="icon-button danger" data-action="delete-skill" data-id="${escapeHtml(skill.id)}" aria-label="Supprimer ${escapeHtml(skill.name)}"><i class="fas fa-trash"></i></button>
            </div></td></tr>`).join('') : '<tr><td colspan="5" class="empty-state">Aucune compétence ne correspond à votre recherche.</td></tr>';
    document.getElementById('skill-result-count').textContent = `${skills.length} compétence${skills.length > 1 ? 's' : ''} affichée${skills.length > 1 ? 's' : ''}`;
}

function showModal(title, bodyHtml, options = {}) {
    modalTitle.textContent = title;
    modalBody.innerHTML = bodyHtml;
    modalConfirm.textContent = options.confirmLabel || 'Enregistrer';
    modalConfirm.classList.toggle('hidden', options.readOnly === true);
    modalCancel.textContent = options.cancelLabel || (options.readOnly ? 'Fermer' : 'Annuler');
    modal.classList.remove('hidden');
    modalConfirm.onclick = options.onConfirm || (() => {
        const form = modalBody.querySelector('form');
        if (form) form.requestSubmit();
    });
}

function closeModal() {
    modal.classList.add('hidden');
    modalBody.innerHTML = '';
}

function openClientModal(client = null) {
    const editing = Boolean(client);
    showModal(editing ? 'Modifier le client' : 'Ajouter un client', `
        <form id="client-form" class="form-grid">
            <label class="form-field full-width">Nom de l'entreprise<input name="name" value="${escapeHtml(client?.name || '')}" required maxlength="100" placeholder="Ex. Acme"></label>
            <label class="form-field">Contact principal<input name="contact" value="${escapeHtml(client?.contact || '')}" maxlength="100" placeholder="Prénom et nom"></label>
            <label class="form-field">Secteur d'activité<input name="sector" value="${escapeHtml(client?.sector || '')}" maxlength="80" placeholder="Ex. Finance"></label>
            <label class="form-field">Adresse e-mail<input name="email" type="email" value="${escapeHtml(client?.email || '')}" maxlength="150" placeholder="contact@entreprise.fr"></label>
            <label class="form-field">Téléphone<input name="phone" type="tel" value="${escapeHtml(client?.phone || '')}" maxlength="40" placeholder="+33 1 23 45 67 89"></label>
            <label class="form-field">Statut<select name="status"><option value="Actif" ${!client || client.status !== 'Inactif' ? 'selected' : ''}>Actif</option><option value="Inactif" ${client?.status === 'Inactif' ? 'selected' : ''}>Inactif</option></select></label>
            <label class="form-field full-width">Notes<textarea name="notes" rows="3" maxlength="1000" placeholder="Informations complémentaires">${escapeHtml(client?.notes || '')}</textarea></label>
        </form>`, {
        onConfirm: () => document.getElementById('client-form').requestSubmit()
    });
    document.getElementById('client-form').addEventListener('submit', event => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(event.currentTarget).entries());
        const duplicate = appData.clients.some(item => normalizeText(item.name) === normalizeText(values.name) && !sameId(item.id, client?.id));
        if (duplicate) {
            const nameField = event.currentTarget.elements.name;
            nameField.setCustomValidity('Un client portant ce nom existe déjà.');
            event.currentTarget.reportValidity();
            nameField.addEventListener('input', () => nameField.setCustomValidity(''), { once: true });
            return;
        }
        if (client) Object.assign(client, values);
        else appData.clients.push({ id: createId(appData.clients), ...values });
        saveData();
        closeModal();
        renderClients();
    });
}

function showClientDetails(client) {
    const missions = appData.missions.filter(mission => mission.client === client.name);
    showModal(client.name, `
        <div class="detail-grid">
            <div><span class="detail-label">Contact principal</span><strong>${escapeHtml(client.contact || 'Non renseigné')}</strong></div>
            <div><span class="detail-label">Secteur</span><strong>${escapeHtml(client.sector || 'Non renseigné')}</strong></div>
            <div><span class="detail-label">E-mail</span><strong>${client.email ? `<a class="table-link" href="mailto:${escapeHtml(client.email)}">${escapeHtml(client.email)}</a>` : 'Non renseigné'}</strong></div>
            <div><span class="detail-label">Téléphone</span><strong>${escapeHtml(client.phone || 'Non renseigné')}</strong></div>
            <div><span class="detail-label">Statut</span><strong>${escapeHtml(client.status || 'Actif')}</strong></div>
            <div class="full-width"><span class="detail-label">Notes</span><p>${escapeHtml(client.notes || 'Aucune note')}</p></div>
            <div class="full-width"><span class="detail-label">Missions associées (${missions.length})</span>
                ${missions.length ? `<ul class="detail-list">${missions.map(mission => `<li>${escapeHtml(mission.title)} <span>${escapeHtml(mission.status)}</span></li>`).join('')}</ul>` : '<p>Aucune mission associée.</p>'}
            </div>
        </div>`, { readOnly: true });
}

function openSkillModal(skill = null) {
    const levels = ['Débutant', 'Intermédiaire', 'Avancé', 'Expert'];
    showModal(skill ? 'Modifier la compétence' : 'Ajouter une compétence', `
        <form id="skill-form" class="form-grid">
            <label class="form-field full-width">Nom de la technologie<input name="name" value="${escapeHtml(skill?.name || '')}" required maxlength="80" placeholder="Ex. TypeScript"></label>
            <label class="form-field">Catégorie<input name="category" value="${escapeHtml(skill?.category || '')}" required maxlength="60" list="skill-categories" placeholder="Ex. Frontend"><datalist id="skill-categories">${[...new Set(appData.skills.map(item => item.category).filter(Boolean))].map(category => `<option value="${escapeHtml(category)}"></option>`).join('')}</datalist></label>
            <label class="form-field">Niveau de maîtrise<select name="level" required>${levels.map(level => `<option value="${escapeHtml(level)}" ${skill?.level === level || (!skill && level === 'Intermédiaire') ? 'selected' : ''}>${escapeHtml(level)}</option>`).join('')}</select></label>
            <label class="form-field full-width">Description<textarea name="description" rows="3" maxlength="500" placeholder="Domaine d'utilisation ou précision">${escapeHtml(skill?.description || '')}</textarea></label>
        </form>`, {
        onConfirm: () => document.getElementById('skill-form').requestSubmit()
    });
    document.getElementById('skill-form').addEventListener('submit', event => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(event.currentTarget).entries());
        const duplicate = appData.skills.some(item => normalizeText(item.name) === normalizeText(values.name) && !sameId(item.id, skill?.id));
        if (duplicate) {
            const nameField = event.currentTarget.elements.name;
            nameField.setCustomValidity('Cette technologie est déjà référencée.');
            event.currentTarget.reportValidity();
            nameField.addEventListener('input', () => nameField.setCustomValidity(''), { once: true });
            return;
        }
        if (skill) Object.assign(skill, values);
        else appData.skills.push({ id: createId(appData.skills), ...values });
        saveData();
        closeModal();
        renderSkills();
    });
}

function openConsultantModal(consultant = null) {
    const skills = consultantSkills(consultant || {});
    showModal(consultant ? 'Modifier le consultant' : 'Ajouter un consultant', `
        <form id="consultant-form" class="form-grid">
            <label class="form-field full-width">Nom complet<input name="name" value="${escapeHtml(consultant?.name || '')}" required maxlength="120" placeholder="Prénom et nom"></label>
            <label class="form-field">Adresse e-mail<input name="email" type="email" value="${escapeHtml(consultant?.email || '')}" maxlength="150" placeholder="nom@entreprise.fr"></label>
            <label class="form-field">Téléphone<input name="phone" type="tel" value="${escapeHtml(consultant?.phone || '')}" maxlength="40"></label>
            <label class="form-field">Années d'expérience<input name="experienceYears" type="number" min="0" max="60" value="${escapeHtml(consultant?.experienceYears ?? (parseInt(consultant?.experience, 10) || ''))}" placeholder="5"></label>
            <label class="form-field">Disponibilité<select name="status">
                <option value="Disponible" ${!consultant || consultant.status === 'Disponible' ? 'selected' : ''}>Disponible</option>
                <option value="En mission" ${consultant?.status === 'En mission' ? 'selected' : ''}>En mission</option>
                <option value="Indisponible" ${consultant?.status === 'Indisponible' ? 'selected' : ''}>Indisponible</option>
            </select></label>
            <label class="form-field full-width">Compétences (séparées par des virgules)<input name="skills" value="${escapeHtml(skills.join(', '))}" list="consultant-skills" placeholder="React, Node.js, AWS"><datalist id="consultant-skills">${appData.skills.map(item => `<option value="${escapeHtml(item.name)}"></option>`).join('')}</datalist></label>
            <label class="form-field full-width">Photo (URL, facultative)<input name="image" type="url" value="${escapeHtml(consultant?.image || '')}" placeholder="https://..."></label>
            <label class="form-field full-width">Expériences (une par ligne)<textarea name="experiences" rows="4" placeholder="Développeur — Acme — 2022–2024">${escapeHtml((consultant?.experiences || []).join('\n'))}</textarea></label>
            <label class="form-field full-width">Présentation<textarea name="bio" rows="3" maxlength="1000" placeholder="Parcours et informations complémentaires">${escapeHtml(consultant?.bio || '')}</textarea></label>
        </form>`, { onConfirm: () => document.getElementById('consultant-form').requestSubmit() });
    document.getElementById('consultant-form').addEventListener('submit', event => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(event.currentTarget).entries());
        const years = values.experienceYears.trim();
        const nextValues = {
            name: values.name.trim(),
            email: values.email.trim(),
            phone: values.phone.trim(),
            experienceYears: years ? Number(years) : '',
            experience: years ? `${years} ans` : '',
            status: values.status,
            skills: values.skills.split(',').map(value => value.trim()).filter(Boolean),
            experiences: values.experiences.split('\n').map(value => value.trim()).filter(Boolean),
            image: values.image.trim(),
            bio: values.bio.trim()
        };
        nextValues.skill = nextValues.skills.join(' / ');
        if (consultant) Object.assign(consultant, nextValues);
        else appData.consultants.push({ id: createId(appData.consultants), ...nextValues });
        saveData();
        closeModal();
        renderConsultants();
    });
}

function showConsultantDetails(consultant, selectedTab = 'info') {
    const assignments = consultantAssignments(consultant).sort((a, b) => String(b.startDate || '').localeCompare(String(a.startDate || '')));
    const skills = consultantSkills(consultant);
    const tabs = [
        ['info', 'Informations'],
        ['skills', 'Compétences'],
        ['experience', 'Expériences'],
        ['history', 'Historique des missions']
    ];
    const assignmentHistory = assignments.length ? `<ul class="detail-list">${assignments.map(assignment => {
        const mission = findItem(appData.missions, assignment.missionId);
        return `<li>${escapeHtml(mission?.title || 'Mission supprimée')} <span>${formatDate(assignment.startDate)} – ${formatDate(assignment.endDate)} · ${escapeHtml(assignmentPhase(assignment))}</span></li>`;
    }).join('')}</ul>` : '<p>Aucune affectation enregistrée.</p>';
    const tabContent = {
        info: `<div class="detail-grid">
            <div><span class="detail-label">E-mail</span><strong>${consultant.email ? `<a class="table-link" href="mailto:${escapeHtml(consultant.email)}">${escapeHtml(consultant.email)}</a>` : 'Non renseigné'}</strong></div>
            <div><span class="detail-label">Téléphone</span><strong>${escapeHtml(consultant.phone || 'Non renseigné')}</strong></div>
            <div><span class="detail-label">Expérience</span><strong>${escapeHtml(consultant.experience || 'Non renseignée')}</strong></div>
            <div><span class="detail-label">Disponibilité</span><strong>${escapeHtml(consultantStatus(consultant))}</strong></div>
            <div class="full-width"><span class="detail-label">Présentation</span><p>${escapeHtml(consultant.bio || 'Aucune présentation renseignée.')}</p></div>
        </div>`,
        skills: skills.length ? `<ul class="profile-skill-list">${skills.map(skill => `<li><span class="category-chip">${escapeHtml(skill)}</span></li>`).join('')}</ul>` : '<p>Aucune compétence renseignée.</p>',
        experience: consultant.experiences?.length ? `<ul class="detail-list">${consultant.experiences.map(experience => `<li>${escapeHtml(experience)}</li>`).join('')}</ul>` : '<p>Aucune expérience détaillée.</p>',
        history: assignmentHistory
    };
    showModal(consultant.name, `
        <div class="profile-tabs" role="tablist">${tabs.map(([id, label]) => `<button type="button" class="profile-tab ${selectedTab === id ? 'active' : ''}" role="tab" aria-selected="${selectedTab === id}" data-profile-tab="${id}">${label}</button>`).join('')}</div>
        <div class="profile-tab-content">${tabContent[selectedTab] || tabContent.info}</div>
        <div class="profile-edit-action"><button type="button" class="btn-secondary" data-action="edit-consultant" data-id="${escapeHtml(consultant.id)}"><i class="fas fa-pen"></i> Modifier le profil</button></div>
    `, { readOnly: true });
}

function openMissionModal(mission = null) {
    const clientNames = [...new Set([...appData.clients.map(client => client.name), ...appData.missions.map(item => item.client)].filter(Boolean))];
    const requiredSkills = Array.isArray(mission?.requiredSkills) ? mission.requiredSkills.join(', ') : (mission?.requiredSkills || '');
    showModal(mission ? 'Modifier la mission' : 'Ajouter une mission', `
        <form id="mission-form" class="form-grid">
            <label class="form-field full-width">Intitulé<input name="title" value="${escapeHtml(mission?.title || '')}" required maxlength="150" placeholder="Ex. Refonte de la plateforme"></label>
            <label class="form-field full-width">Client<input name="client" value="${escapeHtml(mission?.client || '')}" list="mission-clients" required maxlength="100" placeholder="Nom du client"><datalist id="mission-clients">${clientNames.map(name => `<option value="${escapeHtml(name)}"></option>`).join('')}</datalist></label>
            <label class="form-field">Date de début<input name="startDate" type="date" value="${escapeHtml(mission?.startDate || '')}"></label>
            <label class="form-field">Date de fin<input name="endDate" type="date" value="${escapeHtml(mission?.endDate || '')}"></label>
            <label class="form-field">Échéance<input name="deadline" type="date" value="${escapeHtml(mission?.deadline || '')}"></label>
            <label class="form-field">Statut<select name="status">${missionStatuses.map(status => `<option value="${escapeHtml(status)}" ${mission?.status === status || (!mission && status === 'À pourvoir') ? 'selected' : ''}>${escapeHtml(status)}</option>`).join('')}</select></label>
            <label class="form-field full-width">Compétences recherchées<input name="requiredSkills" value="${escapeHtml(requiredSkills)}" placeholder="Ex. React, AWS, cybersécurité"></label>
            <label class="form-field full-width">Description<textarea name="description" rows="4" maxlength="2000" placeholder="Contexte, objectifs et livrables">${escapeHtml(mission?.description || '')}</textarea></label>
        </form>`, { onConfirm: () => document.getElementById('mission-form').requestSubmit() });
    document.getElementById('mission-form').addEventListener('submit', event => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(event.currentTarget).entries());
        if (values.startDate && values.endDate && values.endDate < values.startDate) {
            const field = event.currentTarget.elements.endDate;
            field.setCustomValidity('La date de fin doit être postérieure ou égale à la date de début.');
            event.currentTarget.reportValidity();
            [event.currentTarget.elements.startDate, field].forEach(input => input.addEventListener('input', () => field.setCustomValidity(''), { once: true }));
            return;
        }
        const nextValues = {
            ...values,
            title: values.title.trim(),
            client: values.client.trim(),
            requiredSkills: values.requiredSkills.split(',').map(value => value.trim()).filter(Boolean)
        };
        if (mission) Object.assign(mission, nextValues);
        else appData.missions.push({ id: createId(appData.missions), consultantId: null, ...nextValues });
        saveData();
        closeModal();
        renderMissions();
    });
}

function showMissionDetails(mission) {
    const assignments = appData.assignments.filter(item => sameId(item.missionId, mission.id));
    const skills = missionSkills(mission);
    showModal(mission.title, `
        <div class="detail-grid">
            <div><span class="detail-label">Client</span><strong>${escapeHtml(mission.client || 'Non renseigné')}</strong></div>
            <div><span class="detail-label">Statut</span><strong>${escapeHtml(mission.status || 'Brouillon')}</strong></div>
            <div><span class="detail-label">Début</span><strong>${formatDate(mission.startDate)}</strong></div>
            <div><span class="detail-label">Fin</span><strong>${formatDate(mission.endDate)}</strong></div>
            <div><span class="detail-label">Échéance</span><strong>${formatDate(mission.deadline)}</strong></div>
            <div class="full-width"><span class="detail-label">Compétences recherchées</span><p>${escapeHtml(skills.join(', ') || 'Non renseignées')}</p></div>
            <div class="full-width"><span class="detail-label">Description</span><p>${escapeHtml(mission.description || 'Aucune description')}</p></div>
            <div class="full-width"><span class="detail-label">Consultants affectés (${assignments.length})</span>
                ${assignments.length ? `<ul class="detail-list">${assignments.map(assignment => `<li>${escapeHtml(findItem(appData.consultants, assignment.consultantId)?.name || 'Consultant supprimé')} <span>${formatDate(assignment.startDate)} – ${formatDate(assignment.endDate)}</span></li>`).join('')}</ul>` : '<p>Aucun consultant affecté.</p>'}
            </div>
        </div>`, { readOnly: true });
}

function openAssignmentModal(assignment = null) {
    if (!appData.consultants.length || !appData.missions.length) {
        alert('Ajoutez au moins un consultant et une mission avant de créer une affectation.');
        return;
    }
    showModal(assignment ? 'Modifier l’affectation' : 'Nouvelle affectation', `
        <form id="assignment-form" class="form-grid">
            <label class="form-field full-width">Consultant<select name="consultantId" required>${appData.consultants.map(consultant => `<option value="${escapeHtml(consultant.id)}" ${sameId(assignment?.consultantId, consultant.id) ? 'selected' : ''}>${escapeHtml(consultant.name)} · ${escapeHtml(consultantStatus(consultant))}</option>`).join('')}</select></label>
            <label class="form-field full-width">Mission<select name="missionId" required>${appData.missions.map(mission => `<option value="${escapeHtml(mission.id)}" ${sameId(assignment?.missionId, mission.id) ? 'selected' : ''}>${escapeHtml(mission.title)} — ${escapeHtml(mission.client || 'Client non renseigné')}</option>`).join('')}</select></label>
            <label class="form-field">Date de début<input name="startDate" type="date" value="${escapeHtml(assignment?.startDate || '')}" required></label>
            <label class="form-field">Date de fin<input name="endDate" type="date" value="${escapeHtml(assignment?.endDate || '')}" required></label>
            <label class="form-field">Charge (%)<input name="allocation" type="number" min="1" max="100" value="${escapeHtml(assignment?.allocation ?? 100)}" required></label>
            <p class="form-hint full-width">Les chevauchements de dates pour un même consultant sont refusés.</p>
        </form>`, { onConfirm: () => document.getElementById('assignment-form').requestSubmit() });
    document.getElementById('assignment-form').addEventListener('submit', event => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(event.currentTarget).entries());
        const startDate = values.startDate;
        const endDate = values.endDate;
        const endField = event.currentTarget.elements.endDate;
        if (endDate < startDate) {
            endField.setCustomValidity('La date de fin doit être postérieure ou égale à la date de début.');
            event.currentTarget.reportValidity();
            [event.currentTarget.elements.startDate, endField].forEach(input => input.addEventListener('input', () => endField.setCustomValidity(''), { once: true }));
            return;
        }
        const conflict = appData.assignments.find(item =>
            sameId(item.consultantId, values.consultantId) &&
            !sameId(item.id, assignment?.id) &&
            item.startDate && item.endDate &&
            startDate <= item.endDate && endDate >= item.startDate
        );
        if (conflict) {
            const consultant = findItem(appData.consultants, values.consultantId);
            const mission = findItem(appData.missions, conflict.missionId);
            endField.setCustomValidity(`Conflit de planning : ${consultant?.name || 'Ce consultant'} est déjà affecté${mission ? ` à « ${mission.title} »` : ''} du ${formatDate(conflict.startDate)} au ${formatDate(conflict.endDate)}.`);
            event.currentTarget.reportValidity();
            [event.currentTarget.elements.startDate, endField].forEach(input => input.addEventListener('input', () => endField.setCustomValidity(''), { once: true }));
            return;
        }
        const nextAssignment = {
            id: assignment?.id ?? createId(appData.assignments),
            consultantId: values.consultantId,
            missionId: values.missionId,
            startDate,
            endDate,
            allocation: Number(values.allocation)
        };
        if (assignment) Object.assign(assignment, nextAssignment);
        else appData.assignments.push(nextAssignment);
        const mission = findItem(appData.missions, nextAssignment.missionId);
        if (mission && (mission.consultantId === null || mission.consultantId === undefined || mission.consultantId === '')) {
            mission.consultantId = nextAssignment.consultantId;
        }
        saveData();
        closeModal();
        renderAssignments();
    });
}

function deleteConsultant(consultant) {
    if (!confirm(`Supprimer ${consultant.name} et ses affectations ?`)) return;
    appData.assignments = appData.assignments.filter(assignment => !sameId(assignment.consultantId, consultant.id));
    appData.consultants = appData.consultants.filter(item => !sameId(item.id, consultant.id));
    appData.missions.forEach(mission => {
        if (sameId(mission.consultantId, consultant.id)) mission.consultantId = null;
    });
    saveData();
    renderConsultants();
}

function deleteMission(mission) {
    if (!confirm(`Supprimer la mission « ${mission.title} » et ses affectations ?`)) return;
    appData.assignments = appData.assignments.filter(assignment => !sameId(assignment.missionId, mission.id));
    appData.missions = appData.missions.filter(item => !sameId(item.id, mission.id));
    saveData();
    renderMissions();
}

function deleteAssignment(assignment) {
    if (!confirm('Supprimer cette affectation ?')) return;
    appData.assignments = appData.assignments.filter(item => !sameId(item.id, assignment.id));
    const mission = findItem(appData.missions, assignment.missionId);
    if (mission && sameId(mission.consultantId, assignment.consultantId)) {
        mission.consultantId = appData.assignments.find(item => sameId(item.missionId, mission.id))?.consultantId ?? null;
    }
    saveData();
    renderAssignments();
}

contentArea.addEventListener('click', event => {
    const target = event.target;
    const navigationButton = target.closest('[data-navigate]');
    if (navigationButton) {
        navigate(navigationButton.dataset.navigate);
        return;
    }
    const button = target.closest('[data-action]');
    if (!button) return;
    const item = button.dataset.action;
    const id = button.dataset.id;
    switch (item) {
        case 'view-mission': {
            const mission = findItem(appData.missions, id);
            if (mission) showMissionDetails(mission);
            break;
        }
        case 'edit-mission': {
            const mission = findItem(appData.missions, id);
            if (mission) openMissionModal(mission);
            break;
        }
        case 'delete-mission': {
            const mission = findItem(appData.missions, id);
            if (mission) deleteMission(mission);
            break;
        }
        case 'view-client': {
            const client = findItem(appData.clients, id);
            if (client) showClientDetails(client);
            break;
        }
        case 'edit-client': {
            const client = findItem(appData.clients, id);
            if (client) openClientModal(client);
            break;
        }
        case 'delete-client':
            if (confirm('Supprimer ce client ? Les missions existantes ne seront pas supprimées.')) {
                appData.clients = appData.clients.filter(client => !sameId(client.id, id));
                saveData();
                renderClients();
            }
            break;
        case 'edit-skill': {
            const skill = findItem(appData.skills, id);
            if (skill) openSkillModal(skill);
            break;
        }
        case 'delete-skill':
            if (confirm('Supprimer cette compétence du référentiel ?')) {
                appData.skills = appData.skills.filter(skill => !sameId(skill.id, id));
                saveData();
                renderSkills();
            }
            break;
        case 'view-consultant': {
            const consultant = findItem(appData.consultants, id);
            if (consultant) showConsultantDetails(consultant);
            break;
        }
        case 'edit-consultant': {
            const consultant = findItem(appData.consultants, id);
            if (consultant) openConsultantModal(consultant);
            break;
        }
        case 'delete-consultant': {
            const consultant = findItem(appData.consultants, id);
            if (consultant) deleteConsultant(consultant);
            break;
        }
        case 'edit-assignment': {
            const assignment = findItem(appData.assignments, id);
            if (assignment) openAssignmentModal(assignment);
            break;
        }
        case 'delete-assignment': {
            const assignment = findItem(appData.assignments, id);
            if (assignment) deleteAssignment(assignment);
            break;
        }
    }
});

modalBody.addEventListener('click', event => {
    const tab = event.target.closest('[data-profile-tab]');
    if (tab) {
        const consultant = findItem(appData.consultants, modalBody.querySelector('[data-action="edit-consultant"]')?.dataset.id);
        if (consultant) showConsultantDetails(consultant, tab.dataset.profileTab);
        return;
    }
    const editButton = event.target.closest('[data-action="edit-consultant"]');
    if (editButton) {
        const consultant = findItem(appData.consultants, editButton.dataset.id);
        if (consultant) openConsultantModal(consultant);
    }
});

document.getElementById('login-form').onsubmit = event => {
    event.preventDefault();
    document.getElementById('login-page').classList.add('hidden');
    document.getElementById('main-app').classList.remove('hidden');
    navigate('dashboard');
};

document.querySelectorAll('.nav-links li').forEach(item => {
    item.onclick = () => navigate(item.dataset.page);
});

document.getElementById('logout-btn').onclick = () => location.reload();
document.querySelector('.close-modal').addEventListener('click', closeModal);
modalCancel.addEventListener('click', closeModal);
modal.addEventListener('click', event => {
    if (event.target === modal) closeModal();
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !modal.classList.contains('hidden')) closeModal();
});

const globalSearch = document.getElementById('global-search-form');
globalSearch?.addEventListener('submit', event => {
    event.preventDefault();
    const term = normalizeText(document.getElementById('global-search-input').value.trim());
    if (!term) return;
    const destinations = [
        ['consultants', appData.consultants.some(item => normalizeText(`${item.name} ${consultantSkills(item).join(' ')} ${item.email || ''}`).includes(term)), 'consultantSearch'],
        ['missions', appData.missions.some(item => normalizeText(`${item.title} ${item.client} ${item.description || ''}`).includes(term)), 'missionSearch'],
        ['clients', appData.clients.some(item => normalizeText(`${item.name} ${item.contact} ${item.email} ${item.sector}`).includes(term)), 'clientSearch'],
        ['skills', appData.skills.some(item => normalizeText(`${item.name} ${item.category} ${item.description}`).includes(term)), 'skillSearch'],
        ['assignments', appData.assignments.some(item => {
            const consultant = findItem(appData.consultants, item.consultantId);
            const mission = findItem(appData.missions, item.missionId);
            return normalizeText(`${consultant?.name || ''} ${mission?.title || ''} ${mission?.client || ''}`).includes(term);
        }), 'assignmentSearch']
    ];
    const destination = destinations.find(([, matches]) => matches);
    if (!destination) {
        alert('Aucun résultat trouvé.');
        return;
    }
    navigate(destination[0]);
    const field = document.getElementById(destination[2]);
    if (field) {
        field.value = document.getElementById('global-search-input').value.trim();
        field.dispatchEvent(new Event('input', { bubbles: true }));
    }
});
