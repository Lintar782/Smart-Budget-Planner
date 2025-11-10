document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Elements ---
    const themeToggle = document.getElementById('theme-toggle');
    const themeIcon = document.getElementById('theme-icon');
    const incomeInput = document.getElementById('income-input');
    const expenseForm = document.getElementById('expense-form');
    const expenseCategoryInput = document.getElementById('expense-category');
    const expenseNameInput = document.getElementById('expense-name');
    const expenseAmountInput = document.getElementById('expense-amount');
    const totalIncomeEl = document.getElementById('total-income');
    const totalExpenseEl = document.getElementById('total-expense');
    const balanceEl = document.getElementById('balance');
    const expenseListEl = document.getElementById('expense-list');
    const emptyListMsg = document.getElementById('empty-list-msg');
    const simulationSlider = document.getElementById('simulation-slider');
    const simulationPercent = document.getElementById('simulation-percent');
    const simulationResult = document.getElementById('simulation-result');
    const resetButton = document.getElementById('reset-data');
    const expenseChartCtx = document.getElementById('expense-chart').getContext('2d');

    // --- App State ---
    let state = {
        income: 0,
        expenses: [], // { id, category, name, amount }
        theme: 'light'
    };
    let myChart; // Variabel untuk menyimpan instance Chart.js

    // --- Predefined Categories (for colors and icons) ---
    const PREDEFINED_CATEGORIES = {
        'Kebutuhan Pokok': { icon: '🏠', color: '#4CAF50' }, // Green
        'Transportasi': { icon: '🚗', color: '#FF9800' }, // Orange
        'Hiburan': { icon: '🎬', color: '#2196F3' }, // Blue
        'Tabungan': { icon: '💼', color: '#9C27B0' }, // Purple
        'Lainnya': { icon: '🛒', color: '#9E9E9E' } // Grey
    };

    // --- Helper Functions ---

    /**
     * Formats a number as Indonesian Rupiah currency.
     * @param {number} value - The number to format.
     * @returns {string} - The formatted currency string.
     */
    const formatCurrency = (value) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(value);
    };

    /**
     * Gets the text color for Chart.js based on the current theme.
     * @returns {string} - The hex color code.
     */
    const getChartTextColor = () => {
        return state.theme === 'dark' ? '#F3F4F6' : '#1F2937';
    };

    // --- LocalStorage Functions ---

    /**
     * Loads app state from localStorage.
     */
    const loadFromLocalStorage = () => {
        const storedState = localStorage.getItem('smartBudget');
        if (storedState) {
            const parsedState = JSON.parse(storedState);
            state.income = parsedState.income || 0;
            state.expenses = parsedState.expenses || [];
            state.theme = parsedState.theme || 'light';
        }
        // Terapkan tema saat memuat
        applyTheme();
    };

    /**
     * Saves the current app state to localStorage.
     */
    const saveToLocalStorage = () => {
        localStorage.setItem('smartBudget', JSON.stringify(state));
    };

    // --- Theme Functions ---

    /**
     * Applies the current theme (light/dark) to the document.
     */
    const applyTheme = () => {
        if (state.theme === 'dark') {
            document.documentElement.classList.add('dark');
            themeIcon.textContent = '🌙';
        } else {
            document.documentElement.classList.remove('dark');
            themeIcon.textContent = '🌞';
        }
        // Render ulang chart untuk update warna teks
        if (myChart) {
            renderChart();
        }
    };

    /**
     * Toggles the theme between light and dark.
     */
    const toggleTheme = () => {
        state.theme = state.theme === 'light' ? 'dark' : 'light';
        applyTheme();
        saveToLocalStorage();
    };

    // --- Core App Logic Functions ---

    /**
     * Handles the addition of a new expense.
     * @param {Event} e - The form submit event.
     */
    const handleAddExpense = (e) => {
        e.preventDefault();
        
        const category = expenseCategoryInput.value;
        const name = expenseNameInput.value;
        const amount = parseFloat(expenseAmountInput.value);

        if (!name || isNaN(amount) || amount <= 0) {
            // Sederhana, bisa dikembangkan dengan modal
            alert('Nama dan nominal (harus > 0) tidak boleh kosong.');
            return;
        }

        const newExpense = {
            id: Date.now(),
            category,
            name,
            amount
        };

        state.expenses.push(newExpense);

        updateUI();
        saveToLocalStorage();

        // Reset form
        expenseNameInput.value = '';
        expenseAmountInput.value = '';
        expenseNameInput.focus(); // Auto-focus ke input nama
    };

    /**
     * Handles the deletion of an expense item.
     * @param {Event} e - The click event.
     */
    const handleDeleteExpense = (e) => {
        if (e.target.classList.contains('delete-btn')) {
            // Tidak menggunakan confirm() sesuai aturan
            const id = parseInt(e.target.dataset.id);
            state.expenses = state.expenses.filter(exp => exp.id !== id);
            
            updateUI();
            saveToLocalStorage();
        }
    };

    /**
     * Handles changes to the income input.
     */
    const handleIncomeChange = () => {
        state.income = parseFloat(incomeInput.value) || 0;
        updateUI();
        saveToLocalStorage();
    };

    /**
     * Resets all application data.
     */
    const handleResetData = () => {
        // Tidak menggunakan confirm()
        // Sebagai gantinya, tambahkan prompt kustom jika diperlukan
        // Untuk saat ini, kita reset langsung
        state.income = 0;
        state.expenses = [];
        
        saveToLocalStorage(); // Simpan state kosong
        updateUI(); // Perbarui UI ke state kosong
        
        // Setel ulang nilai input secara manual
        incomeInput.value = '';
        simulationSlider.value = '0';
    };

    /**
     * Handles the simulation slider input.
     */
    const handleSimulation = () => {
        const percent = parseInt(simulationSlider.value);
        simulationPercent.textContent = `${percent}%`;

        const totalExpense = state.expenses.reduce((sum, exp) => sum + exp.amount, 0);
        const simulatedExpense = totalExpense * (1 + percent / 100);
        const simulatedBalance = state.income - simulatedExpense;

        simulationResult.innerHTML = `
            Jika pengeluaran naik ${percent}%, sisa anggaran Anda akan menjadi 
            <strong class="text-lg">${formatCurrency(simulatedBalance)}</strong>.
        `;

        // Ubah warna berdasarkan hasil simulasi
        simulationResult.classList.toggle('bg-red-50', simulatedBalance < 0);
        simulationResult.classList.toggle('dark:bg-red-900', simulatedBalance < 0);
        simulationResult.classList.toggle('border-red-200', simulatedBalance < 0);
        simulationResult.classList.toggle('dark:border-red-700', simulatedBalance < 0);
        simulationResult.classList.toggle('text-red-800', simulatedBalance < 0);
        simulationResult.classList.toggle('dark:text-red-100', simulatedBalance < 0);

        simulationResult.classList.toggle('bg-blue-50', simulatedBalance >= 0);
        simulationResult.classList.toggle('dark:bg-gray-800', simulatedBalance >= 0);
        simulationResult.classList.toggle('border-blue-200', simulatedBalance >= 0);
        simulationResult.classList.toggle('dark:border-blue-700', simulatedBalance >= 0);
        simulationResult.classList.toggle('text-blue-800', simulatedBalance >= 0);
        simulationResult.classList.toggle('dark:text-blue-100', simulatedBalance >= 0);
    };

    // --- Render Functions ---

    /**
     * Updates the summary cards (Income, Expense, Balance).
     */
    const renderSummary = () => {
        const totalExpense = state.expenses.reduce((sum, exp) => sum + exp.amount, 0);
        const balance = state.income - totalExpense;

        totalIncomeEl.textContent = formatCurrency(state.income);
        totalExpenseEl.textContent = formatCurrency(totalExpense);
        balanceEl.textContent = formatCurrency(balance);

        // Update warna Sisa Anggaran
        balanceEl.classList.remove('text-income', 'text-expense');
        if (balance < 0) {
            balanceEl.classList.add('text-expense');
        } else {
            balanceEl.classList.add('text-income');
        }
    };

    /**
     * Renders the list of expense items.
     */
    const renderExpenseList = () => {
        if (state.expenses.length === 0) {
            emptyListMsg.style.display = 'block';
            expenseListEl.innerHTML = ''; // Hapus item lama jika ada
            expenseListEl.appendChild(emptyListMsg);
        } else {
            emptyListMsg.style.display = 'none';
            expenseListEl.innerHTML = state.expenses
                .map(exp => {
                    const category = PREDEFINED_CATEGORIES[exp.category] || PREDEFINED_CATEGORIES['Lainnya'];
                    return `
                    <div class="flex justify-between items-center bg-gray-50 dark:bg-gray-800 p-3 rounded-md shadow-sm" data-id="${exp.id}">
                        <div class="flex items-center gap-3">
                            <span class="text-2xl">${category.icon}</span>
                            <div>
                                <p class="font-semibold">${exp.name}</p>
                                <p class="text-sm text-gray-500 dark:text-gray-400">${exp.category}</p>
                            </div>
                        </div>
                        <div class="text-right">
                            <p class="font-semibold text-expense">- ${formatCurrency(exp.amount)}</p>
                            <button class="delete-btn text-xs text-gray-400 hover:text-red-500 transition-colors" data-id="${exp.id}">Hapus</button>
                        </div>
                    </div>
                    `;
                })
                .join('');
        }
    };

    /**
     * Renders the expense distribution chart.
     */
    const renderChart = () => {
        if (myChart) {
            myChart.destroy(); // Hancurkan chart lama sebelum menggambar ulang
        }

        // Kelompokkan pengeluaran berdasarkan kategori
        const categoryTotals = state.expenses.reduce((acc, exp) => {
            acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
            return acc;
        }, {});

        const labels = Object.keys(categoryTotals);
        const data = Object.values(categoryTotals);
        const colors = labels.map(label => PREDEFINED_CATEGORIES[label]?.color || PREDEFINED_CATEGORIES['Lainnya'].color);
        const textColor = getChartTextColor();

        // Sembunyikan chart jika tidak ada data
        if (state.expenses.length === 0) {
            expenseChartCtx.canvas.style.display = 'none';
            return;
        }
        expenseChartCtx.canvas.style.display = 'block';

        myChart = new Chart(expenseChartCtx, {
            type: 'pie', // Tipe Pie Chart
            data: {
                labels: labels,
                datasets: [{
                    label: 'Pengeluaran',
                    data: data,
                    backgroundColor: colors,
                    borderColor: state.theme === 'dark' ? 'var(--card-dark)' : 'var(--card-light)', // Warna border sesuai background card
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: textColor, // Warna teks legenda
                            font: {
                                family: "'Inter', sans-serif"
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.parsed || 0;
                                return `${label}: ${formatCurrency(value)}`;
                            }
                        }
                    }
                }
            }
        });
    };

    // --- Main Update Function ---

    /**
     * Updates all parts of the UI based on the current state.
     */
    const updateUI = () => {
        // Perbarui nilai input pendapatan jika state berubah
        if (document.activeElement !== incomeInput) {
            incomeInput.value = state.income > 0 ? state.income : '';
        }
        renderSummary();
        renderExpenseList();
        renderChart();
        handleSimulation(); // Perbarui simulasi setiap ada perubahan data
    };

    // --- Initialization ---

    /**
     * Initializes the application.
     */
    const init = () => {
        loadFromLocalStorage(); // Muat data dan tema
        updateUI(); // Render UI berdasarkan data yang dimuat

        // Setup Event Listeners
        themeToggle.addEventListener('click', toggleTheme);
        incomeInput.addEventListener('change', handleIncomeChange);
        expenseForm.addEventListener('submit', handleAddExpense);
        expenseListEl.addEventListener('click', handleDeleteExpense);
        simulationSlider.addEventListener('input', handleSimulation);
        resetButton.addEventListener('click', handleResetData);
    };

    // Mulai aplikasi
    init();
});