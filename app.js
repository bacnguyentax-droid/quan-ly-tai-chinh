// State management
let state = {
    transactions: [],
    categories: [],
    settings: {
        currency: 'VND',
        initialBalance: 0
    }
};

// Default Categories
const defaultCategories = [
    // Income Categories
    { id: 'cat-salary', name: 'Lương', type: 'income', color: '#10b981', isDefault: true },
    { id: 'cat-bonus', name: 'Thưởng', type: 'income', color: '#3b82f6', isDefault: true },
    { id: 'cat-investment', name: 'Đầu tư', type: 'income', color: '#06b6d4', isDefault: true },
    { id: 'cat-income-other', name: 'Thu nhập khác', type: 'income', color: '#8b5cf6', isDefault: true },
    
    // Expense Categories
    { id: 'cat-food', name: 'Ăn uống', type: 'expense', color: '#ef4444', isDefault: true },
    { id: 'cat-transport', name: 'Di chuyển', type: 'expense', color: '#f59e0b', isDefault: true },
    { id: 'cat-shopping', name: 'Mua sắm', type: 'expense', color: '#ec4899', isDefault: true },
    { id: 'cat-housing', name: 'Nhà cửa', type: 'expense', color: '#84cc16', isDefault: true },
    { id: 'cat-education', name: 'Học tập', type: 'expense', color: '#3b82f6', isDefault: true },
    { id: 'cat-entertainment', name: 'Giải trí', type: 'expense', color: '#a855f7', isDefault: true },
    { id: 'cat-expense-other', name: 'Chi tiêu khác', type: 'expense', color: '#94a3b8', isDefault: true }
];

// Formatting helper for currencies
function formatCurrency(amount) {
    const currency = state.settings.currency || 'VND';
    if (currency === 'VND') {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
    } else if (currency === 'USD') {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    } else {
        return new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(amount);
    }
}

// Show alert popup toast
function showAlert(message, type = 'success') {
    const alertBox = document.getElementById('alert-popup');
    const alertMsg = document.getElementById('alert-message');
    const alertIcon = document.getElementById('alert-icon');
    
    alertMsg.textContent = message;
    alertBox.className = `alert-popup active ${type}`;
    
    // Update Lucide icon
    let iconName = 'check-circle';
    if (type === 'error') iconName = 'alert-circle';
    if (type === 'info') iconName = 'info';
    
    alertIcon.setAttribute('data-lucide', iconName);
    lucide.createIcons();
    
    setTimeout(() => {
        alertBox.classList.remove('active');
    }, 3000);
}

// LocalStorage helpers
function loadState() {
    const saved = localStorage.getItem('financetracker_state');
    if (saved) {
        try {
            state = JSON.parse(saved);
            // Ensure settings and arrays exist
            if (!state.transactions) state.transactions = [];
            if (!state.categories || state.categories.length === 0) {
                state.categories = [...defaultCategories];
            }
            if (!state.settings) {
                state.settings = { currency: 'VND', initialBalance: 0 };
            }
        } catch (e) {
            console.error('Lỗi phân tích dữ liệu cũ, khôi phục mặc định.', e);
            resetToDefault();
        }
    } else {
        resetToDefault();
    }
}

function saveState() {
    localStorage.setItem('financetracker_state', JSON.stringify(state));
}

function resetToDefault() {
    state = {
        transactions: [],
        categories: [...defaultCategories],
        settings: {
            currency: 'VND',
            initialBalance: 0
        }
    };
    saveState();
}

// App Initialization
document.addEventListener('DOMContentLoaded', () => {
    loadState();
    initApp();
    lucide.createIcons();
});

// App controller logic
let cashflowChart = null;
let expensePieChart = null;

function initApp() {
    // Setup Tab Navigation
    setupTabs();
    
    // Setup Action Listeners
    setupEventListeners();
    
    // Populate dropdowns & categories
    renderCategoryOptions();
    renderCategoriesGrid();
    
    // Process core data & charts
    updateDashboard();
    
    // Render general settings input defaults
    document.getElementById('setting-currency').value = state.settings.currency;
    document.getElementById('setting-initial-balance').value = state.settings.initialBalance;
}

// Tab navigation system
function setupTabs() {
    const menuItems = document.querySelectorAll('.menu-item');
    const tabs = document.querySelectorAll('.tab-content');
    const pageTitle = document.getElementById('current-page-title');
    const sidebar = document.getElementById('sidebar');

    menuItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const targetTab = item.getAttribute('data-tab');
            
            // Remove active classes
            menuItems.forEach(mi => mi.classList.remove('active'));
            tabs.forEach(tab => tab.classList.remove('active'));
            
            // Add active classes
            item.classList.add('active');
            const targetEl = document.getElementById(`${targetTab}-tab`);
            if (targetEl) targetEl.classList.add('active');
            
            // Set header title
            let titleText = 'Tổng quan';
            if (targetTab === 'transactions') titleText = 'Quản lý giao dịch';
            if (targetTab === 'debts') titleText = 'Quản lý Nợ & Cho vay';
            if (targetTab === 'categories') titleText = 'Danh mục tài chính';
            if (targetTab === 'settings') titleText = 'Cấu hình hệ thống';
            pageTitle.textContent = titleText;
            
            // Auto close sidebar on mobile
            if (window.innerWidth <= 768) {
                sidebar.classList.remove('active');
            }
            
            // Special tabs rendering/refresh
            if (targetTab === 'dashboard') {
                updateDashboard();
            } else if (targetTab === 'transactions') {
                renderTransactionsList();
            } else if (targetTab === 'debts') {
                renderDebtsAndLoans();
            } else if (targetTab === 'categories') {
                renderCategoriesGrid();
            }
        });
    });

    // Mobile nav toggle
    const toggleBtn = document.getElementById('sidebar-toggle');
    toggleBtn.addEventListener('click', () => {
        sidebar.classList.toggle('active');
    });

    // Handle clicking outside sidebar to close on mobile
    document.addEventListener('click', (e) => {
        if (window.innerWidth <= 768 && 
            !sidebar.contains(e.target) && 
            e.target !== toggleBtn && 
            !toggleBtn.contains(e.target)) {
            sidebar.classList.remove('active');
        }
    });

    // "View all" shortcut
    document.getElementById('view-all-tx-link').addEventListener('click', () => {
        const txMenuItem = document.querySelector('.menu-item[data-tab="transactions"]');
        if (txMenuItem) txMenuItem.click();
    });
}

