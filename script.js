// ===== APP STATE MANAGEMENT =====
class AppState {
    constructor() {
        this.notes = this.loadFromStorage('notes') || [];
        this.transactions = this.loadFromStorage('transactions') || [];
        this.priorities = this.loadFromStorage('priorities') || [];
        this.categories = this.loadFromStorage('categories') || this.getDefaultCategories();
        this.calculatorHistory = this.loadFromStorage('calculatorHistory') || [];
        this.currentNote = null;
        this.calculator = {
            display: '0',
            firstOperand: null,
            waitingForSecondOperand: false,
            operator: null
        };
    }

    getDefaultCategories() {
        return [
            { id: 1, name: 'Personal', icon: 'fas fa-user', color: '#3b82f6' },
            { id: 2, name: 'Work', icon: 'fas fa-briefcase', color: '#10b981' },
            { id: 3, name: 'Finance', icon: 'fas fa-money-bill', color: '#f59e0b' },
            { id: 4, name: 'Health', icon: 'fas fa-heart', color: '#ef4444' },
            { id: 5, name: 'Education', icon: 'fas fa-graduation-cap', color: '#8b5cf6' }
        ];
    }

    loadFromStorage(key) {
        try {
            return JSON.parse(localStorage.getItem(key)) || null;
        } catch (error) {
            console.error(`Error loading ${key} from storage:`, error);
            return null;
        }
    }

    saveToStorage(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error(`Error saving ${key} to storage:`, error);
            return false;
        }
    }

    updateStorage() {
        this.saveToStorage('notes', this.notes);
        this.saveToStorage('transactions', this.transactions);
        this.saveToStorage('priorities', this.priorities);
        this.saveToStorage('categories', this.categories);
        this.saveToStorage('calculatorHistory', this.calculatorHistory);
    }

    addToCalculatorHistory(expression, result) {
        const historyItem = {
            id: Date.now(),
            expression: expression,
            result: result,
            timestamp: new Date()
        };
        
        this.calculatorHistory.unshift(historyItem);
        
        // Keep only last 50 items
        if (this.calculatorHistory.length > 50) {
            this.calculatorHistory = this.calculatorHistory.slice(0, 50);
        }
        
        this.saveToStorage('calculatorHistory', this.calculatorHistory);
    }

    clearCalculatorHistory() {
        this.calculatorHistory = [];
        this.saveToStorage('calculatorHistory', this.calculatorHistory);
    }
}

// ===== MAIN APP CONTROLLER =====
class ProductivityApp {
    constructor() {
        this.state = new AppState();
        this.currentTab = 'dashboard';
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadAllData();
        this.setupCalculator();
        this.showToast('Aplikasi siap digunakan!', 'success');
    }

    setupEventListeners() {
        // Navigation
        this.setupNavigation();
        
        // Notes
        document.getElementById('addNoteBtn').addEventListener('click', () => this.createNewNote());
        document.getElementById('saveNote').addEventListener('click', () => this.saveNote());
        document.getElementById('deleteNote').addEventListener('click', () => this.deleteNote());
        document.getElementById('noteSearch').addEventListener('input', (e) => this.filterNotes(e.target.value));

        // Calculator
        this.setupCalculatorEvents();

        // Finance
        document.getElementById('addTransactionBtn').addEventListener('click', () => this.showTransactionForm());
        document.getElementById('saveTransaction').addEventListener('click', () => this.saveTransaction());

        // Priorities
        document.getElementById('addTaskBtn').addEventListener('click', () => this.showTaskForm());

        // Categories
        document.getElementById('addCategoryBtn').addEventListener('click', () => this.showCategoryForm());

        // Quick Actions
        document.querySelectorAll('.action-btn').forEach(btn => {
            btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
        });
    }

