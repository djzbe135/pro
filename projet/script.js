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
    ]
};

const storedData = localStorage.getItem('hnm_data');
let appData = storedData ? JSON.parse(storedData) : JSON.parse(JSON.stringify(initialData));
appData.consultants = Array.isArray(appData.consultants) ? appData.consultants : [];
appData.missions = Array.isArray(appData.missions) ? appData.missions : [];
appData.clients = Array.isArray(appData.clients) ? appData.clients : [];
appData.skills = Array.isArray(appData.skills) ? appData.skills : JSON.parse(JSON.stringify(initialData.skills));

function saveData() {
    localStorage.setItem('hnm_data', JSON.stringify(appData));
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

const contentArea = document.getElementById('content-area');
const modal = document.getElementById('modal-overlay');
const modalBody = document.getElementById('modal-body');
const modalTitle = document.getElementById('modal-title');
const modalConfirm = document.getElementById('modal-confirm');
const modalCancel = document.getElementById('modal-cancel');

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
        default:
            contentArea.innerHTML = `<div class="page-heading"><h1>${escapeHtml(pageId)}</h1><p>Cette page sera disponible prochainement.</p></div>`;
    }

    document.querySelectorAll('.nav-links li').forEach(item => {
        item.classList.toggle('active', item.dataset.page === pageId);
    });
}

function renderDashboard() {
    const available = appData.consultants.filter(consultant => consultant.status === "Disponible").length;
    const activeMissions = appData.missions.filter(mission => mission.status === "En cours").length;

    contentArea.innerHTML = `
        <div class="page-heading">
            <div><p class="eyebrow">VOTRE ACTIVITÉ</p><h1>Tableau de bord</h1><p>Vue d'ensemble de votre activité et de vos équipes.</p></div>
        </div>
        <div class="dashboard-grid">
            <div class="stat-card"><span class="stat-icon blue"><i class="fas fa-user-check"></i></span><h3>Consultants disponibles</h3><div class="value">${available}</div><p>Prêts pour de nouvelles missions</p></div>
            <div class="stat-card"><span class="stat-icon amber"><i class="fas fa-briefcase"></i></span><h3>Missions en cours</h3><div class="value">${activeMissions}</div><p>Projets actifs actuellement</p></div>
            <div class="stat-card"><span class="stat-icon green"><i class="fas fa-building"></i></span><h3>Clients</h3><div class="value">${appData.clients.length}</div><p>Partenaires enregistrés</p></div>
        </div>
        <div class="table-container">
            <div class="section-heading"><div><h2>Missions récentes</h2><p>Suivi des projets en cours et à pourvoir.</p></div></div>
            <div class="table-scroll"><table><thead><tr><th>Mission</th><th>Client</th><th>Statut</th><th>Action</th></tr></thead>
            <tbody>${appData.missions.length ? appData.missions.map(mission => `
                <tr><td class="primary-cell">${escapeHtml(mission.title)}</td><td>${escapeHtml(mission.client)}</td>
                <td><span class="status-badge">${escapeHtml(mission.status)}</span></td>
                <td><button class="btn-secondary" data-action="view-mission" data-id="${escapeHtml(mission.id)}">Détails</button></td></tr>
            `).join('') : '<tr><td colspan="4" class="empty-state">Aucune mission enregistrée pour le moment.</td></tr>'}</tbody></table></div>
        </div>`;
}