// Events configurations
function setupEventListeners() {
    // Currency indicators label update
    const updateCurrencyLabels = () => {
        const curr = state.settings.currency || 'VND';
        const symbol = curr === 'VND' ? 'đ' : curr === 'USD' ? '$' : '€';
        document.querySelectorAll('.currency-label').forEach(el => el.textContent = symbol);
    };
    updateCurrencyLabels();

    // Transaction Modals Open/Close
    const txModal = document.getElementById('tx-modal');
    const quickAddBtn = document.getElementById('quick-add-btn');
    const txModalClose = document.getElementById('tx-modal-close');
    const txModalCancel = document.getElementById('tx-modal-cancel');
    
    const openTxModal = (mode = 'add', txData = null) => {
        const form = document.getElementById('tx-form');
        form.reset();
        document.getElementById('tx-id').value = '';
        
        // Reset type segmented state
        document.querySelectorAll('#tx-modal .btn-segment').forEach(btn => btn.classList.remove('active'));
        
        // Default today date
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('tx-date').value = today;
        
        if (mode === 'add') {
            document.getElementById('tx-modal-title').textContent = 'Ghi chép giao dịch mới';
            const defaultTypeBtn = document.querySelector('#tx-modal .btn-segment[data-type="expense"]');
            defaultTypeBtn.classList.add('active');
            toggleTxFormFields('expense');
        } else if (mode === 'edit' && txData) {
            document.getElementById('tx-modal-title').textContent = 'Chỉnh sửa giao dịch';
            document.getElementById('tx-id').value = txData.id;
            document.getElementById('tx-amount').value = txData.amount;
            document.getElementById('tx-date').value = txData.date;
            document.getElementById('tx-notes').value = txData.notes || '';
            
            const activeBtn = document.querySelector(`#tx-modal .btn-segment[data-type="${txData.type}"]`);
            if (activeBtn) activeBtn.classList.add('active');
            toggleTxFormFields(txData.type);
            
            if (txData.type === 'income' || txData.type === 'expense') {
                document.getElementById('tx-category').value = txData.category || '';
            } else {
                document.getElementById('tx-person').value = txData.person || '';
                document.getElementById('tx-duedate').value = txData.dueDate || '';
            }
        }
        
        txModal.classList.add('active');
    };
    
    quickAddBtn.addEventListener('click', () => openTxModal('add'));
    txModalClose.addEventListener('click', () => txModal.classList.remove('active'));
    txModalCancel.addEventListener('click', () => txModal.classList.remove('active'));
    
    // Segmented button toggles
    const segmentBtns = document.querySelectorAll('#tx-modal .btn-segment');
    segmentBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            segmentBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            toggleTxFormFields(btn.getAttribute('data-type'));
        });
    });

    // Transaction form submission
    document.getElementById('tx-form').addEventListener('submit', (e) => {
        e.preventDefault();
        saveTransaction();
    });

    // Category Modal Open/Close
    const catModal = document.getElementById('category-modal');
    const addCatBtn = document.getElementById('add-category-btn');
    const catModalClose = document.getElementById('category-modal-close');
    const catModalCancel = document.getElementById('category-modal-cancel');
    
    addCatBtn.addEventListener('click', () => {
        document.getElementById('category-form').reset();
        document.getElementById('category-id').value = '';
        document.getElementById('category-modal-title').textContent = 'Thêm danh mục mới';
        
        // Reset color dots select
        document.querySelectorAll('#category-colors .color-dot').forEach(d => d.classList.remove('selected'));
        document.querySelector('#category-colors .color-dot').classList.add('selected');
        
        catModal.classList.add('active');
    });
    
    catModalClose.addEventListener('click', () => catModal.classList.remove('active'));
    catModalCancel.addEventListener('click', () => catModal.classList.remove('active'));

    // Category Color Dot Pickers
    document.querySelectorAll('#category-colors .color-dot').forEach(dot => {
        dot.addEventListener('click', () => {
            document.querySelectorAll('#category-colors .color-dot').forEach(d => d.classList.remove('selected'));
            dot.classList.add('selected');
        });
    });

    // Category form submission
    document.getElementById('category-form').addEventListener('submit', (e) => {
        e.preventDefault();
        saveCategory();
    });

    // Payment Modal Cancel
    document.getElementById('payment-modal-close').addEventListener('click', () => {
        document.getElementById('payment-modal').classList.remove('active');
    });
    document.getElementById('payment-modal-cancel').addEventListener('click', () => {
        document.getElementById('payment-modal').classList.remove('active');
    });

    // Payment Form Submit
    document.getElementById('payment-form').addEventListener('submit', (e) => {
        e.preventDefault();
        savePayment();
    });

    // Save Settings
    document.getElementById('save-settings-btn').addEventListener('click', () => {
        const currency = document.getElementById('setting-currency').value;
        const initial = parseFloat(document.getElementById('setting-initial-balance').value) || 0;
        
        state.settings.currency = currency;
        state.settings.initialBalance = initial;
        
        saveState();
        updateCurrencyLabels();
        updateDashboard();
        showAlert('Cập nhật cấu hình thành công!');
    });

    // Export Data JSON
    document.getElementById('export-data-btn').addEventListener('click', () => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `financetracker_backup_${new Date().toISOString().split('T')[0]}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
        showAlert('Đã xuất file sao lưu dữ liệu!');
    });

    // Import Data JSON
    document.getElementById('import-data-file').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const parsed = JSON.parse(event.target.result);
                if (parsed.transactions && parsed.categories && parsed.settings) {
                    state = parsed;
                    saveState();
                    updateCurrencyLabels();
                    updateDashboard();
                    renderCategoryOptions();
                    renderCategoriesGrid();
                    showAlert('Khôi phục dữ liệu thành công!');
                } else {
                    showAlert('File dữ liệu không đúng định dạng FinanceTracker!', 'error');
                }
            } catch (err) {
                showAlert('Không thể đọc file. Lỗi định dạng JSON!', 'error');
            }
        };
        reader.readAsText(file);
        e.target.value = ''; // Reset file input
    });

    // Clear All Data
    document.getElementById('clear-all-data-btn').addEventListener('click', () => {
        if (confirm('BẠN CÓ CHẮC CHẮN MUỐN XÓA TOÀN BỘ DỮ LIỆU? Hành động này sẽ đưa ứng dụng về trạng thái ban đầu và không thể hoàn tác.')) {
            resetToDefault();
            updateCurrencyLabels();
            updateDashboard();
            renderCategoryOptions();
            renderCategoriesGrid();
            showAlert('Đã xóa toàn bộ dữ liệu hệ thống!', 'info');
        }
    });

    // Filter Listeners in Transactions tab
    document.getElementById('search-tx').addEventListener('input', renderTransactionsList);
    document.getElementById('filter-type').addEventListener('change', renderTransactionsList);
    document.getElementById('filter-category').addEventListener('change', renderTransactionsList);
    document.getElementById('filter-date').addEventListener('change', renderTransactionsList);

    // Make functions globally available for inline event handlers
    window.openAddDebtModal = (defaultType) => {
        openTxModal('add');
        document.querySelectorAll('#tx-modal .btn-segment').forEach(b => b.classList.remove('active'));
        const targetBtn = document.querySelector(`#tx-modal .btn-segment[data-type="${defaultType}"]`);
        if (targetBtn) targetBtn.classList.add('active');
        toggleTxFormFields(defaultType);
    };

    window.editTransaction = (id) => {
        const tx = state.transactions.find(t => t.id === id);
        if (tx) openTxModal('edit', tx);
    };

    window.deleteTransaction = (id) => {
        if (confirm('Bạn chắc chắn muốn xóa giao dịch này chứ?')) {
            state.transactions = state.transactions.filter(t => t.id !== id);
            saveState();
            
            // Refresh wherever we are
            const activeTab = document.querySelector('.menu-item.active').getAttribute('data-tab');
            if (activeTab === 'dashboard') updateDashboard();
            else if (activeTab === 'transactions') renderTransactionsList();
            else if (activeTab === 'debts') renderDebtsAndLoans();
            
            showAlert('Đã xóa giao dịch thành công!', 'info');
        }
    };

    window.openPaymentModal = (parentId) => {
        const tx = state.transactions.find(t => t.id === parentId);
        if (!tx) return;
        
        const totalPaid = (tx.payments || []).reduce((sum, p) => sum + p.amount, 0);
        const remaining = tx.amount - totalPaid;
        
        document.getElementById('payment-form').reset();
        document.getElementById('payment-parent-id').value = parentId;
        document.getElementById('payment-info-text').innerHTML = `Đang xử lý thanh toán cho khoản ${tx.type === 'debt' ? 'Ghi nợ' : 'Cho vay'}: <strong>${tx.person}</strong> (${tx.notes || 'Không ghi chú'})`;
        document.getElementById('payment-remaining-text').textContent = formatCurrency(remaining);
        document.getElementById('payment-amount').value = remaining;
        document.getElementById('payment-amount').max = remaining;
        
        // Payment date today default
        document.getElementById('payment-date').value = new Date().toISOString().split('T')[0];
        
        // Pay all action btn setup
        document.getElementById('btn-pay-all').onclick = () => {
            document.getElementById('payment-amount').value = remaining;
        };

        document.getElementById('payment-modal').classList.add('active');
    };

    window.deleteCategory = (catId) => {
        const cat = state.categories.find(c => c.id === catId);
        if (!cat) return;
        if (cat.isDefault) {
            showAlert('Không thể xóa danh mục mặc định!', 'error');
            return;
        }
        
        // Check if there are transactions using this category
        const inUse = state.transactions.some(t => t.category === cat.name);
        if (inUse) {
            showAlert('Danh mục đang được sử dụng trong giao dịch, không thể xóa!', 'error');
            return;
        }

        if (confirm(`Bạn chắc chắn muốn xóa danh mục "${cat.name}" chứ?`)) {
            state.categories = state.categories.filter(c => c.id !== catId);
            saveState();
            renderCategoriesGrid();
            renderCategoryOptions();
            showAlert('Đã xóa danh mục thành công!', 'info');
        }
    };
}

