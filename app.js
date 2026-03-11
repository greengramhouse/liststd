import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";

// ====== FIREBASE CONFIGURATION ======
// คุณครูสามารถนำ Firebase Config ของโปรเจกต์มาวางแทนที่ค่าเหล่านี้ได้เลยครับ
const firebaseConfig = {
    apiKey: "AIzaSyCoVVEFc1vTU5b5Fx2Jrd1DamYWIIyXPyA",
    authDomain: "studentmanage-c1bf4.firebaseapp.com",
    projectId: "studentmanage-c1bf4",
    storageBucket: "studentmanage-c1bf4.firebasestorage.app",
    messagingSenderId: "753672108518",
    appId: "1:753672108518:web:16560d5582227ba33cfe27"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

// ====== STATE & DOM ======
let studentsData = [];
let filteredData = [];
let isDarkTheme = false;
let currentStatusFilter = 'active';
let currentPage = 1;
const itemsPerPage = 20;

const UI = {
    loginView: document.getElementById('loginView'),
    dashboardView: document.getElementById('dashboardView'),
    btnLogin: document.getElementById('btnLogin'),
    btnLogout: document.getElementById('btnLogout'),
    btnThemeToggle: document.getElementById('btnThemeToggle'),
    themeIcon: document.getElementById('themeIcon'),
    userAvatar: document.getElementById('userAvatar'),
    userNameDisplay: document.getElementById('userNameDisplay'),
    searchInput: document.getElementById('searchInput'),
    statusFilter: document.getElementById('statusFilter'),
    studentTableBody: document.getElementById('studentTableBody'),
    studentCount: document.getElementById('studentCount'),
    tableFooter: document.getElementById('tableFooter'),
    paginationInfo: document.getElementById('paginationInfo'),
    paginationContainer: document.getElementById('paginationContainer'),
    profileModal: document.getElementById('profileModal'),
    profileContent: document.getElementById('profileContent'),

    // Excel Modal
    excelFieldsContainer: document.getElementById('excelFieldsContainer'),
    excelSelectAll: document.getElementById('excelSelectAll'),
    btnGenerateExcel: document.getElementById('btnGenerateExcel'),

    // PDF Modal
    pdfBlankColumns: document.getElementById('pdfBlankColumns'),
    btnGeneratePDF: document.getElementById('btnGeneratePDF'),
};

const FIELD_LABELS = {
    student_id: 'รหัสประจำตัว (ระบบ)',
    class_level: 'ระดับชั้น',
    class_room: 'ห้องเรียน',
    student_number: 'เลขประจำตัว',
    code_citizen: 'เลขประจำตัวประชาชน',
    gender: 'เพศ',
    prefix_name: 'คำนำหน้า',
    first_name: 'ชื่อ',
    last_name: 'นามสกุล',
    birth_date: 'วันเกิด',
    age_years: 'อายุ',
    religion: 'ศาสนา',
    ethnicity: 'เชื้อชาติ',
    guardian_first_name: 'ชื่อผู้ปกครอง',
    guardian_last_name: 'นามสกุลผู้ปกครอง',
    guardian_relation: 'ความสัมพันธ์',
    father_first_name: 'ชื่อบิดา',
    father_last_name: 'นามสกุลบิดา',
    mother_first_name: 'ชื่อมารดา',
    mother_last_name: 'นามสกุลมารดา',
    nationality: 'สัญชาติ',
    status: 'สถานะ',
    note: 'หมายเหตุ'
};

// ====== INIT ======
document.addEventListener('DOMContentLoaded', async () => {
    initTheme();
    setupEventListeners();
});

// ====== AUTHENTICATION ======
UI.btnLogin.addEventListener('click', () => {
    // แจ้งเตือนถ้ายังเป็นค่าเริ่มต้น
    if (firebaseConfig.apiKey === "YOUR_API_KEY") {
        Swal.fire({
            icon: 'warning',
            title: 'ยังไม่ได้ตั้งค่า Firebase',
            text: 'ระบบเข้าสู่ระบบจะไม่ทำงาน กรุณาแก้ไขไฟล์ app.js เพื่อใส่ Firebase Config ของคุณก่อน',
            confirmButtonColor: '#ec4899' // pink_theme-500
        });
        return;
    }

    // Loading State
    Swal.showLoading();

    signInWithPopup(auth, provider)
        .then((result) => {
            Swal.close();
        }).catch((error) => {
            Swal.close();
            Swal.fire('ข้อผิดพลาดในการเข้าสู่ระบบ', error.message, 'error');
        });
});

UI.btnLogout.addEventListener('click', () => {
    Swal.fire({
        title: 'ยืนยันการออกจากระบบ?',
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#ec4899',
        cancelButtonColor: '#94a3b8',
        confirmButtonText: 'ออกจากระบบ',
        cancelButtonText: 'ยกเลิก'
    }).then((result) => {
        if (result.isConfirmed) {
            signOut(auth);
        }
    });
});

onAuthStateChanged(auth, (user) => {
    if (user) {
        // User logged in
        UI.loginView.classList.add('hidden');
        UI.dashboardView.classList.remove('hidden');

        UI.userAvatar.src = user.photoURL || 'https://www.gravatar.com/avatar/?d=mp';
        UI.userAvatar.classList.remove('hidden');
        UI.userNameDisplay.textContent = user.displayName;

        fetchStudents(); // Load data after login
    } else {
        // User logged out
        UI.loginView.classList.remove('hidden');
        UI.dashboardView.classList.add('hidden');
        // Clear data
        studentsData = [];
        filteredData = [];
        UI.studentTableBody.innerHTML = `<tr><td colspan="5" class="px-6 py-12 text-center text-slate-500"><div class="flex flex-col items-center justify-center"><i class="fa-solid fa-spinner fa-spin text-3xl text-pink_theme-500 mb-3"></i><p>กรุณาเข้าสู่ระบบ...</p></div></td></tr>`;
    }
});

// ====== THEME ======
function initTheme() {
    isDarkTheme = localStorage.getItem('theme') === 'dark';
    if (isDarkTheme) {
        document.documentElement.classList.add('dark');
        UI.themeIcon.classList.replace('fa-moon', 'fa-sun');
    }
}

function setupEventListeners() {
    UI.btnThemeToggle.addEventListener('click', () => {
        isDarkTheme = !isDarkTheme;
        if (isDarkTheme) {
            document.documentElement.classList.add('dark');
            UI.themeIcon.classList.replace('fa-moon', 'fa-sun');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            UI.themeIcon.classList.replace('fa-sun', 'fa-moon');
            localStorage.setItem('theme', 'light');
        }
    });
}

// ====== DATA FETCH & RENDER ======
async function fetchStudents() {
    try {
        const response = await fetch('https://apithaigham01.vercel.app/api/student');
        if (!response.ok) throw new Error('Network response was not ok');
        const data = await response.json();

        studentsData = Array.isArray(data) ? data : (data.data || []);

        // เรียงรายชื่อนักเรียนตามรหัสประจำตัวนักเรียน
        studentsData.sort((a, b) => {
            const idA = (a.student_number || a.student_id || '').toString();
            const idB = (b.student_number || b.student_id || '').toString();
            return idA.localeCompare(idB, undefined, { numeric: true });
        });

        applyFilters();

        setupExcelFieldsModal(studentsData.length > 0 ? Object.keys(studentsData[0]) : []);

    } catch (err) {
        console.error(err);
        Swal.fire({
            title: 'เกิดข้อผิดพลาด',
            text: 'ไม่สามารถโหลดข้อมูลนักเรียนจากระบบได้',
            icon: 'error',
            confirmButtonColor: '#ec4899'
        });
        UI.studentTableBody.innerHTML = `<tr><td colspan="5" class="text-center py-8 text-red-500">โหลดข้อมูลล้มเหลว</td></tr>`;
    }
}

function renderTable() {
    UI.studentCount.textContent = `จำนวน ${filteredData.length} คน`;

    if (filteredData.length === 0) {
        UI.studentTableBody.innerHTML = `<tr><td colspan="5" class="text-center py-8 text-slate-500">ไม่พบข้อมูลที่ค้นหา</td></tr>`;
        if (UI.tableFooter) UI.tableFooter.classList.add('hidden');
        return;
    }

    const totalPages = Math.ceil(filteredData.length / itemsPerPage);
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedData = filteredData.slice(startIndex, endIndex);

    UI.studentTableBody.innerHTML = paginatedData.map((student, index) => {
        const actualIndex = startIndex + index + 1;
        const originalIndex = studentsData.indexOf(student);
        const fullName = `${student.prefix_name || ''}${student.first_name || ''} ${student.last_name || ''}`;
        const classInfo = `${student.class_level || '-'}/${student.class_room || '-'}`;
        const isStudying = student.status === 'กำลังศึกษา' || student.status === 'ปกติ' || student.status === '1';
        let statusClass = 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700';

        if (isStudying) {
            statusClass = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800';
        } else if (student.status === 'ย้ายโรงเรียน') {
            statusClass = 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800';
        } else if (student.status) {
            statusClass = 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800';
        }

        return `
            <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors cursor-pointer group relative" onclick="openStudentProfile(${originalIndex})" title="คลิกเพื่อดูข้อมูลนักเรียนทั้งหมด">
                <td class="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400 font-medium">${actualIndex}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-pink_theme-700 dark:text-pink_theme-300">${student.student_number || student.student_id || '-'}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-slate-700 dark:text-slate-200">
                    <div class="flex items-center gap-3">
                        <div class="w-8 h-8 rounded-full bg-gradient-to-tr from-pink_theme-200 to-pink_theme-300 dark:from-pink_theme-700 dark:to-pink_theme-800 flex items-center justify-center text-pink_theme-800 dark:text-pink_theme-100 font-bold text-xs shadow-sm">
                            ${student.first_name ? student.first_name.charAt(0) : '?'}
                        </div>
                        <span class="font-medium">${fullName}</span>
                    </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-slate-600 dark:text-slate-300">${classInfo}</td>
                <td class="px-6 py-4 whitespace-nowrap relative">
                    <div class="flex items-center justify-between">
                        <span class="px-2.5 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${statusClass}">
                            ${student.status || 'ไม่มีข้อมูล'}
                        </span>
                        <div class="opacity-0 group-hover:opacity-100 transition-opacity duration-200 ml-4 hidden sm:flex items-center text-pink_theme-500 text-xs gap-1.5">
                            <i class="fa-solid fa-up-right-from-square"></i>ดูประวัติ
                        </div>
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    renderPagination(totalPages, startIndex + 1, Math.min(endIndex, filteredData.length), filteredData.length);
}

function renderPagination(totalPages, startPos, endPos, totalItems) {
    if (totalPages <= 1) {
        if (UI.tableFooter) UI.tableFooter.classList.add('hidden');
        return;
    }

    if (UI.tableFooter) UI.tableFooter.classList.remove('hidden');
    if (UI.paginationInfo) UI.paginationInfo.textContent = `แสดง ${startPos} ถึง ${endPos} จาก ${totalItems}`;

    let html = '';

    html += `<button onclick="changePage(${currentPage - 1})" class="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed" ${currentPage === 1 ? 'disabled' : ''}><i class="fa-solid fa-chevron-left"></i></button>`;

    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(totalPages, currentPage + 2);

    if (startPage > 1) {
        html += `<button onclick="changePage(1)" class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">1</button>`;
        if (startPage > 2) html += `<span class="px-2 text-slate-400">...</span>`;
    }

    for (let i = startPage; i <= endPage; i++) {
        if (i === currentPage) {
            html += `<button class="px-3 py-1.5 rounded-lg bg-pink_theme-500 text-white font-medium border border-pink_theme-500 shadow-sm">${i}</button>`;
        } else {
            html += `<button onclick="changePage(${i})" class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">${i}</button>`;
        }
    }

    if (endPage < totalPages) {
        if (endPage < totalPages - 1) html += `<span class="px-2 text-slate-400">...</span>`;
        html += `<button onclick="changePage(${totalPages})" class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">${totalPages}</button>`;
    }

    html += `<button onclick="changePage(${currentPage + 1})" class="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed" ${currentPage === totalPages ? 'disabled' : ''}><i class="fa-solid fa-chevron-right"></i></button>`;

    if (UI.paginationContainer) UI.paginationContainer.innerHTML = html;
}

window.changePage = function (page) {
    currentPage = page;
    renderTable();
};

window.openStudentProfile = function (index) {
    const student = studentsData[index];
    if (!student) return;

    openModal('profileModal');

    const fullName = `${student.prefix_name || ''}${student.first_name || ''} ${student.last_name || ''}`;
    const initial = student.first_name ? student.first_name.charAt(0) : '?';
    const isStudying = student.status === 'กำลังศึกษา' || student.status === 'ปกติ' || student.status === '1';
    let statusClass = 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';

    if (isStudying) {
        statusClass = 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800';
    } else if (student.status === 'ย้ายโรงเรียน') {
        statusClass = 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800';
    } else if (student.status) {
        statusClass = 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800';
    }

    let html = `
        <div class="flex flex-col sm:flex-row gap-6 items-start mb-6 pb-6 border-b border-slate-200 dark:border-slate-700">
            <div class="w-24 h-24 shrink-0 rounded-full bg-gradient-to-tr from-pink_theme-200 to-pink_theme-400 dark:from-pink_theme-700 dark:to-pink_theme-900 flex items-center justify-center text-pink_theme-800 dark:text-pink_theme-100 font-bold text-4xl shadow-lg border-4 border-white dark:border-slate-800">
                ${initial}
            </div>
            <div>
                <h4 class="text-2xl font-bold text-slate-800 dark:text-white mb-2">${fullName}</h4>
                <div class="flex flex-wrap gap-2 mb-3">
                    <span class="px-3 py-1 text-sm rounded-full border ${statusClass}">${student.status || 'ไม่มีสถานะ'}</span>
                    <span class="px-3 py-1 text-sm rounded-full border bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"><i class="fa-solid fa-id-card mr-1"></i> ${student.student_number || student.student_id || '-'}</span>
                    <span class="px-3 py-1 text-sm rounded-full border bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"><i class="fa-solid fa-chalkboard-user mr-1"></i> ชั้น ${student.class_level || '-'}/${student.class_room || '-'}</span>
                </div>
            </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
    `;

    const skipKeys = ['id', '_id', 'status', 'prefix_name', 'first_name', 'last_name', 'student_number', 'class_level', 'class_room'];
    const fieldsToDisplay = Object.keys(FIELD_LABELS).filter(k => !skipKeys.includes(k));

    fieldsToDisplay.forEach(key => {
        let val = student[key];
        if (val !== undefined && val !== null && val !== '') {
            if (key === 'code_citizen') {
                const strVal = String(val).trim();
                if (strVal.length > 4) {
                    val = 'x'.repeat(strVal.length - 4) + strVal.slice(-4);
                }
            }

            html += `
                <div class="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-700/50">
                    <p class="text-xs text-slate-500 dark:text-slate-400 mb-1">${FIELD_LABELS[key] || key}</p>
                    <p class="text-sm font-medium text-slate-800 dark:text-slate-200">${val}</p>
                </div>
            `;
        }
    });

    html += `</div>`;
    UI.profileContent.innerHTML = html;
}

// ====== FILTER & SEARCH ======
function applyFilters() {
    currentPage = 1;
    const term = UI.searchInput.value.toLowerCase().trim();

    filteredData = studentsData.filter(student => {
        // Status check
        const isStudying = student.status === 'กำลังศึกษา' || student.status === 'ปกติ' || student.status === '1';
        const isMoved = student.status === 'ย้ายโรงเรียน';

        let statusMatch = true;
        if (currentStatusFilter === 'active') {
            statusMatch = isStudying;
        } else if (currentStatusFilter === 'moved') {
            statusMatch = isMoved;
        }

        // Search check
        if (!term) return statusMatch;

        const classInfo = `${student.class_level || '-'}/${student.class_room || '-'}`.toLowerCase();
        const fullName = `${student.prefix_name || ''}${student.first_name || ''} ${student.last_name || ''}`.toLowerCase();
        const fullStr = Object.values(student).map(v => v ? v.toString() : '').join(' ').toLowerCase();

        const searchMatch = fullStr.includes(term) || classInfo.includes(term) || fullName.includes(term);

        return statusMatch && searchMatch;
    });

    renderTable();
}

UI.searchInput.addEventListener('input', applyFilters);

if (UI.statusFilter) {
    UI.statusFilter.addEventListener('change', (e) => {
        currentStatusFilter = e.target.value;
        applyFilters();
    });
}

// ====== EXCEL EXPORT ======
function setupExcelFieldsModal(keys) {
    if (!keys || keys.length === 0) return;

    // Ignore internal keys
    const skipKeys = ['id', '_id'];
    const validKeys = keys.filter(k => !skipKeys.includes(k));

    UI.excelFieldsContainer.innerHTML = validKeys.map(k => {
        const labelText = FIELD_LABELS[k] || k;
        return `
            <label class="flex items-center gap-2 p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer text-sm text-slate-700 dark:text-slate-200 border border-transparent hover:border-slate-200 dark:hover:border-slate-600">
                <input type="checkbox" value="${k}" class="field-checkbox w-4 h-4 text-emerald-600 bg-white border-slate-300 rounded focus:ring-emerald-500 dark:focus:ring-emerald-600 dark:ring-offset-slate-800 focus:ring-2 dark:bg-slate-800 dark:border-slate-600" checked>
                <span class="truncate">${labelText}</span>
            </label>
        `;
    }).join('');

    // Add Event Listeners for new checkboxes
    const checkboxes = document.querySelectorAll('.field-checkbox');
    UI.excelSelectAll.addEventListener('change', (e) => {
        checkboxes.forEach(cb => cb.checked = e.target.checked);
    });

    checkboxes.forEach(cb => {
        cb.addEventListener('change', () => {
            const allChecked = Array.from(checkboxes).every(c => c.checked);
            UI.excelSelectAll.checked = allChecked;
        });
    });
}

UI.btnGenerateExcel.addEventListener('click', () => {
    const checkboxes = document.querySelectorAll('.field-checkbox:checked');
    if (checkboxes.length === 0) {
        Swal.fire({
            title: 'แจ้งเตือน',
            text: 'กรุณาเลือกอย่างน้อย 1 คอลัมน์เพื่อทำการส่งออก',
            icon: 'warning',
            confirmButtonColor: '#ec4899'
        });
        return;
    }

    const selectedKeys = Array.from(checkboxes).map(cb => cb.value);

    // กรองเฉพาะนักเรียนที่กำลังศึกษา (สถานะ 'กำลังศึกษา', 'ปกติ' แบบเดิม)
    const activeStudents = filteredData.filter(s => s.status === 'กำลังศึกษา' || s.status === 'ปกติ' || s.status === '1');

    if (activeStudents.length === 0) {
        Swal.fire({
            title: 'แจ้งเตือน',
            text: 'ไม่มีนักเรียนสถานะ "กำลังศึกษา" สำหรับส่งออกข้อมูล',
            icon: 'warning',
            confirmButtonColor: '#ec4899'
        });
        return;
    }

    const exportData = activeStudents.map(student => {
        const row = {};
        selectedKeys.forEach(k => {
            row[FIELD_LABELS[k] || k] = student[k] || '';
        });
        return row;
    });

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Students");

    XLSX.writeFile(workbook, "Student_List.xlsx");

    // Using global function defined in html
    window.closeModal('excelModal');

    // Success Toast
    Swal.fire({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
        icon: 'success',
        title: 'ส่งออกไฟล์ Excel เรียบร้อยแล้ว'
    });
});

// ====== PDF EXPORT ======

// ====== PDF EXPORT ======

// --- Fonts Setup for PDFMake (Defined once) ---
pdfMake.fonts = {
    THSarabunNew: {
        normal: 'https://guykorat.github.io/font/THSarabunNew.ttf',
        bold: 'https://guykorat.github.io/font/Sarabun-ExtraBold.ttf',
        italics: 'https://guykorat.github.io/font/THSarabunNew.ttf',
        bolditalics: 'https://guykorat.github.io/font/Sarabun-ExtraBold.ttf'
    },
    Charm: {
        normal: 'https://guykorat.github.io/font/Charm-Bold.ttf',
        bold: 'https://guykorat.github.io/font/Charm-Regular.ttf',
    },
    Prompt: {
        normal: 'https://guykorat.github.io/font/Prompt-Regular.ttf',
        bold: 'https://guykorat.github.io/font/Prompt-Bold.ttf',
    },
    Roboto: {
        normal: 'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.1.66/fonts/Roboto/Roboto-Regular.ttf',
        bold: 'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.1.66/fonts/Roboto/Roboto-Medium.ttf',
        italics: 'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.1.66/fonts/Roboto/Roboto-Italic.ttf',
        bolditalics: 'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.1.66/fonts/Roboto/Roboto-MediumItalic.ttf'
    }
};

UI.btnGeneratePDF.addEventListener('click', () => {

    if (filteredData.length === 0) {
        Swal.fire({
            title: 'ข้อผิดพลาด',
            text: 'ไม่มีข้อมูลรายการนักเรียนสำหรับพิมพ์ใบรายชื่อ',
            icon: 'error',
            confirmButtonColor: '#ec4899'
        });
        return;
    }

    // กรองเฉพาะนักเรียนที่กำลังศึกษา (สถานะ 'กำลังศึกษา', 'ปกติ' แบบเดิม)
    const activeStudents = filteredData.filter(s => s.status === 'กำลังศึกษา' || s.status === 'ปกติ' || s.status === '1');
    if (activeStudents.length === 0) {
        Swal.fire({
            title: 'แจ้งเตือน',
            text: 'ไม่มีนักเรียนสถานะ "กำลังศึกษา" ในรายการสำหรับพิมพ์ใบรายชื่อ',
            icon: 'warning',
            confirmButtonColor: '#ec4899'
        });
        return;
    }

    let numBlank = parseInt(UI.pdfBlankColumns.value) || 0;
    // Set a minimum of 2 columns for Mid-term and Final
    if (numBlank < 2) numBlank = 2;

    // Config dynamic columns
    const columnsDef = [
        { text: 'ที่', style: 'tableHeader', alignment: 'center', margin: [0, 2, 0, 2] },
        { text: 'เลขประจำตัว', style: 'tableHeader', alignment: 'center', margin: [0, 2, 0, 2] },
        { text: 'ชื่อ - นามสกุล', style: 'tableHeader', alignment: 'center', margin: [0, 2, 0, 2] }
    ];

    for (let i = 0; i < numBlank; i++) {
        let headerText = '';
        if (i === numBlank - 2) {
            headerText = 'กลางภาค';
        } else if (i === numBlank - 1) {
            headerText = 'ปลายภาค';
        } else {
            headerText = (i + 1).toString();
        }

        columnsDef.push({ text: headerText, style: 'tableHeader', alignment: 'center', margin: [0, 2, 0, 2] });
    }

    // Width map based on content
    // 'auto' for NO, 'auto' for ID, '*' for name
    const widths = [30, 60, 135]; // Fixed widths for first three for consistency
    let blankColWidth = numBlank > 0 ? '*' : 0;
    for (let i = 0; i < numBlank; i++) widths.push(blankColWidth);

    const bodyDatas = [columnsDef];

    activeStudents.forEach((student, index) => {
        const fullName = `${student.prefix_name || ''}${student.first_name || ''} ${student.last_name || ''}`;

        const row = [
            { text: (index + 1).toString(), alignment: 'center', margin: [0, 2, 0, 2] },
            { text: (student.student_number || student.student_id || '-').toString(), alignment: 'center', margin: [0, 2, 0, 2] },
            { text: fullName, margin: [0, 2, 0, 2] }
        ];

        for (let i = 0; i < numBlank; i++) {
            row.push({ text: ' ', margin: [0, 2, 0, 2] });
        }

        bodyDatas.push(row);
    });

    const isLandscape = numBlank > 6;

    const docDefinition = {
        pageOrientation: isLandscape ? 'landscape' : 'portrait',
        pageMargins: [30, 40, 30, 40],
        defaultStyle: {
            font: 'THSarabunNew',
            fontSize: 14
        },
        content: [
            { text: 'ใบรายชื่อ และบันทึกคะแนนนักเรียน', style: 'header', alignment: 'center', margin: [0, 0, 0, 15] },
            {
                table: {
                    headerRows: 1,
                    widths: widths,
                    body: bodyDatas,
                    dontBreakRows: true
                },
                layout: {
                    fillColor: function (rowIndex, node, columnIndex) {
                        return (rowIndex === 0) ? '#e2e8f0' : null; // Header background gray-200
                    },
                    hLineWidth: function (i, node) {
                        return (i === 0 || i === node.table.body.length) ? 1 : 0.5;
                    },
                    vLineWidth: function (i, node) {
                        return (i === 0 || i === node.table.widths.length) ? 1 : 0.5;
                    },
                    hLineColor: function (i, node) {
                        return '#475569'; // slate-600
                    },
                    vLineColor: function (i, node) {
                        return '#475569'; // slate-600
                    }
                }
            }
        ],
        styles: {
            header: {
                fontSize: 18,
                bold: true,
                color: '#334155' // slate-700
            },
            tableHeader: {
                bold: true,
                fontSize: 10,
                color: '#1e293b' // slate-800
            }
        }
    };

    try {
        pdfMake.createPdf(docDefinition).open();
        window.closeModal('pdfModal');

        Swal.fire({
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 3000,
            timerProgressBar: true,
            icon: 'success',
            title: 'เปิดหน้าต่างแสดงไฟล์ PDF แล้ว'
        });
    } catch (err) {
        console.error(err);
        Swal.fire({
            title: 'ข้อผิดพลาด',
            text: 'ไม่สามารถสร้างไฟล์ PDF ได้',
            icon: 'error',
            confirmButtonColor: '#ec4899'
        });
    }
});
