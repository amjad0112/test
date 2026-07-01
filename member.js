let tasks = JSON.parse(localStorage.getItem('jordan2076_tasks')) || [];
let activeApi = '';
let currentUser = '';
let activeTaskName = '';

// لتخزين الداتا المسحوبة عشان الفلترة بدون ما نرجع نحمل الشيت
let currentTaskRows = []; 
let currentFilter = 'All';

window.onload = () => {
    renderTasks();
};

function getValue(row, possibleKeys) {
    for (let key of possibleKeys) {
        if (row[key] !== undefined && row[key] !== "") return String(row[key]); 
    }
    return '-';
}

// لما الميمبر يختار اسمه من القائمة اللي فوق عاليمين
function setGlobalAgent() {
    currentUser = document.getElementById('global-agent-select').value;
    document.getElementById('welcome-intro').innerHTML = `
        <h2 style="font-family:'Orbitron'; color:var(--purple); font-size:2rem; margin-bottom:10px;">IDENTITY CONFIRMED</h2>
        <p style="color:#aaa;">Welcome, Agent ${currentUser}. Select a mission from the menu to begin.</p>
    `;
    
    // إذا كان فاتح تاسك من قبل، ارجع حمله بناءً على الاسم الجديد
    if(activeApi) {
        fetchTaskData();
    }
}

function renderTasks() {
    const container = document.getElementById('tasks-list');
    container.innerHTML = '';
    
    if(tasks.length === 0) {
        container.innerHTML = '<span style="color: var(--purple); font-family:Orbitron; padding: 10px;">SYSTEM DISCONNECTED: NO MISSIONS LAUNCHED.</span>';
        return;
    }

    tasks.forEach(t => {
        container.innerHTML += `<button class="task-btn ${activeApi === t.api ? 'active' : ''}" onclick="openTask('${t.api}', '${t.name}')">[ ${t.name} ]</button>`;
    });
}

// لما يكبس على زر التاسك
function openTask(apiUrl, taskName) {
    if(!currentUser) {
        alert("Please select your Identity from the top right corner first!");
        document.getElementById('global-agent-select').focus();
        return;
    }

    activeApi = apiUrl;
    activeTaskName = taskName;
    fetchTaskData();
}

function fetchTaskData() {
    renderTasks(); 
    document.getElementById('welcome-intro').style.display = 'none';
    document.getElementById('filter-bar').style.display = 'none'; // نخفيه مؤقتاً لبين ما تحمل الداتا
    document.getElementById('status-text').innerHTML = `AGENT: <span style="color:var(--blue);">${currentUser}</span> // PIPELINE: <span style="color:var(--purple);">${activeTaskName}</span>`;
    
    const container = document.getElementById('cards-container');
    container.innerHTML = '';
    document.getElementById('loading-msg').style.display = 'block';
    
    fetch(activeApi).then(res => res.json()).then(data => {
        document.getElementById('loading-msg').style.display = 'none';
        let rows = data.data || data;
        
        if (!Array.isArray(rows)) return container.innerHTML = '<p style="color:red; font-family:Orbitron;">ERROR: INVALID PROTOCOL FORMAT.</p>';

        // فلترة المهام المطلوبة من هاد الميمبر بس
        let myRows = rows.filter(r => r['Assigned To'] === currentUser);
        
        if(myRows.length === 0) {
            return container.innerHTML = '<p style="color:var(--green); font-family:Orbitron; font-size:1.2rem; text-shadow:0 0 10px var(--green);">[ WORK COMPLETE // NO PENDING DATA ASSIGNED TO YOU ]</p>';
        }

        // حفظ الداتا عشان الفلاتر
        currentTaskRows = myRows.reverse();
        
        // إظهار شريط الفلترة وإرجاعه لـ All
        document.getElementById('filter-bar').style.display = 'flex';
        applyFilter('All', document.querySelector('.filter-btn'));

    }).catch(err => {
        document.getElementById('loading-msg').style.display = 'none';
        document.getElementById('cards-container').innerHTML = '<p style="color:red; font-family:Orbitron;">CONNECTION FAILED.</p>';
    });
}

// نظام الفلترة
function applyFilter(statusTarget, btnElement) {
    currentFilter = statusTarget;
    
    // تلوين الزر المضغوط
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    if(btnElement) btnElement.classList.add('active');
    
    renderCards(); // رسم الكروت من جديد بناءً على الفلتر
}