// Adjust form inputs based on transaction type selection
function toggleTxFormFields(type) {
    const groupCategory = document.getElementById('group-tx-category');
    const groupPerson = document.getElementById('group-tx-person');
    const groupDueDate = document.getElementById('group-tx-duedate');
    const labelPerson = document.getElementById('label-tx-person');
    
    if (type === 'income' || type === 'expense') {
        groupCategory.style.display = 'block';
        groupPerson.style.display = 'none';
        groupDueDate.style.display = 'none';
        
        // Filter categories depending on income/expense
        renderCategoryOptions(type);
    } else {
        groupCategory.style.display = 'none';
        groupPerson.style.display = 'block';
        groupDueDate.style.display = 'block';
        
        if (type === 'debt') {
            labelPerson.textContent = 'Chủ nợ (Người cho bạn vay) *';
        } else {
            labelPerson.textContent = 'Người vay (Người bạn cho vay) *';
        }
    }
}

// Populate categories options dropdown in transaction forms
function renderCategoryOptions(type = 'expense') {
    const select = document.getElementById('tx-category');
    const filterSelect = document.getElementById('filter-category');
    
    // Save current values to restore if possible
    const currentVal = select.value;
    const currentFilterVal = filterSelect.value;
    
    select.innerHTML = '';
    filterSelect.innerHTML = '<option value="all">Tất cả danh mục</option>';
    
    // Filtered categories list
    const filtered = state.categories.filter(c => c.type === type);
    filtered.forEach(c => {
        const option = document.createElement('option');
        option.value = c.name;
        option.textContent = c.name;
        select.appendChild(option);
    });
    
    // Fill all categories in filter bar select dropdown
    state.categories.forEach(c => {
        const option = document.createElement('option');
        option.value = c.name;
        option.textContent = `${c.name} (${c.type === 'income' ? 'Thu' : 'Chi'})`;
        filterSelect.appendChild(option);
    });
    
    // Try to restore previous selections
    if (currentVal) select.value = currentVal;
    if (currentFilterVal) filterSelect.value = currentFilterVal;
}