function renderConsultants() {
    contentArea.innerHTML = `
        <div class="page-heading"><div><p class="eyebrow">ÉQUIPE</p><h1>Consultants</h1><p>Gérez votre vivier de talents et leurs disponibilités.</p></div>
        <button class="btn-primary" id="add-consultant"><i class="fas fa-plus"></i> Ajouter un consultant</button></div>
        <div class="table-container">
            <div class="toolbar"><label class="search-field"><i class="fas fa-search"></i><input type="search" id="consultantSearch" placeholder="Rechercher un consultant..."></label></div>
            <div class="table-scroll"><table><thead><tr><th>Consultant</th><th>Compétences</th><th>Expérience</th><th>Statut</th><th>Actions</th></tr></thead>
            <tbody id="consultant-table-body">${appData.consultants.map(consultant => `
                <tr><td><div class="person-cell"><img src="${escapeHtml(consultant.image)}" alt=""><span>${escapeHtml(consultant.name)}</span></div></td>
                <td>${escapeHtml(consultant.skill)}</td><td>${escapeHtml(consultant.experience)}</td><td><span class="status-badge">${escapeHtml(consultant.status)}</span></td>
                <td><button class="icon-button danger" data-action="delete-consultant" data-id="${escapeHtml(consultant.id)}" aria-label="Supprimer ${escapeHtml(consultant.name)}"><i class="fas fa-trash"></i></button></td></tr>
            `).join('') || '<tr><td colspan="5" class="empty-state">Aucun consultant enregistré.</td></tr>'}</tbody></table></div>
        </div>`;

    document.getElementById('add-consultant').addEventListener('click', openConsultantModal);
    document.getElementById('consultantSearch').addEventListener('input', event => {
        const term = normalizeText(event.target.value);
        document.querySelectorAll('#consultant-table-body tr').forEach(row => {
            row.hidden = !normalizeText(row.textContent).includes(term);
        });
    });
}

function renderMissions() {
    contentArea.innerHTML = `
        <div class="page-heading"><div><p class="eyebrow">PROJETS</p><h1>Missions</h1><p>Consultez les missions et les consultants associés.</p></div></div>
        <div class="table-container"><div class="table-scroll"><table><thead><tr><th>Mission</th><th>Client</th><th>Consultant affecté</th><th>Statut</th></tr></thead>
        <tbody>${appData.missions.map(mission => {
            const consultant = appData.consultants.find(item => item.id === mission.consultantId);
            return `<tr><td class="primary-cell">${escapeHtml(mission.title)}</td><td>${escapeHtml(mission.client)}</td>
                <td>${escapeHtml(consultant ? consultant.name : 'Non affecté')}</td><td><span class="status-badge">${escapeHtml(mission.status)}</span></td></tr>`;
        }).join('') || '<tr><td colspan="4" class="empty-state">Aucune mission enregistrée.</td></tr>'}</tbody></table></div></div>`;
}

function renderClients() {
    const activeClients = appData.clients.filter(client => client.status !== 'Inactif').length;
    contentArea.innerHTML = `
        <div class="page-heading"><div><p class="eyebrow">RELATION CLIENT</p><h1>Clients</h1><p>Centralisez les coordonnées et le suivi de vos partenaires.</p></div>
        <button class="btn-primary" id="add-client"><i class="fas fa-plus"></i> Ajouter un client</button></div>
        <div class="summary-strip"><div><span class="summary-number">${appData.clients.length}</span><span>Clients au total</span></div>
            <div><span class="summary-number">${activeClients}</span><span>Clients actifs</span></div></div>
        <div class="table-container">
            <div class="toolbar">
                <label class="search-field"><i class="fas fa-search"></i><input type="search" id="clientSearch" placeholder="Nom, contact, email, secteur..."></label>
                <label class="filter-field"><span>Statut</span><select id="clientStatusFilter"><option value="">Tous les statuts</option><option value="Actif">Actif</option><option value="Inactif">Inactif</option></select></label>
            </div>
            <div class="table-scroll"><table><thead><tr><th>Entreprise</th><th>Contact principal</th><th>Email</th><th>Secteur</th><th>Statut</th><th>Actions</th></tr></thead>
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
            client.name, client.contact, client.email, client.phone, client.sector
        ].join(' ')).includes(term);
        return matchesText && (!status || (client.status || 'Actif') === status);
    });
    const tbody = document.getElementById('client-table-body');
    tbody.innerHTML = clients.length ? clients.map(client => `
        <tr>
            <td><div class="company-cell"><span class="company-avatar">${escapeHtml((client.name || '?').slice(0, 1).toUpperCase())}</span><span class="primary-cell">${escapeHtml(client.name)}</span></div></td>
            <td>${escapeHtml(client.contact || '—')}</td><td>${client.email ? `<a class="table-link" href="mailto:${escapeHtml(client.email)}">${escapeHtml(client.email)}</a>` : '—'}</td>
            <td>${escapeHtml(client.sector || '—')}</td><td><span class="status-badge ${client.status === 'Inactif' ? 'muted' : ''}">${escapeHtml(client.status || 'Actif')}</span></td>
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
        const duplicate = appData.clients.some(item => normalizeText(item.name) === normalizeText(values.name) && item.id !== client?.id);
        if (duplicate) {
            const nameField = event.currentTarget.elements.name;
            nameField.setCustomValidity('Un client portant ce nom existe déjà.');
            event.currentTarget.reportValidity();
            nameField.addEventListener('input', () => nameField.setCustomValidity(''), { once: true });
            return;
        }
        if (client) Object.assign(client, values);
        else appData.clients.push({ id: Date.now(), ...values });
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
        const duplicate = appData.skills.some(item => normalizeText(item.name) === normalizeText(values.name) && item.id !== skill?.id);
        if (duplicate) {
            const nameField = event.currentTarget.elements.name;
            nameField.setCustomValidity('Cette technologie est déjà référencée.');
            event.currentTarget.reportValidity();
            nameField.addEventListener('input', () => nameField.setCustomValidity(''), { once: true });
            return;
        }
        if (skill) Object.assign(skill, values);
        else appData.skills.push({ id: Date.now(), ...values });
        saveData();
        closeModal();
        renderSkills();
    });
}