function renderCards() {
    const container = document.getElementById('cards-container');
    container.innerHTML = '';
    
    let filteredRows = currentTaskRows;
    
    if (currentFilter !== 'All') {
        filteredRows = currentTaskRows.filter(row => {
            let s = getValue(row, ['Status']) || 'Applied';
            return s === currentFilter;
        });
    }

    if(filteredRows.length === 0) {
        container.innerHTML = `<p style="color:#aaa; font-family:Orbitron;">No applicants found with status: ${currentFilter}</p>`;
        return;
    }

    filteredRows.forEach((row, index) => {
        let name = getValue(row, ['Full Name', 'fullname', 'Name', 'الاسم']);
        let uni = getValue(row, ['University', 'university', 'الجامعة']);
        let faculty = getValue(row, ['Faculty', 'faculty', 'الكلية', 'التخصص']);
        let phone = getValue(row, ['Phone', 'phone', 'رقم الهاتف']);
        let status = getValue(row, ['Status']) || 'Applied';
        let motivation = getValue(row, ['Motivation', 'motivation', 'الدافع']);
        let rowIndex = row._rowIndex;
        
        // معالجة الأرقام للواتساب
        let cleanPhone = phone.replace(/\D/g, ''); 
        if (cleanPhone.startsWith('00962')) cleanPhone = cleanPhone.substring(2); 
        else if (cleanPhone.startsWith('07')) cleanPhone = '962' + cleanPhone.substring(1); 
        else if (cleanPhone.length === 9 && cleanPhone.startsWith('7')) cleanPhone = '962' + cleanPhone; 
        else if (!cleanPhone.startsWith('962')) cleanPhone = '962' + cleanPhone; 
        
        let waLink = `https://wa.me/${cleanPhone}?text=Hello ${encodeURIComponent(name)}, this is ${currentUser} from the registration team...`;

        let cardHTML = `
            <div class="applicant-card" style="animation-delay: ${index * 0.03}s">
                <div class="card-header">
                    <div>
                        <h3>${name}</h3>
                        <div class="uni">${uni}</div>
                    </div>
                    <div>
                        <span class="status-dot ${status}" id="dot-${rowIndex}"></span>
                        <span style="font-family:'Orbitron'; font-size:0.75rem; color:#aaa;" id="text-${rowIndex}">${status.toUpperCase()}</span>
                    </div>
                </div>
                
                <div class="card-body">
                    <div class="info-block"><div class="info-label">CONTACT (BACKUP)</div><div class="info-text" style="font-family:'Orbitron'; color:var(--blue); font-weight:bold;">${phone}</div></div>
                    <div class="info-block"><div class="info-label">ACADEMICS</div><div class="info-text">${faculty}</div></div>
        `;
        
        if(motivation !== '-') {
            cardHTML += `<div class="info-block"><div class="info-label">MOTIVATION</div><div class="info-text" style="font-size:0.9rem; font-style:italic;">"${motivation}"</div></div>`;
        }

        cardHTML += `
                </div>
                <div class="card-footer">
                    <a href="${waLink}" target="_blank" class="wa-btn">💬 WHATSAPP</a>
                    <select onchange="updateStatus(this, ${rowIndex})" style="flex:1; border-color:var(--purple);">
                        <option value="Applied" ${status === 'Applied' ? 'selected' : ''}>Applied</option>
                        <option value="Contacted" ${status === 'Contacted' ? 'selected' : ''}>Contacted</option>
                        <option value="Accepted" ${status === 'Accepted' ? 'selected' : ''}>Accepted</option>
                        <option value="Rejected" ${status === 'Rejected' ? 'selected' : ''}>Rejected</option>
                    </select>
                </div>
            </div>
        `;
        container.innerHTML += cardHTML;
    });
}

function updateStatus(selectEl, rowIndex) {
    const newStatus = selectEl.value;
    selectEl.style.opacity = '0.3';
    
    const payload = { action: 'update_status', row: rowIndex, status: newStatus };
    
    fetch(activeApi, { method: 'POST', mode: 'no-cors', headers: {'Content-Type': 'text/plain'}, body: JSON.stringify(payload) })
    .then(() => {
        selectEl.style.opacity = '1';
        
        // تحديث الداتا المحفوظة عشان لما يغير الفلتر تضل الداتا صح
        let rowToUpdate = currentTaskRows.find(r => r._rowIndex === rowIndex);
        if(rowToUpdate) rowToUpdate['Status'] = newStatus;

        // تحديث لون اللمبة والنص فورياً جوا الكرت الحالي
        const dot = document.getElementById(`dot-${rowIndex}`);
        const text = document.getElementById(`text-${rowIndex}`);
        if(dot && text) {
            dot.className = `status-dot ${newStatus}`;
            text.innerText = newStatus.toUpperCase();
        }

        // إذا كان الميمبر مفلتر على حالة معينة وغيّر حالة طلب، بنشيله من الشاشة عشان يضل الفلتر صح
        if (currentFilter !== 'All' && currentFilter !== newStatus) {
            setTimeout(() => renderCards(), 500); // تأخير نص ثانية عشان يشوف إنه تغير قبل ما يختفي
        }
    });
}