// Render financial categories management grid
function renderCategoriesGrid() {
    const grid = document.getElementById('categories-grid-container');
    grid.innerHTML = '';
    
    state.categories.forEach(c => {
        // Count transactions under this category
        const count = state.transactions.filter(t => t.category === c.name).length;
        
        const card = document.createElement('div');
        card.className = 'category-card';
        card.innerHTML = `
            <div class="category-label">
                <div class="category-color-badge" style="background-color: ${c.color};"></div>
                <div>
                    <div class="category-name">${c.name}</div>
                    <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 2px;">
                        ${count} giao dịch
                    </div>
                </div>
            </div>
            <div style="display: flex; align-items: center; gap: 12px;">
                <span class="category-type-tag ${c.type}">${c.type === 'income' ? 'Thu nhập' : 'Chi tiêu'}</span>
                ${c.isDefault ? '' : `
                    <button class="icon-btn delete-btn" onclick="deleteCategory('${c.id}')" title="Xóa danh mục">
                        <i data-lucide="trash-2" style="width: 16px; height: 16px;"></i>
                    </button>
                `}
            </div>
        `;
        grid.appendChild(card);
    });
    
    lucide.createIcons();
}

// Add or edit a category
function saveCategory() {
    const id = document.getElementById('category-id').value;
    const name = document.getElementById('category-name-input').value.trim();
    const type = document.getElementById('category-type-input').value;
    
    // Get selected color dot
    const selectedColorDot = document.querySelector('#category-colors .color-dot.selected');
    const color = selectedColorDot ? selectedColorDot.getAttribute('data-color') : '#6366f1';
    
    // Check uniqueness of category name
    const exists = state.categories.some(c => c.name.toLowerCase() === name.toLowerCase() && c.id !== id);
    if (exists) {
        showAlert('Tên danh mục này đã tồn tại!', 'error');
        return;
    }
    
    if (!id) {
        // Add new category
        const newCat = {
            id: 'cat-' + Date.now(),
            name,
            type,
            color,
            isDefault: false
        };
        state.categories.push(newCat);
        showAlert('Thêm danh mục mới thành công!');
    }
    
    saveState();
    renderCategoriesGrid();
    renderCategoryOptions();
    document.getElementById('category-modal').classList.remove('active');
}

// Add or edit transactions
function saveTransaction() {
    const id = document.getElementById('tx-id').value;
    const type = document.querySelector('#tx-modal .btn-segment.active').getAttribute('data-type');
    const amount = parseFloat(document.getElementById('tx-amount').value);
    const date = document.getElementById('tx-date').value;
    const notes = document.getElementById('tx-notes').value.trim();
    
    if (isNaN(amount) || amount <= 0) {
        showAlert('Vui lòng nhập số tiền lớn hơn 0!', 'error');
        return;
    }
    
    let transactionData = {
        id: id || 'tx-' + Date.now(),
        type,
        amount,
        date,
        notes,
        payments: []
    };
    
    if (type === 'income' || type === 'expense') {
        const category = document.getElementById('tx-category').value;
        if (!category) {
            showAlert('Vui lòng chọn danh mục giao dịch!', 'error');
            return;
        }
        transactionData.category = category;
    } else {
        const person = document.getElementById('tx-person').value.trim();
        const dueDate = document.getElementById('tx-duedate').value;
        
        if (!person) {
            showAlert('Vui lòng điền tên người liên quan!', 'error');
            return;
        }
        transactionData.person = person;
        transactionData.dueDate = dueDate || null;
        
        // Preserve existing payments if editing an existing debt/loan
        if (id) {
            const oldTx = state.transactions.find(t => t.id === id);
            if (oldTx) {
                transactionData.payments = oldTx.payments || [];
                // Check if completed status matches
                const totalPaid = transactionData.payments.reduce((sum, p) => sum + p.amount, 0);
                transactionData.completed = totalPaid >= amount;
            }
        } else {
            transactionData.completed = false;
        }
    }
    
    if (!id) {
        // Create new transaction
        state.transactions.push(transactionData);
        showAlert('Đã lưu chép giao dịch mới!');
    } else {
        // Edit transaction details
        const idx = state.transactions.findIndex(t => t.id === id);
        if (idx !== -1) {
            state.transactions[idx] = transactionData;
            showAlert('Cập nhật giao dịch thành công!');
        }
    }
    
    saveState();
    
    // Refresh GUI states
    const activeTab = document.querySelector('.menu-item.active').getAttribute('data-tab');
    if (activeTab === 'dashboard') updateDashboard();
    else if (activeTab === 'transactions') renderTransactionsList();
    else if (activeTab === 'debts') renderDebtsAndLoans();
    
    document.getElementById('tx-modal').classList.remove('active');
}

