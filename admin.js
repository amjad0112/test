let tasks = JSON.parse(localStorage.getItem('jordan2076_tasks')) || [];
let activeApi = '';
let currentTeam = [];
let currentApiData = []; 

const SECURITY_PASS = "2076";

document.getElementById("admin-passcode").addEventListener("keypress", e => { if (e.key === "Enter") validateAdminPasscode(); });

function validateAdminPasscode() {
    const input = document.getElementById("admin-passcode").value;
    if (input === SECURITY_PASS) {
        document.getElementById("admin-auth-overlay").style.display = "none";
        document.getElementById("admin-main-content").style.display = "flex";
        renderTasks();
    } else {
        document.getElementById("auth-error-text").style.display = "block";
        document.getElementById("admin-passcode").value = "";
    }
}

function getValue(row, possibleKeys) {
    for (let key of possibleKeys) {
        if (row[key] !== undefined && row[key] !== "") return String(row[key]);
    }
    return '-';
}

function renderTasks() {
    const container = document.getElementById('tasks-list');
    container.innerHTML = '';
    if (tasks.length === 0) return container.innerHTML = '<p style="color:#aaa; text-align:center; margin-top:20px; font-family:Orbitron;">No active missions.</p>';
    
    tasks.forEach((t, i) => {
        container.innerHTML += `
            <div class="task-card ${activeApi === t.api ? 'active' : ''}" onclick="openTask('${t.api}', ${i})">
                <button class="delete-btn" onclick="deleteTask(event, ${i})">×</button>
                <h3>${t.name}</h3>
                <p style="font-size:0.8rem; color:#aaa; margin-top:5px;">Agents: ${t.team.join(', ')}</p>
            </div>
        `;
    });
}

function saveNewTask() {
    const name = document.getElementById('t-name').value.trim();
    const api = document.getElementById('t-api').value.trim();
    const team = Array.from(document.querySelectorAll('.team-cb:checked')).map(cb => cb.value);
    
    if(name && api && team.length > 0) {
        tasks.push({ name, api, team });
        localStorage.setItem('jordan2076_tasks', JSON.stringify(tasks));
        document.getElementById('t-name').value = '';
        document.getElementById('t-api').value = '';
        document.querySelectorAll('.team-cb').forEach(cb => cb.checked = false);
        document.getElementById('task-modal').style.display = 'none';
        renderTasks();
    } else {
        alert("Error: Fill all fields and select at least one agent.");
    }
}

function deleteTask(event, index) {
    event.stopPropagation();
    if(confirm("Terminate this mission pipeline?")) {
        if(tasks[index].api === activeApi) {
            activeApi = '';
            document.getElementById('table-container').style.display = 'none';
            document.getElementById('report-section').style.display = 'none';
        }
        tasks.splice(index, 1);
        localStorage.setItem('jordan2076_tasks', JSON.stringify(tasks));
        renderTasks();
    }
}

function openTask(apiUrl, index) {
    activeApi = apiUrl;
    currentTeam = ['Unassigned', ...tasks[index].team];
    const taskName = tasks[index].name;
    renderTasks();
    
    document.getElementById('table-container').style.display = 'none';
    document.getElementById('report-section').style.display = 'none';
    document.getElementById('loading-msg').style.display = 'block';
    
    fetch(apiUrl).then(res => res.json()).then(data => {
        document.getElementById('loading-msg').style.display = 'none';
        document.getElementById('table-container').style.display = 'block';
        
        let rows = data.data || data;
        if (!Array.isArray(rows)) return;
        
        currentApiData = rows; 
        generateReport(currentApiData, currentTeam, taskName);

        let tbody = document.getElementById('table-body');
        tbody.innerHTML = '';

        rows.reverse().forEach(row => {
            let name = getValue(row, ['Full Name', 'fullname', 'Name', 'الاسم']);
            let uni = getValue(row, ['University', 'university', 'الجامعة']);
            let status = getValue(row, ['Status']) || 'Applied';
            let assignee = getValue(row, ['Assigned To']) || 'Unassigned';
            let rowIndex = row._rowIndex;
            
            let opts = currentTeam.map(m => `<option value="${m}" ${m === assignee ? 'selected' : ''}>${m}</option>`).join('');
            
            // إضافة لمبة الحالة بالجدول
            let statusHTML = `
                <span class="status-dot ${status}"></span>
                <span style="font-family:'Orbitron'; font-size:0.9rem;">${status.toUpperCase()}</span>
            `;

            tbody.innerHTML += `
                <tr>
                    <td style="color: var(--blue); font-weight: bold;">${name}</td>
                    <td>${uni}</td>
                    <td>${statusHTML}</td>
                    <td><select style="width:100%; border-color: rgba(255,255,255,0.15);" onchange="updateAssignee(this, ${rowIndex}, '${taskName}')">${opts}</select></td>
                </tr>
            `;
        });
    }).catch(err => {
        document.getElementById('loading-msg').style.display = 'none';
        alert("Link failure. Verify source script deployment.");
    });
}

function generateReport(rows, teamMembers, taskName) {
    document.getElementById('report-section').style.display = 'block';
    document.getElementById('report-title').innerText = `${taskName} // SYSTEM ANALYTICS`;
    const statsContainer = document.getElementById('stats-container');
    statsContainer.innerHTML = '';

    teamMembers.forEach(member => {
        if (member === 'Unassigned') return; 
        let assignedRows = rows.filter(r => (r['Assigned To'] || 'Unassigned') === member);
        let totalAssigned = assignedRows.length;
        let actedRows = assignedRows.filter(r => r['Status'] && r['Status'] !== 'Applied');
        let totalActed = actedRows.length;
        let progressPercent = totalAssigned === 0 ? 0 : Math.round((totalActed / totalAssigned) * 100);

        statsContainer.innerHTML += `
            <div class="stat-card">
                <div style="font-family:'Orbitron'; color:var(--blue); margin-bottom:10px; font-size:1.1rem;">${member}</div>
                <div style="display:flex; justify-content:space-around; color:#aaa; font-size:0.9rem;">
                    <div>Assigned<br><strong style="color:#fff; font-size:1.4rem;">${totalAssigned}</strong></div>
                    <div>Completed<br><strong style="color:var(--green); font-size:1.4rem;">${totalActed}</strong></div>
                </div>
                <div class="stat-progress"><div class="stat-fill" style="width: ${progressPercent}%;"></div></div>
            </div>
        `;
    });
    
    let unassignedCount = rows.filter(r => (r['Assigned To'] || 'Unassigned') === 'Unassigned').length;
    statsContainer.innerHTML += `
        <div class="stat-card" style="border-color: var(--red);">
            <div style="font-family:'Orbitron'; color:var(--red); margin-bottom:10px; font-size:1.1rem;">Unallocated Rows</div>
            <strong style="color: var(--red); font-size: 2.2rem;">${unassignedCount}</strong>
        </div>
    `;
}

function updateAssignee(selectEl, rowIndex, taskName) {
    const newAssignee = selectEl.value;
    selectEl.style.opacity = '0.3';
    
    const payload = { action: 'assign_task', row: rowIndex, assignee: newAssignee };
    
    fetch(activeApi, { method: 'POST', mode: 'no-cors', headers: {'Content-Type': 'text/plain'}, body: JSON.stringify(payload) })
    .then(() => {
        selectEl.style.opacity = '1';
        let rowToUpdate = currentApiData.find(r => r._rowIndex === rowIndex);
        if(rowToUpdate) rowToUpdate['Assigned To'] = newAssignee;
        generateReport(currentApiData, currentTeam, taskName);
    });
}