function openConsultantModal() {
    showModal('Ajouter un consultant', `
        <form id="add-consultant-form" class="form-grid">
            <label class="form-field full-width">Nom complet<input name="name" required placeholder="Prénom et nom"></label>
            <label class="form-field full-width">Compétences<input name="skill" required placeholder="Ex. React, Python"></label>
            <label class="form-field">Années d'expérience<input name="experience" type="number" min="0" required placeholder="5"></label>
            <label class="form-field">Statut<select name="status"><option>Disponible</option><option>En mission</option></select></label>
        </form>`, { onConfirm: () => document.getElementById('add-consultant-form').requestSubmit() });
    document.getElementById('add-consultant-form').addEventListener('submit', event => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(event.currentTarget).entries());
        appData.consultants.push({
            id: Date.now(), name: values.name, skill: values.skill,
            experience: `${values.experience} ans`, status: values.status,
            image: `https://i.pravatar.cc/150?u=${Date.now()}`
        });
        saveData();
        closeModal();
        renderConsultants();
    });
}

function deleteConsultant(id) {
    if (!confirm("Supprimer ce consultant ?")) return;
    appData.consultants = appData.consultants.filter(consultant => consultant.id !== id);
    saveData();
    renderConsultants();
}

contentArea.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const id = Number(button.dataset.id);
    switch (button.dataset.action) {
        case 'view-mission': {
            const mission = appData.missions.find(item => item.id === id);
            if (mission) {
                showModal(mission.title, `
                    <div class="detail-grid">
                        <div><span class="detail-label">Client</span><strong>${escapeHtml(mission.client)}</strong></div>
                        <div><span class="detail-label">Statut</span><strong>${escapeHtml(mission.status)}</strong></div>
                        <div class="full-width"><span class="detail-label">Consultant affecté</span><strong>${escapeHtml(appData.consultants.find(item => item.id === mission.consultantId)?.name || 'Non affecté')}</strong></div>
                    </div>`, { readOnly: true });
            }
            break;
        }
        case 'view-client': {
            const client = appData.clients.find(item => item.id === id);
            if (client) showClientDetails(client);
            break;
        }
        case 'edit-client': {
            const client = appData.clients.find(item => item.id === id);
            if (client) openClientModal(client);
            break;
        }
        case 'delete-client':
            if (confirm('Supprimer ce client ? Les missions existantes ne seront pas supprimées.')) {
                appData.clients = appData.clients.filter(item => item.id !== id);
                saveData();
                renderClients();
            }
            break;
        case 'edit-skill': {
            const skill = appData.skills.find(item => item.id === id);
            if (skill) openSkillModal(skill);
            break;
        }
        case 'delete-skill':
            if (confirm('Supprimer cette compétence du référentiel ?')) {
                appData.skills = appData.skills.filter(item => item.id !== id);
                saveData();
                renderSkills();
            }
            break;
        case 'delete-consultant':
            deleteConsultant(id);
            break;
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