// Log repayment for debt/loan
function savePayment() {
    const parentId = document.getElementById('payment-parent-id').value;
    const amount = parseFloat(document.getElementById('payment-amount').value);
    const date = document.getElementById('payment-date').value;
    const notes = document.getElementById('payment-notes').value.trim();
    
    if (isNaN(amount) || amount <= 0) {
        showAlert('Vui lòng nhập số tiền thanh toán hợp lệ!', 'error');
        return;
    }
    
    const txIndex = state.transactions.findIndex(t => t.id === parentId);
    if (txIndex === -1) return;
    
    const tx = state.transactions[txIndex];
    if (!tx.payments) tx.payments = [];
    
    const totalPaid = tx.payments.reduce((sum, p) => sum + p.amount, 0);
    const remaining = tx.amount - totalPaid;
    
    if (amount > remaining) {
        showAlert('Số tiền thanh toán vượt quá khoản nợ còn lại!', 'error');
        return;
    }
    
    const newPayment = {
        id: 'pm-' + Date.now(),
        amount,
        date,
        notes: notes || (tx.type === 'debt' ? 'Thanh toán khoản nợ' : 'Thu hồi nợ vay')
    };
    
    tx.payments.push(newPayment);
    
    // Check if fully paid
    const newTotalPaid = tx.payments.reduce((sum, p) => sum + p.amount, 0);
    if (newTotalPaid >= tx.amount) {
        tx.completed = true;
    }
    
    saveState();
    renderDebtsAndLoans();
    showAlert('Đã ghi nhận thanh toán thành công!');
    
    document.getElementById('payment-modal').classList.remove('active');
}

// Calculations for aggregated financial states
function getFinancialStats() {
    const initial = state.settings.initialBalance || 0;
    
    let totalIncome = 0;
    let totalExpense = 0;
    let debtPrincipal = 0;
    let debtPayments = 0;
    let loanPrincipal = 0;
    let loanPayments = 0;
    
    let monthlyIncome = 0;
    let monthlyExpense = 0;
    
    const today = new Date();
    const thisMonthString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    
    state.transactions.forEach(t => {
        const tMonth = t.date.substring(0, 7); // 'YYYY-MM'
        
        if (t.type === 'income') {
            totalIncome += t.amount;
            if (tMonth === thisMonthString) {
                monthlyIncome += t.amount;
            }
        } else if (t.type === 'expense') {
            totalExpense += t.amount;
            if (tMonth === thisMonthString) {
                monthlyExpense += t.amount;
            }
        } else if (t.type === 'debt') {
            debtPrincipal += t.amount;
            const paid = (t.payments || []).reduce((sum, p) => sum + p.amount, 0);
            debtPayments += paid;
        } else if (t.type === 'loan') {
            loanPrincipal += t.amount;
            const collected = (t.payments || []).reduce((sum, p) => sum + p.amount, 0);
            loanPayments += collected;
        }
    });
    
    // Cash Balance = Initial + Inflows - Outflows
    // Inflows: Income, Debt borrowed, Loan repayments collected
    // Outflows: Expense, Debt repayments paid, Loan given
    const currentBalance = initial + totalIncome - totalExpense + debtPrincipal - debtPayments - loanPrincipal + loanPayments;
    
    const remainingDebt = debtPrincipal - debtPayments;
    const remainingLoan = loanPrincipal - loanPayments;
    
    return {
        balance: currentBalance,
        totalIncome: totalIncome,
        totalExpense: totalExpense,
        monthlyIncome: monthlyIncome,
        monthlyExpense: monthlyExpense,
        remainingDebt: remainingDebt,
        remainingLoan: remainingLoan
    };
}

// Update Stats Cards, Banners, and charts on Dashboard
function updateDashboard() {
    const stats = getFinancialStats();
    
    // Dom update
    document.getElementById('stat-balance').textContent = formatCurrency(stats.balance);
    document.getElementById('stat-income').textContent = formatCurrency(stats.monthlyIncome);
    document.getElementById('stat-expense').textContent = formatCurrency(stats.monthlyExpense);
    document.getElementById('stat-debt').textContent = formatCurrency(stats.remainingDebt);
    document.getElementById('stat-loan').textContent = formatCurrency(stats.remainingLoan);
    
    // Manage overdues warnings
    checkOverdues();
    
    // Render recent transactions list (max 5)
    renderRecentTransactions();
    
    // Render Charts
    renderCashflowChart();
    renderExpensePieChart();
}