    setupNavigation() {
        // Tab switching
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.switchTab(link.dataset.tab);
            });
        });

        // Hamburger menu for mobile
        const navToggle = document.getElementById('navToggle');
        const navMenu = document.getElementById('navMenu');

        navToggle.addEventListener('click', () => {
            navMenu.classList.toggle('show');
            navToggle.classList.toggle('active');
        });

        // Close menu when clicking outside on mobile
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.nav') && navMenu.classList.contains('show')) {
                navMenu.classList.remove('show');
                navToggle.classList.remove('active');
            }
        });

        // Close menu when window is resized to desktop
        window.addEventListener('resize', () => {
            if (window.innerWidth > 768) {
                navMenu.classList.remove('show');
                navToggle.classList.remove('active');
            }
        });
    }

    switchTab(tabName) {
        // Update navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.toggle('active', link.dataset.tab === tabName);
        });

        // Update content
        document.querySelectorAll('.tab').forEach(tab => {
            tab.classList.toggle('active', tab.id === tabName);
        });

        this.currentTab = tabName;

        // Close mobile menu when tab is switched
        const navMenu = document.getElementById('navMenu');
        const navToggle = document.getElementById('navToggle');
        navMenu.classList.remove('show');
        navToggle.classList.remove('active');

        // Refresh tab data
        this.updateDashboard();
    }

    loadAllData() {
        this.loadNotes();
        this.loadTransactions();
        this.loadPriorities();
        this.loadCategories();
        this.loadCalculatorHistory();
        this.updateDashboard();
    }

    // ===== DASHBOARD SYSTEM =====
    updateDashboard() {
        document.getElementById('statNotes').textContent = this.state.notes.length;
        document.getElementById('statCalculations').textContent = this.state.calculatorHistory.length;
        document.getElementById('statTasks').textContent = this.state.priorities.length;
        
        const totalBalance = this.state.transactions.reduce((sum, t) => sum + t.amount, 0);
        document.getElementById('statBalance').textContent = `Rp ${totalBalance.toLocaleString('id-ID')}`;
    }

    // ===== NOTES SYSTEM =====
    loadNotes() {
        const notesList = document.getElementById('notesList');
        if (!notesList) return;

        notesList.innerHTML = '';

        if (this.state.notes.length === 0) {
            notesList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-sticky-note"></i>
                    <p>Belum ada catatan</p>
                </div>
            `;
            return;
        }

        this.state.notes.forEach(note => {
            const noteElement = document.createElement('div');
            noteElement.className = `note-item ${this.state.currentNote?.id === note.id ? 'active' : ''}`;
            noteElement.innerHTML = `
                <div class="note-title">${note.title || 'Untitled'}</div>
                <div class="note-preview">${note.content.substring(0, 60)}...</div>
                <div class="note-date">${new Date(note.updatedAt).toLocaleDateString('id-ID')}</div>
            `;
            noteElement.addEventListener('click', () => this.loadNote(note.id));
            notesList.appendChild(noteElement);
        });
    }

    createNewNote() {
        this.state.currentNote = {
            id: Date.now(),
            title: '',
            content: '',
            category: 'personal',
            createdAt: new Date(),
            updatedAt: new Date()
        };

        document.getElementById('noteTitle').value = '';
        document.getElementById('noteContent').value = '';
        document.getElementById('noteCategory').value = 'personal';
        
        setTimeout(() => {
            document.getElementById('noteTitle').focus();
        }, 100);
    }

    loadNote(noteId) {
        const note = this.state.notes.find(n => n.id === noteId);
        if (note) {
            this.state.currentNote = note;
            document.getElementById('noteTitle').value = note.title;
            document.getElementById('noteContent').value = note.content;
            document.getElementById('noteCategory').value = note.category;

            // Update active state in list
            document.querySelectorAll('.note-item').forEach(item => {
                item.classList.remove('active');
            });
            event.target.closest('.note-item').classList.add('active');
        }
    }

    saveNote() {
        const title = document.getElementById('noteTitle').value.trim();
        const content = document.getElementById('noteContent').value.trim();
        const category = document.getElementById('noteCategory').value;

        if (!title && !content) {
            this.showToast('Catatan tidak boleh kosong!', 'error');
            return;
        }

        if (!this.state.currentNote) {
            this.state.currentNote = {
                id: Date.now(),
                createdAt: new Date()
            };
        }

        this.state.currentNote.title = title || 'Untitled';
        this.state.currentNote.content = content;
        this.state.currentNote.category = category;
        this.state.currentNote.updatedAt = new Date();

        // Add to notes if new
        const existingIndex = this.state.notes.findIndex(n => n.id === this.state.currentNote.id);
        if (existingIndex === -1) {
            this.state.notes.unshift(this.state.currentNote);
        } else {
            this.state.notes[existingIndex] = this.state.currentNote;
        }

        this.state.updateStorage();
        this.loadNotes();
        this.showToast('Catatan berhasil disimpan!', 'success');
    }

    deleteNote() {
        if (!this.state.currentNote) {
            this.showToast('Tidak ada catatan yang dipilih!', 'error');
            return;
        }

        if (confirm('Hapus catatan ini?')) {
            this.state.notes = this.state.notes.filter(n => n.id !== this.state.currentNote.id);
            this.state.currentNote = null;
            
            this.state.updateStorage();
            this.loadNotes();
            
            document.getElementById('noteTitle').value = '';
            document.getElementById('noteContent').value = '';
            
            this.showToast('Catatan berhasil dihapus!', 'success');
        }
    }

    filterNotes(searchTerm) {
        const noteItems = document.querySelectorAll('.note-item');
        const searchLower = searchTerm.toLowerCase();
        
        noteItems.forEach(item => {
            const title = item.querySelector('.note-title').textContent.toLowerCase();
            const preview = item.querySelector('.note-preview').textContent.toLowerCase();
            const matches = title.includes(searchLower) || preview.includes(searchLower);
            item.style.display = matches ? 'block' : 'none';
        });
    }

    // ===== CALCULATOR SYSTEM =====
    setupCalculator() {
        this.updateCalculatorDisplay();
    }

    setupCalculatorEvents() {
        // Number buttons
        document.querySelectorAll('.calc-btn[data-number]').forEach(button => {
            button.addEventListener('click', () => {
                this.inputNumber(button.dataset.number);
            });
        });

        // Operator buttons
        document.querySelectorAll('.calc-btn[data-action]').forEach(button => {
            button.addEventListener('click', () => {
                const action = button.dataset.action;
                this.handleCalculatorAction(action);
            });
        });

        // Clear buttons
        document.getElementById('clearCalcBtn').addEventListener('click', () => {
            this.clearCalculator();
        });

        document.getElementById('clearHistoryBtn').addEventListener('click', () => {
            this.clearCalculatorHistory();
        });

        // Keyboard support
        document.addEventListener('keydown', (e) => this.handleCalculatorKeyboard(e));
    }

    inputNumber(number) {
        const { display, waitingForSecondOperand } = this.state.calculator;

        if (waitingForSecondOperand) {
            this.state.calculator.display = number;
            this.state.calculator.waitingForSecondOperand = false;
        } else {
            this.state.calculator.display = display === '0' ? number : display + number;
        }

        this.updateCalculatorDisplay();
    }

    handleCalculatorAction(action) {
        switch (action) {
            case '+':
            case '-':
            case '*':
            case '/':
                this.handleOperator(action);
                break;
            case '=':
                this.calculateResult();
                break;
            case 'clear':
                this.clearCalculator();
                break;
            case 'clear-entry':
                this.clearEntry();
                break;
            case 'backspace':
                this.backspace();
                break;
        }
    }

    handleOperator(nextOperator) {
        const { firstOperand, display, operator } = this.state.calculator;
        const inputValue = parseFloat(display);

        if (operator && this.state.calculator.waitingForSecondOperand) {
            this.state.calculator.operator = nextOperator;
            return;
        }

        if (firstOperand === null && !isNaN(inputValue)) {
            this.state.calculator.firstOperand = inputValue;
        } else if (operator) {
            const result = this.calculate(firstOperand, inputValue, operator);
            this.state.calculator.display = `${parseFloat(result.toFixed(7))}`;
            this.state.calculator.firstOperand = result;
        }

        this.state.calculator.waitingForSecondOperand = true;
        this.state.calculator.operator = nextOperator;
        this.updateCalculatorDisplay();
    }

    calculateResult() {
        const { firstOperand, display, operator } = this.state.calculator;
        const inputValue = parseFloat(display);

        if (operator && firstOperand !== null) {
            const result = this.calculate(firstOperand, inputValue, operator);
            
            // Buat expression yang lengkap
            const operatorSymbol = this.getOperatorSymbol(operator);
            const expression = `${firstOperand} ${operatorSymbol} ${inputValue}`;
            
            this.state.addToCalculatorHistory(expression, result);
            
            this.state.calculator.display = `${parseFloat(result.toFixed(7))}`;
            this.state.calculator.firstOperand = null;
            this.state.calculator.operator = null;
            this.state.calculator.waitingForSecondOperand = false;
            
            this.updateCalculatorDisplay();
            this.loadCalculatorHistory();
            this.updateDashboard();
        }
    }

    calculate(firstOperand, secondOperand, operator) {
        switch (operator) {
            case '+': return firstOperand + secondOperand;
            case '-': return firstOperand - secondOperand;
            case '*': return firstOperand * secondOperand;
            case '/': return secondOperand !== 0 ? firstOperand / secondOperand : 0;
            default: return secondOperand;
        }
    }

    getOperatorSymbol(operator) {
        const symbols = {
            '+': '+',
            '-': '-',
            '*': '×',
            '/': '÷'
        };
        return symbols[operator] || operator;
    }

    clearCalculator() {
        this.state.calculator = {
            display: '0',
            firstOperand: null,
            waitingForSecondOperand: false,
            operator: null
        };
        this.updateCalculatorDisplay();
        this.showToast('Kalkulator direset', 'info');
    }

    clearEntry() {
        this.state.calculator.display = '0';
        this.updateCalculatorDisplay();
    }

    backspace() {
        if (this.state.calculator.display.length > 1) {
            this.state.calculator.display = this.state.calculator.display.slice(0, -1);
        } else {
            this.state.calculator.display = '0';
        }
        this.updateCalculatorDisplay();
    }

    updateCalculatorDisplay() {
        document.getElementById('calcDisplay').value = this.state.calculator.display;
    }

    handleCalculatorKeyboard(event) {
        const { key } = event;
        
        if (/[0-9]/.test(key)) {
            event.preventDefault();
            this.inputNumber(key);
        } else if (['+', '-', '*', '/'].includes(key)) {
            event.preventDefault();
            this.handleOperator(key);
        } else if (key === 'Enter' || key === '=') {
            event.preventDefault();
            this.calculateResult();
        } else if (key === 'Escape') {
            event.preventDefault();
            this.clearCalculator();
        } else if (key === 'Backspace') {
            event.preventDefault();
            this.backspace();
        } else if (key === '.') {
            event.preventDefault();
            this.inputNumber('.');
        }
    }

    loadCalculatorHistory() {
        const historyList = document.getElementById('historyList');
        if (!historyList) return;

        historyList.innerHTML = '';

        if (this.state.calculatorHistory.length === 0) {
            historyList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-history"></i>
                    <p>Belum ada histori perhitungan</p>
                </div>
            `;
            return;
        }

        this.state.calculatorHistory.forEach(item => {
            const historyElement = document.createElement('div');
            historyElement.className = 'history-item';
            historyElement.innerHTML = `
                <div class="history-calculation">
                    <span class="history-expression">${item.expression}</span>
                    <span class="history-equals">=</span>
                    <span class="history-result">${item.result}</span>
                </div>
                <div class="history-time">${this.formatTime(item.timestamp)}</div>
            `;
            historyElement.addEventListener('click', () => {
                this.useHistoryResult(item.result);
            });
            historyList.appendChild(historyElement);
        });
    }

    formatTime(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        
        if (diffMins < 1) return 'Baru saja';
        if (diffMins < 60) return `${diffMins} menit lalu`;
        if (diffHours < 24) return `${diffHours} jam lalu`;
        
        return date.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    useHistoryResult(result) {
        this.state.calculator.display = result.toString();
        this.state.calculator.firstOperand = parseFloat(result);
        this.state.calculator.waitingForSecondOperand = true;
        this.updateCalculatorDisplay();
        this.showToast('Hasil digunakan di kalkulator', 'success');
    }

    clearCalculatorHistory() {
        if (this.state.calculatorHistory.length === 0) {
            this.showToast('Histori sudah kosong', 'info');
            return;
        }

        if (confirm('Hapus semua histori perhitungan?')) {
            this.state.clearCalculatorHistory();
            this.loadCalculatorHistory();
            this.updateDashboard();
            this.showToast('Histori berhasil dihapus', 'success');
        }
    }

    // ===== FINANCE SYSTEM =====
    loadTransactions() {
        const transactionsList = document.getElementById('transactionsList');
        if (!transactionsList) return;

        transactionsList.innerHTML = '';

        if (this.state.transactions.length === 0) {
            transactionsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-receipt"></i>
                    <p>Belum ada transaksi</p>
                </div>
            `;
            return;
        }

        // Sort transactions by date (newest first)
        const sortedTransactions = [...this.state.transactions].sort((a, b) => 
            new Date(b.date) - new Date(a.date)
        );

        sortedTransactions.forEach(transaction => {
            const transactionElement = document.createElement('div');
            transactionElement.className = 'transaction-item';
            transactionElement.innerHTML = `
                <div class="transaction-icon ${transaction.type}">
                    <i class="fas fa-${transaction.type === 'hot' ? 'fire' : 'snowflake'}"></i>
                </div>
                <div class="transaction-info">
                    <div class="transaction-desc">${transaction.description}</div>
                    <div class="transaction-meta">
                        ${this.getCategoryName(transaction.category)} • 
                        ${new Date(transaction.date).toLocaleDateString('id-ID')}
                    </div>
                </div>
                <div class="transaction-amount ${transaction.amount >= 0 ? 'income' : 'expense'}">
                    ${transaction.amount >= 0 ? '+' : ''}Rp ${Math.abs(transaction.amount).toLocaleString('id-ID')}
                </div>
            `;
            transactionsList.appendChild(transactionElement);
        });

        this.updateFinanceSummary();
    }

    getCategoryName(categoryKey) {
        const categories = {
            food: 'Makanan',
            transport: 'Transportasi',
            shopping: 'Belanja',
            bills: 'Tagihan',
            income: 'Pendapatan',
            other: 'Lainnya'
        };
        return categories[categoryKey] || categoryKey;
    }

    showTransactionForm() {
        this.showModal(
            'Tambah Transaksi',
            `
            <form id="transactionForm">
                <div class="form-group">
                    <label class="form-label">Deskripsi</label>
                    <input type="text" id="modalTransDesc" placeholder="Deskripsi transaksi" class="input" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Jumlah</label>
                    <input type="number" id="modalTransAmount" placeholder="Jumlah" class="input" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Tipe Uang</label>
                    <select id="modalTransType" class="select" required>
                        <option value="hot">Uang Panas</option>
                        <option value="cold">Uang Dingin</option>
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label">Kategori</label>
                    <select id="modalTransCategory" class="select" required>
                        <option value="food">Makanan</option>
                        <option value="transport">Transportasi</option>
                        <option value="shopping">Belanja</option>
                        <option value="bills">Tagihan</option>
                        <option value="income">Pendapatan</option>
                        <option value="other">Lainnya</option>
                    </select>
                </div>
                <div class="form-actions">
                    <button type="submit" class="btn btn-primary btn-block">
                        <i class="fas fa-save"></i>
                        Simpan Transaksi
                    </button>
                </div>
            </form>
            `,
            () => {
                document.getElementById('transactionForm').addEventListener('submit', (e) => {
                    e.preventDefault();
                    this.saveTransactionFromModal();
                });
            }
        );
    }

    saveTransactionFromModal() {
        const description = document.getElementById('modalTransDesc').value.trim();
        const amount = parseFloat(document.getElementById('modalTransAmount').value);
        const type = document.getElementById('modalTransType').value;
        const category = document.getElementById('modalTransCategory').value;

        if (!description || isNaN(amount)) {
            this.showToast('Harap isi semua field dengan benar!', 'error');
            return;
        }

        const transaction = {
            id: Date.now(),
            description,
            amount,
            type,
            category,
            date: new Date()
        };

        this.state.transactions.push(transaction);
        this.state.updateStorage();
        this.loadTransactions();
        this.closeModal();
        this.updateDashboard();
        this.showToast('Transaksi berhasil disimpan!', 'success');
    }

    saveTransaction() {
        const description = document.getElementById('transDesc').value.trim();
        const amount = parseFloat(document.getElementById('transAmount').value);
        const type = document.getElementById('transType').value;
        const category = document.getElementById('transCategory').value;

        if (!description || isNaN(amount)) {
            this.showToast('Harap isi semua field dengan benar!', 'error');
            return;
        }

        const transaction = {
            id: Date.now(),
            description,
            amount,
            type,
            category,
            date: new Date()
        };

        this.state.transactions.push(transaction);
        this.state.updateStorage();
        this.loadTransactions();
        
        // Reset form
        document.getElementById('transDesc').value = '';
        document.getElementById('transAmount').value = '';
        
        this.updateDashboard();
        this.showToast('Transaksi berhasil disimpan!', 'success');
    }

    updateFinanceSummary() {
        const hotMoney = this.state.transactions
            .filter(t => t.type === 'hot')
            .reduce((sum, t) => sum + t.amount, 0);
        
        const coldMoney = this.state.transactions
            .filter(t => t.type === 'cold')
            .reduce((sum, t) => sum + t.amount, 0);

        const totalMoney = hotMoney + coldMoney;

        document.getElementById('hotMoney').textContent = `Rp ${hotMoney.toLocaleString('id-ID')}`;
        document.getElementById('coldMoney').textContent = `Rp ${coldMoney.toLocaleString('id-ID')}`;
        document.getElementById('totalMoney').textContent = `Rp ${totalMoney.toLocaleString('id-ID')}`;
    }

    // ===== PRIORITY SYSTEM =====
    loadPriorities() {
        const quadrants = [1, 2, 3, 4];
        
        quadrants.forEach(quadrantId => {
            const quadrantElement = document.getElementById(`quadrant${quadrantId}`);
            if (!quadrantElement) return;

            const taskCountElement = quadrantElement.previousElementSibling.querySelector('.task-count');
            const quadrantTasks = this.state.priorities.filter(task => task.quadrant === quadrantId);
            
            taskCountElement.textContent = `${quadrantTasks.length} tasks`;
            quadrantElement.innerHTML = '';
            
            if (quadrantTasks.length === 0) {
                quadrantElement.innerHTML = `
                    <div class="empty-state">
                        <i class="fas fa-tasks"></i>
                        <p>Belum ada task</p>
                    </div>
                `;
                return;
            }

            quadrantTasks.forEach(task => {
                const taskElement = document.createElement('div');
                taskElement.className = 'task-item';
                taskElement.draggable = true;
                taskElement.dataset.taskId = task.id;
                taskElement.innerHTML = `
                    <div class="task-title">${task.title}</div>
                    ${task.description ? `<div class="task-desc">${task.description}</div>` : ''}
                `;
                
                taskElement.addEventListener('dragstart', (e) => {
                    e.dataTransfer.setData('text/plain', task.id);
                });
                
                quadrantElement.appendChild(taskElement);
            });
        });

        this.setupDragAndDrop();
    }

    setupDragAndDrop() {
        const quadrants = [1, 2, 3, 4];
        
        quadrants.forEach(quadrantId => {
            const quadrant = document.getElementById(`quadrant${quadrantId}`);
            if (!quadrant) return;

            quadrant.addEventListener('dragover', (e) => {
                e.preventDefault();
                quadrant.classList.add('drag-over');
            });

            quadrant.addEventListener('dragleave', () => {
                quadrant.classList.remove('drag-over');
            });

            quadrant.addEventListener('drop', (e) => {
                e.preventDefault();
                quadrant.classList.remove('drag-over');
                const taskId = parseInt(e.dataTransfer.getData('text/plain'));
                this.moveTaskToQuadrant(taskId, quadrantId);
            });
        });
    }

    showTaskForm() {
        this.showModal(
            'Tambah Task Prioritas',
            `
            <form id="taskForm">
                <div class="form-group">
                    <label class="form-label">Judul Task</label>
                    <input type="text" id="modalTaskTitle" placeholder="Judul task" class="input" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Deskripsi (opsional)</label>
                    <textarea id="modalTaskDesc" placeholder="Deskripsi task" class="textarea" rows="3"></textarea>
                </div>
                <div class="form-group">
                    <label class="form-label">Kuadran Prioritas</label>
                    <select id="modalTaskQuadrant" class="select" required>
                        <option value="1">Urgent & Important</option>
                        <option value="2">Not Urgent but Important</option>
                        <option value="3">Urgent but Not Important</option>
                        <option value="4">Not Urgent & Not Important</option>
                    </select>
                </div>
                <div class="form-actions">
                    <button type="submit" class="btn btn-primary btn-block">
                        <i class="fas fa-save"></i>
                        Simpan Task
                    </button>
                </div>
            </form>
            `,
            () => {
                document.getElementById('taskForm').addEventListener('submit', (e) => {
                    e.preventDefault();
                    this.saveTaskFromModal();
                });
            }
        );
    }

    saveTaskFromModal() {
        const title = document.getElementById('modalTaskTitle').value.trim();
        const description = document.getElementById('modalTaskDesc').value.trim();
        const quadrant = parseInt(document.getElementById('modalTaskQuadrant').value);

        if (!title) {
            this.showToast('Harap isi judul task!', 'error');
            return;
        }

        const task = {
            id: Date.now(),
            title,
            description,
            quadrant,
            createdAt: new Date()
        };

        this.state.priorities.push(task);
        this.state.updateStorage();
        this.loadPriorities();
        this.closeModal();
        this.updateDashboard();
        this.showToast('Task berhasil ditambahkan!', 'success');
    }

    moveTaskToQuadrant(taskId, newQuadrant) {
        const taskIndex = this.state.priorities.findIndex(task => task.id === taskId);
        if (taskIndex !== -1) {
            this.state.priorities[taskIndex].quadrant = newQuadrant;
            this.state.updateStorage();
            this.loadPriorities();
            this.showToast('Task dipindahkan!', 'success');
        }
    }

    // ===== CATEGORIES SYSTEM =====
    loadCategories() {
        const categoriesGrid = document.getElementById('categoriesGrid');
        if (!categoriesGrid) return;

        categoriesGrid.innerHTML = '';

        this.state.categories.forEach(category => {
            const categoryElement = document.createElement('div');
            categoryElement.className = 'category-card';
            categoryElement.style.borderLeft = `4px solid ${category.color}`;
            categoryElement.innerHTML = `
                <div class="category-icon" style="color: ${category.color}">
                    <i class="${category.icon}"></i>
                </div>
                <div class="category-name">${category.name}</div>
                <div class="category-actions">
                    <button class="btn-icon" onclick="app.deleteCategory(${category.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;
            categoriesGrid.appendChild(categoryElement);
        });
    }

    showCategoryForm() {
        this.showModal(
            'Tambah Kategori Baru',
            `
            <form id="categoryForm">
                <div class="form-group">
                    <label class="form-label">Nama Kategori</label>
                    <input type="text" id="modalCategoryName" placeholder="Nama kategori" class="input" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Icon</label>
                    <select id="modalCategoryIcon" class="select" required>
                        <option value="fas fa-user">Personal</option>
                        <option value="fas fa-briefcase">Work</option>
                        <option value="fas fa-money-bill">Finance</option>
                        <option value="fas fa-heart">Health</option>
                        <option value="fas fa-graduation-cap">Education</option>
                        <option value="fas fa-gamepad">Entertainment</option>
                        <option value="fas fa-home">Home</option>
                        <option value="fas fa-car">Transport</option>
                        <option value="fas fa-shopping-cart">Shopping</option>
                        <option value="fas fa-utensils">Food</option>
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label">Warna</label>
                    <input type="color" id="modalCategoryColor" value="#3b82f6" class="input">
                </div>
                <div class="form-actions">
                    <button type="submit" class="btn btn-primary btn-block">
                        <i class="fas fa-save"></i>
                        Simpan Kategori
                    </button>
                </div>
            </form>
            `,
            () => {
                document.getElementById('categoryForm').addEventListener('submit', (e) => {
                    e.preventDefault();
                    this.saveCategoryFromModal();
                });
            }
        );
    }

    saveCategoryFromModal() {
        const name = document.getElementById('modalCategoryName').value.trim();
        const icon = document.getElementById('modalCategoryIcon').value;
        const color = document.getElementById('modalCategoryColor').value;

        if (!name) {
            this.showToast('Harap isi nama kategori!', 'error');
            return;
        }

        const category = {
            id: Date.now(),
            name,
            icon,
            color
        };

        this.state.categories.push(category);
        this.state.updateStorage();
        this.loadCategories();
        this.closeModal();
        this.updateDashboard();
        this.showToast('Kategori berhasil ditambahkan!', 'success');
    }

    deleteCategory(categoryId) {
        if (confirm('Hapus kategori ini?')) {
            this.state.categories = this.state.categories.filter(c => c.id !== categoryId);
            this.state.updateStorage();
            this.loadCategories();
            this.updateDashboard();
            this.showToast('Kategori berhasil dihapus!', 'success');
        }
    }

    // ===== MODAL SYSTEM =====
    showModal(title, content, onOpen = null) {
        document.getElementById('modalTitle').textContent = title;
        document.getElementById('modalBody').innerHTML = content;
        document.getElementById('modal').classList.add('show');

        if (onOpen) {
            onOpen();
        }
    }

    closeModal() {
        document.getElementById('modal').classList.remove('show');
    }

    // ===== TOAST NOTIFICATION SYSTEM =====
    showToast(message, type = 'info') {
        const toastContainer = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icons = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-circle',
            warning: 'fas fa-exclamation-triangle',
            info: 'fas fa-info-circle'
        };

        toast.innerHTML = `
            <div class="toast-icon">
                <i class="${icons[type]}"></i>
            </div>
            <div class="toast-message">${message}</div>
            <button class="toast-close">
                <i class="fas fa-times"></i>
            </button>
        `;

        toastContainer.appendChild(toast);

        // Auto remove after 5 seconds
        setTimeout(() => {
            if (toast.parentNode) {
                toast.style.animation = 'toastSlideIn 0.3s ease reverse';
                setTimeout(() => toast.remove(), 300);
            }
        }, 5000);

        // Close button
        toast.querySelector('.toast-close').addEventListener('click', () => {
            toast.style.animation = 'toastSlideIn 0.3s ease reverse';
            setTimeout(() => toast.remove(), 300);
        });
    }
}

// Initialize the app when DOM is loaded
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new ProductivityApp();
});

// Make app globally available for HTML onclick handlers
window.app = app;