// Scans due dates for alerts
function checkOverdues() {
    const today = new Date().toISOString().split('T')[0];
    const banner = document.getElementById('overdue-banner');
    const bannerText = document.getElementById('overdue-banner-text');
    
    let overdueCount = 0;
    
    state.transactions.forEach(t => {
        if ((t.type === 'debt' || t.type === 'loan') && !t.completed && t.dueDate) {
            if (t.dueDate <= today) {
                overdueCount++;
            }
        }
    });
    
    if (overdueCount > 0) {
        bannerText.innerHTML = `Bạn có <strong>${overdueCount} khoản nợ/cho vay</strong> đã quá hạn thanh toán! Vui lòng kiểm tra chi tiết.`;
        banner.style.display = 'flex';
    } else {
        banner.style.display = 'none';
    }
}

// Show list of 5 recent transactions
function renderRecentTransactions() {
    const list = document.getElementById('recent-transactions-list');
    list.innerHTML = '';
    
    // Sort transactions by date descending, then id descending
    const sorted = [...state.transactions].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    const recent = sorted.slice(0, 5);
    
    if (recent.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <i data-lucide="inbox"></i>
                <p>Chưa có giao dịch nào được tạo. Nhấp "Thêm giao dịch" để bắt đầu!</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }
    
    recent.forEach(t => {
        let typeClass = t.type;
        let amountPrefix = '';
        let iconName = 'arrow-right-left';
        
        if (t.type === 'income') {
            amountPrefix = '+';
            iconName = 'trending-up';
        } else if (t.type === 'expense') {
            amountPrefix = '-';
            iconName = 'trending-down';
        } else if (t.type === 'debt') {
            amountPrefix = '+';
            iconName = 'arrow-down-left';
        } else if (t.type === 'loan') {
            amountPrefix = '-';
            iconName = 'arrow-up-right';
        }
        
        const item = document.createElement('div');
        item.className = 'transaction-item';
        item.innerHTML = `
            <div class="tx-info">
                <div class="tx-icon ${t.type}">
                    <i data-lucide="${iconName}"></i>
                </div>
                <div class="tx-details">
                    <div class="tx-title">${t.notes || getFriendlyTitle(t)}</div>
                    <div class="tx-meta">
                        <span>${formatDateDisplay(t.date)}</span>
                        ${t.category ? `<span class="tx-category-badge">${t.category}</span>` : ''}
                        ${t.person ? `<span class="tx-category-badge" style="background: rgba(255,255,255,0.03);">${t.person}</span>` : ''}
                    </div>
                </div>
            </div>
            <div class="tx-amount-section">
                <div class="tx-amount ${t.type}">${amountPrefix}${formatCurrency(t.amount)}</div>
                <div class="tx-actions">
                    <button class="icon-btn" onclick="editTransaction('${t.id}')" title="Chỉnh sửa">
                        <i data-lucide="edit-2" style="width: 14px; height: 14px;"></i>
                    </button>
                    <button class="icon-btn delete-btn" onclick="deleteTransaction('${t.id}')" title="Xóa">
                        <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
                    </button>
                </div>
            </div>
        `;
        list.appendChild(item);
    });
    
    lucide.createIcons();
}

function getFriendlyTitle(t) {
    if (t.type === 'income') return 'Thu nhập';
    if (t.type === 'expense') return 'Chi tiêu';
    if (t.type === 'debt') return `Nợ từ ${t.person}`;
    if (t.type === 'loan') return `Cho ${t.person} vay`;
    return 'Giao dịch';
}

function formatDateDisplay(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

// Render transaction list inside the Transaction Manager tab with filters
function renderTransactionsList() {
    const list = document.getElementById('full-transactions-list');
    list.innerHTML = '';
    
    const searchQuery = document.getElementById('search-tx').value.toLowerCase();
    const typeFilter = document.getElementById('filter-type').value;
    const catFilter = document.getElementById('filter-category').value;
    const dateFilter = document.getElementById('filter-date').value;
    
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    
    // Get start date for week filter
    const getWeekStartDate = () => {
        const d = new Date();
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1); // start on Monday
        return new Date(d.setDate(diff)).toISOString().split('T')[0];
    };
    
    const weekStartStr = getWeekStartDate();
    const thisMonthStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    
    // Get start date for last month
    const getLastMonthStr = () => {
        const d = new Date();
        d.setMonth(d.getMonth() - 1);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    };
    const lastMonthStr = getLastMonthStr();
    
    // Filter logic
    let filtered = state.transactions.filter(t => {
        // Keyword Search
        const notesMatch = (t.notes || '').toLowerCase().includes(searchQuery);
        const personMatch = (t.person || '').toLowerCase().includes(searchQuery);
        const catMatch = (t.category || '').toLowerCase().includes(searchQuery);
        const amountMatch = t.amount.toString().includes(searchQuery);
        
        if (searchQuery && !notesMatch && !personMatch && !catMatch && !amountMatch) {
            return false;
        }
        
        // Type Filter
        if (typeFilter !== 'all' && t.type !== typeFilter) {
            return false;
        }
        
        // Category Filter
        if (catFilter !== 'all' && t.category !== catFilter) {
            return false;
        }
        
        // Date Filter
        if (dateFilter !== 'all') {
            if (dateFilter === 'today' && t.date !== todayStr) return false;
            if (dateFilter === 'this-week' && t.date < weekStartStr) return false;
            if (dateFilter === 'this-month' && t.date.substring(0, 7) !== thisMonthStr) return false;
            if (dateFilter === 'last-month' && t.date.substring(0, 7) !== lastMonthStr) return false;
        }
        
        return true;
    });
    
    // Sort chronological descending
    filtered.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    
    if (filtered.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <i data-lucide="search"></i>
                <p>Không tìm thấy giao dịch nào phù hợp với bộ lọc!</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }
    
    filtered.forEach(t => {
        let amountPrefix = '';
        let iconName = 'arrow-right-left';
        
        if (t.type === 'income') { amountPrefix = '+'; iconName = 'trending-up'; }
        else if (t.type === 'expense') { amountPrefix = '-'; iconName = 'trending-down'; }
        else if (t.type === 'debt') { amountPrefix = '+'; iconName = 'arrow-down-left'; }
        else if (t.type === 'loan') { amountPrefix = '-'; iconName = 'arrow-up-right'; }
        
        const item = document.createElement('div');
        item.className = 'transaction-item';
        item.innerHTML = `
            <div class="tx-info">
                <div class="tx-icon ${t.type}">
                    <i data-lucide="${iconName}"></i>
                </div>
                <div class="tx-details">
                    <div class="tx-title">${t.notes || getFriendlyTitle(t)}</div>
                    <div class="tx-meta">
                        <span>${formatDateDisplay(t.date)}</span>
                        ${t.category ? `<span class="tx-category-badge">${t.category}</span>` : ''}
                        ${t.person ? `<span class="tx-category-badge" style="background: rgba(255,255,255,0.03);">${t.person}</span>` : ''}
                        ${(t.type === 'debt' || t.type === 'loan') && t.completed ? `<span class="tx-category-badge" style="background: rgba(16,185,129,0.1); color: var(--color-income);">Đã tất toán</span>` : ''}
                    </div>
                </div>
            </div>
            <div class="tx-amount-section">
                <div class="tx-amount ${t.type}">${amountPrefix}${formatCurrency(t.amount)}</div>
                <div class="tx-actions">
                    <button class="icon-btn" onclick="editTransaction('${t.id}')" title="Chỉnh sửa">
                        <i data-lucide="edit-2" style="width: 14px; height: 14px;"></i>
                    </button>
                    <button class="icon-btn delete-btn" onclick="deleteTransaction('${t.id}')" title="Xóa">
                        <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
                    </button>
                </div>
            </div>
        `;
        list.appendChild(item);
    });
    
    lucide.createIcons();
}

// Render items in Debts & Loans tab
function renderDebtsAndLoans() {
    const debtContainer = document.getElementById('debt-list-container');
    const loanContainer = document.getElementById('loan-list-container');
    
    debtContainer.innerHTML = '';
    loanContainer.innerHTML = '';
    
    const debts = state.transactions.filter(t => t.type === 'debt');
    const loans = state.transactions.filter(t => t.type === 'loan');
    
    let totalDebtRemaining = 0;
    let totalLoanRemaining = 0;
    
    let activeDebtsCount = 0;
    let activeLoansCount = 0;
    
    // Sort: incomplete/active first, then date descending
    const sortDebtAndLoan = (arr) => {
        return arr.sort((a, b) => {
            if (a.completed !== b.completed) {
                return a.completed ? 1 : -1; // Uncompleted first
            }
            return b.date.localeCompare(a.date);
        });
    };
    
    const sortedDebts = sortDebtAndLoan(debts);
    const sortedLoans = sortDebtAndLoan(loans);
    
    // Helper to generate HTML card for a debt or loan
    const createDebtCard = (tx) => {
        const totalPaid = (tx.payments || []).reduce((sum, p) => sum + p.amount, 0);
        const remaining = tx.amount - totalPaid;
        const progressPercent = Math.min((totalPaid / tx.amount) * 100, 100).toFixed(0);
        
        if (tx.type === 'debt') {
            totalDebtRemaining += remaining;
            if (!tx.completed) activeDebtsCount++;
        } else {
            totalLoanRemaining += remaining;
            if (!tx.completed) activeLoansCount++;
        }
        
        let dueClass = '';
        let dueText = 'Không thời hạn';
        if (tx.dueDate) {
            dueText = `Hạn trả: ${formatDateDisplay(tx.dueDate)}`;
            const today = new Date().toISOString().split('T')[0];
            if (tx.dueDate < today && !tx.completed) {
                dueClass = 'overdue';
                dueText = `Quá hạn: ${formatDateDisplay(tx.dueDate)}`;
            }
        }
        
        const card = document.createElement('div');
        card.className = `debt-item-card ${tx.type === 'debt' ? 'debt-type' : 'loan-type'}`;
        card.innerHTML = `
            <div class="debt-card-header">
                <div>
                    <div class="debt-person">${tx.person}</div>
                    <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 4px;">
                        Ngày ghi: ${formatDateDisplay(tx.date)}
                    </div>
                </div>
                <div class="debt-due ${dueClass}">${dueText}</div>
            </div>
            
            <div class="debt-amount-track">
                <div class="debt-progress-label">
                    <span>Đã thanh toán: ${formatCurrency(totalPaid)} / ${formatCurrency(tx.amount)}</span>
                    <span>${progressPercent}%</span>
                </div>
                <div class="debt-progress-bar-bg">
                    <div class="debt-progress-bar-fill" style="width: ${progressPercent}%;"></div>
                </div>
            </div>
            
            <div class="debt-card-footer">
                <div class="debt-detail-sub">
                    ${tx.completed ? 
                        '<span style="color: var(--color-income); font-weight: 600;">Đã tất toán</span>' : 
                        `Còn lại: <strong style="color: white;">${formatCurrency(remaining)}</strong>`
                    }
                    ${tx.notes ? `<div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 4px;">"${tx.notes}"</div>` : ''}
                </div>
                <div class="debt-actions">
                    ${tx.completed ? '' : `
                        <button class="quick-action-btn" style="padding: 6px 12px; font-size: 0.8rem;" onclick="openPaymentModal('${tx.id}')">
                            <i data-lucide="circle-dollar-sign" style="width: 14px; height: 14px;"></i> Trả/Thu hồi
                        </button>
                    `}
                    <button class="icon-btn" onclick="editTransaction('${tx.id}')" title="Sửa thông tin gốc">
                        <i data-lucide="edit-2" style="width: 14px; height: 14px;"></i>
                    </button>
                    <button class="icon-btn delete-btn" onclick="deleteTransaction('${tx.id}')" title="Xóa">
                        <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
                    </button>
                </div>
            </div>
        `;
        return card;
    };
    
    // Append cards to columns
    if (sortedDebts.length === 0) {
        debtContainer.innerHTML = '<div class="empty-state"><p>Chưa ghi nhận khoản nợ nào.</p></div>';
    } else {
        sortedDebts.forEach(d => debtContainer.appendChild(createDebtCard(d)));
    }
    
    if (sortedLoans.length === 0) {
        loanContainer.innerHTML = '<div class="empty-state"><p>Chưa ghi nhận khoản cho vay nào.</p></div>';
    } else {
        sortedLoans.forEach(l => loanContainer.appendChild(createDebtCard(l)));
    }
    
    // Update Summaries
    document.getElementById('debts-to-pay-sum').textContent = formatCurrency(totalDebtRemaining);
    document.getElementById('debts-count').textContent = `${activeDebtsCount} khoản nợ chưa thanh toán`;
    
    document.getElementById('loans-to-collect-sum').textContent = formatCurrency(totalLoanRemaining);
    document.getElementById('loans-count').textContent = `${activeLoansCount} khoản cho vay chưa tất toán`;
    
    lucide.createIcons();
}

// ----------------------------------------------------
// CHARTS SECTION (Chart.js Integration)
// ----------------------------------------------------

// Render Bar/Line chart for monthly cash flow (last 6 months)
function renderCashflowChart() {
    const ctx = document.getElementById('cashflow-chart').getContext('2d');
    
    // Destroy previous instance if it exists
    if (cashflowChart) {
        cashflowChart.destroy();
    }
    
    // Calculate last 6 months labels
    const labels = [];
    const incomeData = [];
    const expenseData = [];
    
    const today = new Date();
    for (let i = 5; i >= 0; i--) {
        const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
        labels.push(`${d.getMonth() + 1}/${d.getFullYear()}`);
        
        // Month filter string 'YYYY-MM'
        const filterStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        
        // Sum incomes and expenses
        let monthlyInc = 0;
        let monthlyExp = 0;
        
        state.transactions.forEach(t => {
            if (t.date.substring(0, 7) === filterStr) {
                if (t.type === 'income') monthlyInc += t.amount;
                if (t.type === 'expense') monthlyExp += t.amount;
            }
        });
        
        incomeData.push(monthlyInc);
        expenseData.push(monthlyExp);
    }
    
    cashflowChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Thu nhập',
                    data: incomeData,
                    backgroundColor: '#1d70b8',
                    borderRadius: 6,
                    borderWidth: 0,
                    maxBarThickness: 32
                },
                {
                    label: 'Chi tiêu',
                    data: expenseData,
                    backgroundColor: '#d4351c',
                    borderRadius: 6,
                    borderWidth: 0,
                    maxBarThickness: 32
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        color: '#475569',
                        font: { family: 'Inter', weight: '500' },
                        boxWidth: 12,
                        padding: 16
                    }
                },
                tooltip: {
                    padding: 12,
                    bodyFont: { family: 'Inter' },
                    titleFont: { family: 'Inter', weight: '600' }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: '#475569', font: { family: 'Inter' } }
                },
                y: {
                    grid: { color: 'rgba(0, 0, 0, 0.05)' },
                    ticks: { color: '#475569', font: { family: 'Inter' } }
                }
            }
        }
    });
}

// Render Pie chart showing expense category distribution
function renderExpensePieChart() {
    const ctx = document.getElementById('expense-pie-chart').getContext('2d');
    
    if (expensePieChart) {
        expensePieChart.destroy();
    }
    
    // Group expenses of the current month by category
    const categorySums = {};
    const categoryColors = {};
    
    const today = new Date();
    const thisMonthStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    
    state.transactions.forEach(t => {
        if (t.type === 'expense' && t.date.substring(0, 7) === thisMonthStr) {
            const catName = t.category || 'Khác';
            categorySums[catName] = (categorySums[catName] || 0) + t.amount;
            
            // Find category color
            if (!categoryColors[catName]) {
                const catObj = state.categories.find(c => c.name === catName);
                categoryColors[catName] = catObj ? catObj.color : '#94a3b8';
            }
        }
    });
    
    const labels = Object.keys(categorySums);
    const data = Object.values(categorySums);
    const colors = labels.map(l => categoryColors[l]);
    
    if (labels.length === 0) {
        // Empty state for pie chart
        expensePieChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Không có dữ liệu chi tiêu tháng này'],
                datasets: [{
                    data: [1],
                    backgroundColor: ['rgba(0, 0, 0, 0.05)'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: '#475569', font: { family: 'Inter' } }
                    },
                    tooltip: { enabled: false }
                }
            }
        });
        return;
    }
    
    expensePieChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: colors,
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#475569',
                        font: { family: 'Inter', size: 11 },
                        boxWidth: 8,
                        padding: 10
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const val = context.raw;
                            const total = context.dataset.data.reduce((sum, v) => sum + v, 0);
                            const percent = ((val / total) * 100).toFixed(1);
                            return `${context.label}: ${formatCurrency(val)} (${percent}%)`;
                        }
                    }
                }
            },
            cutout: '65%'
        }
    });
}
