
// ==========================================
// LIFECOST - PERSONAL FINANCE TRACKER
// Complete JavaScript with Chart.js
// ==========================================


// ------------------------------------------
// GLOBAL VARIABLES
// ------------------------------------------

let transactions = [];

let settings = {
    monthly_salary: 0,
    savings_target: 0,
    fixed_bills: 0,
    monthly_budget: 0
};

let charts = {};


// ------------------------------------------
// DOM ELEMENTS
// ------------------------------------------

const $ = (id) => document.getElementById(id);


// ------------------------------------------
// HELPER FUNCTIONS
// ------------------------------------------

function formatMoney(amount) {
    return "₹" + Number(amount || 0).toLocaleString("en-IN", {
        maximumFractionDigits: 2
    });
}


function localDate(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


function currentMonth() {
    return localDate().slice(0, 7);
}


function getMonthTransactions() {
    return transactions.filter(tx => tx.date.startsWith(currentMonth()));
}


function getMonthlyTotals(items) {

    const income = items
        .filter(tx => tx.type === "income")
        .reduce((sum, tx) => sum + Number(tx.amount), 0);

    const expenses = items
        .filter(tx => tx.type === "expense")
        .reduce((sum, tx) => sum + Number(tx.amount), 0);

    return {
        income,
        expenses,
        savings: income - expenses
    };
}


function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}


function showToast(message) {

    const toast = $("toast");

    if (!toast) return;

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(showToast.timer);

    showToast.timer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}


// ------------------------------------------
// API REQUEST
// ------------------------------------------

async function apiRequest(url, options = {}) {

    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        }
    });

    let result;

    try {
        result = await response.json();
    } catch {
        throw new Error("Unable to read server response.");
    }

    if (!response.ok) {
        throw new Error(result.error || "Something went wrong.");
    }

    return result;
}


// ------------------------------------------
// LOAD DATABASE DATA
// ------------------------------------------

async function loadData() {

    try {

        const data = await apiRequest("/api/data");

        transactions = data.transactions || [];

        settings = {
            ...settings,
            ...(data.settings || {})
        };

        render();

    } catch (error) {

        console.error(error);

        showToast(error.message || "Unable to load data.");

    }
}


// ------------------------------------------
// MAIN RENDER
// ------------------------------------------

function render() {

    renderMonthLabel();

    renderDashboard();

    renderTransactions();

    renderBudget();

    renderSavings();

    renderAnalytics();

    renderDailyTracker();

    renderFinancialPlan();

    renderInsights();

    renderCharts();

}


// ------------------------------------------
// MONTH LABEL
// ------------------------------------------

function renderMonthLabel() {

    const element = $("month-label");

    if (!element) return;

    element.textContent = new Date().toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric"
    });

}


// ------------------------------------------
// DASHBOARD
// ------------------------------------------

function renderDashboard() {

    const monthlyItems = getMonthTransactions();

    const totals = getMonthlyTotals(monthlyItems);

    const balance = totals.income - totals.expenses;

    $("total-income").textContent = formatMoney(totals.income);

    $("total-expenses").textContent = formatMoney(totals.expenses);

    $("total-savings").textContent = formatMoney(totals.savings);

    $("balance").textContent = formatMoney(balance);

}


// ------------------------------------------
// TRANSACTION LISTS
// ------------------------------------------

function transactionHTML(tx) {

    const isIncome = tx.type === "income";

    const icon = isIncome ? "↗" : "↙";

    const sign = isIncome ? "+" : "-";

    const amountClass = isIncome ? "positive" : "negative";

    return `
        <div class="transaction-item">

            <div class="transaction-icon ${isIncome ? "income" : "expense"}">
                ${icon}
            </div>

            <div class="transaction-info">

                <h4>${escapeHTML(tx.title)}</h4>

                <p>
                    ${escapeHTML(tx.category || "Other")}
                    · ${escapeHTML(tx.date)}
                </p>

            </div>

            <div class="transaction-amount ${amountClass}">
                ${sign}${formatMoney(tx.amount)}
            </div>

        </div>
    `;
}


function renderTransactions() {

    const sorted = [...transactions].sort((a, b) => {
        return b.date.localeCompare(a.date) || b.id - a.id;
    });

    const recent = sorted.slice(0, 5);

    const income = sorted.filter(tx => tx.type === "income");

    const expenses = sorted.filter(tx => tx.type === "expense");


    $("recent-list").innerHTML = recent.length
        ? recent.map(transactionHTML).join("")
        : `<div class="empty">No transactions yet. Add your first transaction!</div>`;


    $("income-list").innerHTML = income.length
        ? income.map(transactionHTML).join("")
        : `<div class="empty">No income records yet.</div>`;


    $("expense-list").innerHTML = expenses.length
        ? expenses.map(transactionHTML).join("")
        : `<div class="empty">No expense records yet.</div>`;

}


// ------------------------------------------
// BUDGET PLANNER
// ------------------------------------------

function renderBudget() {

    const budget = Number(settings.monthly_budget || 0);

    const monthlyExpenses = getMonthTransactions()
        .filter(tx => tx.type === "expense")
        .reduce((sum, tx) => sum + Number(tx.amount), 0);

    const remaining = budget - monthlyExpenses;

    const percentage = budget > 0
        ? Math.min((monthlyExpenses / budget) * 100, 100)
        : 0;


    if ($("budget-input")) {
        $("budget-input").value = budget || "";
    }


    if (budget > 0) {

        $("budget-summary").innerHTML = `

            <div class="budget-progress">

                <div class="progress-info">
                    <span>Budget used</span>
                    <b>${percentage.toFixed(1)}%</b>
                </div>

                <div class="progress-track">
                    <div class="progress-fill" style="width:${percentage}%"></div>
                </div>

                <div class="budget-values">
                    <span>Budget: ${formatMoney(budget)}</span>
                    <span>Remaining: ${formatMoney(remaining)}</span>
                </div>

            </div>

        `;

        $("budget-detail").innerHTML = `

            <div class="budget-detail-item">
                <span>Monthly Budget</span>
                <b>${formatMoney(budget)}</b>
            </div>

            <div class="budget-detail-item">
                <span>Total Expenses</span>
                <b>${formatMoney(monthlyExpenses)}</b>
            </div>

            <div class="budget-detail-item">
                <span>Remaining Budget</span>
                <b>${formatMoney(remaining)}</b>
            </div>

            <div class="progress-track">
                <div class="progress-fill" style="width:${percentage}%"></div>
            </div>

            <p>
                ${remaining < 0
                    ? "You have exceeded your monthly budget!"
                    : "You are within your monthly budget."}
            </p>

        `;

    } else {

        $("budget-summary").innerHTML = `
            <div class="empty">Set a monthly budget to track your spending.</div>
        `;

        $("budget-detail").innerHTML = `
            <div class="empty">No monthly budget set yet.</div>
        `;

    }


    $("budget-spent").textContent = formatMoney(monthlyExpenses);

}


// ------------------------------------------
// SAVINGS
// ------------------------------------------

function renderSavings() {

    const monthlyItems = getMonthTransactions();

    const totals = getMonthlyTotals(monthlyItems);

    const savings = totals.savings;

    const target = Number(settings.savings_target || 0);

    const percentage = target > 0
        ? Math.max(0, Math.min((savings / target) * 100, 100))
        : 0;


    $("savings-big").textContent = formatMoney(savings);


    $("savings-note").textContent = savings >= 0
        ? "Great! Your income is higher than your expenses."
        : "Your expenses are currently higher than your income.";


    $("savings-breakdown").innerHTML = `

        <div class="budget-detail-item">
            <span>Monthly Income</span>
            <b>${formatMoney(totals.income)}</b>
        </div>

        <div class="budget-detail-item">
            <span>Monthly Expenses</span>
            <b>${formatMoney(totals.expenses)}</b>
        </div>

        <div class="budget-detail-item">
            <span>Net Savings</span>
            <b>${formatMoney(savings)}</b>
        </div>

    `;


    if (target > 0) {

        $("savings-goal-progress").innerHTML = `

            <div class="progress-info">
                <span>Savings Target</span>
                <b>${formatMoney(target)}</b>
            </div>

            <h2>${formatMoney(Math.max(0, savings))}</h2>

            <div class="progress-track">
                <div class="progress-fill" style="width:${percentage}%"></div>
            </div>

            <p>${percentage.toFixed(1)}% of your monthly savings target achieved.</p>

            <p>
                ${savings >= target
                    ? "Congratulations! You reached your savings target!"
                    : "Keep saving to reach your target."}
            </p>

        `;

    } else {

        $("savings-goal-progress").innerHTML = `
            <div class="empty">Set your savings target in Financial Plan.</div>
        `;

    }

}


// ------------------------------------------
// DAILY MONEY TRACKER
// ------------------------------------------

function getDailyDetails() {

    const salary = Number(settings.monthly_salary || 0);

    const target = Number(settings.savings_target || 0);

    const bills = Number(settings.fixed_bills || 0);

    const allowance = Math.max(0, (salary - target - bills) / 30);


    const today = localDate();

    const spent = transactions
        .filter(tx => tx.type === "expense" && tx.date === today)
        .reduce((sum, tx) => sum + Number(tx.amount), 0);


    return {
        allowance,
        spent,
        remaining: allowance - spent
    };

}


function renderDailyTracker() {

    const daily = getDailyDetails();

    const percentage = daily.allowance > 0
        ? Math.min((daily.spent / daily.allowance) * 100, 100)
        : 0;


    $("daily-allowance").textContent = formatMoney(daily.allowance);

    $("daily-spent").textContent = formatMoney(daily.spent);

    $("daily-remaining").textContent = formatMoney(daily.remaining);


    $("daily-progress-bar").style.width = percentage + "%";


    $("daily-warning").textContent = daily.allowance <= 0
        ? "Set your financial plan to calculate your daily allowance."
        : daily.remaining < 0
            ? "Warning! You have exceeded your daily allowance."
            : daily.spent >= daily.allowance
                ? "You have used your daily allowance."
                : "Good job! You are within your daily spending limit.";


    $("daily-page-allowance").textContent = formatMoney(daily.allowance);

    $("daily-page-limit").textContent = formatMoney(daily.allowance);

    $("daily-page-spent").textContent = formatMoney(daily.spent);

    $("daily-page-remaining").textContent = formatMoney(daily.remaining);

    $("daily-page-progress").style.width = percentage + "%";


    $("daily-page-warning").textContent = daily.allowance <= 0
        ? "Set your financial plan to calculate your allowance."
        : daily.remaining < 0
            ? "Warning! Your daily spending limit has been exceeded."
            : "You are managing your daily expenses well!";

}


// ------------------------------------------
// FINANCIAL PLAN
// ------------------------------------------

function renderFinancialPlan() {

    $("monthly-salary").value = settings.monthly_salary || "";

    $("savings-target").value = settings.savings_target || "";

    $("fixed-bills").value = settings.fixed_bills || "";


    const salary = Number(settings.monthly_salary || 0);

    const savings = Number(settings.savings_target || 0);

    const bills = Number(settings.fixed_bills || 0);

    const remaining = salary - savings - bills;


    $("financial-plan-summary").innerHTML = `

        <div class="budget-detail-item">
            <span>Monthly Salary</span>
            <b>${formatMoney(salary)}</b>
        </div>

        <div class="budget-detail-item">
            <span>Savings Target</span>
            <b>${formatMoney(savings)}</b>
        </div>

        <div class="budget-detail-item">
            <span>Fixed Bills</span>
            <b>${formatMoney(bills)}</b>
        </div>

        <div class="budget-detail-item">
            <span>Available for Daily Spending</span>
            <b>${formatMoney(remaining)}</b>
        </div>

        <div class="budget-detail-item">
            <span>Daily Allowance</span>
            <b>${formatMoney(Math.max(0, remaining / 30))}</b>
        </div>

    `;


    $("bills-list").innerHTML = bills > 0
        ? `
            <div class="budget-detail-item">
                <span>Total Fixed Monthly Bills</span>
                <b>${formatMoney(bills)}</b>
            </div>
        `
        : `<div class="empty">No fixed bills amount added.</div>`;

}


// ------------------------------------------
// SMART FINANCIAL INSIGHTS
// ------------------------------------------

function renderInsights() {

    const totals = getMonthlyTotals(getMonthTransactions());

    const daily = getDailyDetails();

    const budget = Number(settings.monthly_budget || 0);

    const insights = [];


    if (totals.income === 0 && totals.expenses === 0) {

        insights.push({
            icon: "✦",
            title: "Start your money journey",
            text: "Add your income and expenses to receive personalized financial insights."
        });

    } else {

        if (totals.savings > 0) {

            insights.push({
                icon: "◎",
                title: "Good savings habit",
                text: `You have saved ${formatMoney(totals.savings)} this month. Keep it up!`
            });

        } else if (totals.savings < 0) {

            insights.push({
                icon: "!",
                title: "Expenses are higher",
                text: "Your expenses are higher than your income. Try reducing unnecessary spending."
            });

        }


        if (budget > 0) {

            const usage = (totals.expenses / budget) * 100;

            if (usage > 100) {

                insights.push({
                    icon: "⚠",
                    title: "Budget exceeded",
                    text: "You have crossed your monthly budget. Review your spending."
                });

            } else {

                insights.push({
                    icon: "✓",
                    title: "Budget under control",
                    text: `${usage.toFixed(1)}% of your monthly budget has been used.`
                });

            }

        }


        if (daily.allowance > 0 && daily.remaining < 0) {

            insights.push({
                icon: "!",
                title: "Daily limit exceeded",
                text: "Today's expenses are above your daily allowance."
            });

        }


        const monthlyItems = getMonthTransactions();

        const expenseCount = monthlyItems.filter(tx => tx.type === "expense").length;

        if (expenseCount > 0) {

            insights.push({
                icon: "↗",
                title: "Stay consistent",
                text: `You have recorded ${expenseCount} expense transactions this month. Keep tracking regularly.`
            });

        }

    }


    $("insights-list").innerHTML = insights.map(item => `

        <div class="insight-card">

            <div class="insight-icon">${item.icon}</div>

            <h3>${escapeHTML(item.title)}</h3>

            <p>${escapeHTML(item.text)}</p>

        </div>

    `).join("");

}


// ------------------------------------------
// ANALYTICS SUMMARY
// ------------------------------------------

function getCategoryTotals(items) {

    const categoryTotals = {};

    items
        .filter(tx => tx.type === "expense")
        .forEach(tx => {

            const category = tx.category || "Other";

            categoryTotals[category] =
                (categoryTotals[category] || 0) + Number(tx.amount);

        });

    return categoryTotals;

}


function renderAnalytics() {

    const monthlyExpenses = getMonthTransactions()
        .filter(tx => tx.type === "expense");

    const total = monthlyExpenses.reduce(
        (sum, tx) => sum + Number(tx.amount), 0
    );

    const categoryTotals = getCategoryTotals(getMonthTransactions());

    const categories = Object.entries(categoryTotals)
        .sort((a, b) => b[1] - a[1]);


    $("analytics-total-expenses").textContent = formatMoney(total);

    $("analytics-category-count").textContent = categories.length;

    $("analytics-top-category").textContent =
        categories.length ? categories[0][0] : "--";


    $("category-chart").innerHTML = categories.length
        ? categories.map(([category, amount]) => {

            const percentage = total > 0
                ? (amount / total) * 100
                : 0;

            return `

                <div class="category-row">

                    <div class="category-info">
                        <span>${escapeHTML(category)}</span>
                        <b>${formatMoney(amount)}</b>
                    </div>

                    <div class="progress-track">
                        <div class="progress-fill" style="width:${percentage}%"></div>
                    </div>

                    <small>${percentage.toFixed(1)}%</small>

                </div>

            `;

        }).join("")
        : `<div class="empty">No expense data available.</div>`;


    $("analytics-summary").innerHTML = `

        <div class="budget-detail-item">
            <span>Total Transactions</span>
            <b>${monthlyExpenses.length}</b>
        </div>

        <div class="budget-detail-item">
            <span>Total Expenses</span>
            <b>${formatMoney(total)}</b>
        </div>

        <div class="budget-detail-item">
            <span>Highest Category</span>
            <b>${categories.length ? escapeHTML(categories[0][0]) : "--"}</b>
        </div>

    `;

}


// ------------------------------------------
// CHART HELPERS
// ------------------------------------------

const chartColors = [
    "#7558E8",
    "#42B7E9",
    "#F5A45D",
    "#36B89A",
    "#EA7099",
    "#8E83D8",
    "#A5C65B",
    "#E4BD55",
    "#5F8DE5"
];


function destroyChart(name) {

    if (charts[name]) {

        charts[name].destroy();

        delete charts[name];

    }

}


function createChart(name, canvasId, config) {

    const canvas = $(canvasId);

    if (!canvas) return;

    destroyChart(name);

    charts[name] = new Chart(canvas, config);

}


// ------------------------------------------
// MONTHLY LINE CHART
// ------------------------------------------

function getLastSixMonths() {

    const months = [];

    const today = new Date();

    for (let i = 5; i >= 0; i--) {

        const date = new Date(
            today.getFullYear(),
            today.getMonth() - i,
            1
        );

        const key =
            date.getFullYear() + "-" +
            String(date.getMonth() + 1).padStart(2, "0");

        const label = date.toLocaleDateString("en-IN", {
            month: "short"
        });

        months.push({
            key,
            label
        });

    }

    return months;

}


function renderMonthlyTrendChart() {

    const months = getLastSixMonths();

    const labels = months.map(m => m.label);

    const incomeData = [];

    const expenseData = [];

    const savingsData = [];


    months.forEach(month => {

        const items = transactions.filter(tx =>
            tx.date.startsWith(month.key)
        );

        const totals = getMonthlyTotals(items);

        incomeData.push(totals.income);

        expenseData.push(totals.expenses);

        savingsData.push(totals.savings);

    });


    const hasData = incomeData.some(v => v > 0) ||
        expenseData.some(v => v > 0);


    createChart("monthlyTrend", "monthly-trend-chart", {

        type: "line",

        data: {

            labels,

            datasets: [

                {
                    label: "Income",
                    data: incomeData,
                    borderColor: "#36B89A",
                    backgroundColor: "rgba(54,184,154,0.10)",
                    fill: true,
                    tension: 0.4,
                    borderWidth: 3,
                    pointRadius: 4
                },

                {
                    label: "Expenses",
                    data: expenseData,
                    borderColor: "#EA7099",
                    backgroundColor: "rgba(234,112,153,0.08)",
                    fill: true,
                    tension: 0.4,
                    borderWidth: 3,
                    pointRadius: 4
                },

                {
                    label: "Savings",
                    data: savingsData,
                    borderColor: "#7558E8",
                    backgroundColor: "rgba(117,88,232,0.08)",
                    fill: false,
                    tension: 0.4,
                    borderWidth: 3,
                    pointRadius: 4
                }

            ]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            interaction: {
                intersect: false,
                mode: "index"
            },

            plugins: {

                legend: {
                    position: "bottom",
                    labels: {
                        usePointStyle: true,
                        padding: 20
                    }
                },

                tooltip: {
                    callbacks: {
                        label: context =>
                            context.dataset.label + ": " +
                            formatMoney(context.raw)
                    }
                }

            },

            scales: {

                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: value => "₹" + value.toLocaleString("en-IN")
                    },
                    grid: {
                        color: "#f0f1f6"
                    }
                },

                x: {
                    grid: {
                        display: false
                    }
                }

            }

        }

    });

}


// ------------------------------------------
// CATEGORY BAR CHART
// ------------------------------------------

function renderCategoryBarChart() {

    const categoryTotals = getCategoryTotals(getMonthTransactions());

    const categories = Object.entries(categoryTotals)
        .sort((a, b) => b[1] - a[1]);

    createChart("categoryBar", "dashboard-category-chart", {

        type: "bar",

        data: {

            labels: categories.map(item => item[0]),

            datasets: [{

                label: "Expenses",

                data: categories.map(item => item[1]),

                backgroundColor: categories.map(
                    (_, i) => chartColors[i % chartColors.length]
                ),

                borderRadius: 8,

                borderSkipped: false

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            plugins: {

                legend: {
                    display: false
                },

                tooltip: {
                    callbacks: {
                        label: context => formatMoney(context.raw)
                    }
                }

            },

            scales: {

                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: value => "₹" + value
                    },
                    grid: {
                        color: "#f0f1f6"
                    }
                },

                x: {
                    grid: {
                        display: false
                    }
                }

            }

        }

    });

}


// ------------------------------------------
// DASHBOARD DOUGHNUT CHART
// ------------------------------------------

function renderDashboardDoughnutChart() {

    const categoryTotals = getCategoryTotals(getMonthTransactions());

    const categories = Object.entries(categoryTotals)
        .sort((a, b) => b[1] - a[1]);


    createChart("dashboardDoughnut", "dashboard-doughnut-chart", {

        type: "doughnut",

        data: {

            labels: categories.map(item => item[0]),

            datasets: [{

                data: categories.map(item => item[1]),

                backgroundColor: categories.map(
                    (_, i) => chartColors[i % chartColors.length]
                ),

                borderWidth: 3,

                borderColor: "#ffffff",

                hoverOffset: 8

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            cutout: "68%",

            plugins: {

                legend: {
                    position: "bottom",
                    labels: {
                        usePointStyle: true,
                        padding: 14
                    }
                },

                tooltip: {
                    callbacks: {
                        label: context =>
                            context.label + ": " + formatMoney(context.raw)
                    }
                }

            }

        }

    });

}


// ------------------------------------------
// ANALYTICS DOUGHNUT CHART
// ------------------------------------------

function renderAnalyticsDoughnutChart() {

    const categoryTotals = getCategoryTotals(getMonthTransactions());

    const categories = Object.entries(categoryTotals)
        .sort((a, b) => b[1] - a[1]);


    createChart("analyticsDoughnut", "category-doughnut-chart", {

        type: "doughnut",

        data: {

            labels: categories.map(item => item[0]),

            datasets: [{

                data: categories.map(item => item[1]),

                backgroundColor: categories.map(
                    (_, i) => chartColors[i % chartColors.length]
                ),

                borderWidth: 3,

                borderColor: "#ffffff",

                hoverOffset: 10

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            cutout: "65%",

            plugins: {

                legend: {
                    position: "bottom",
                    labels: {
                        usePointStyle: true,
                        padding: 14
                    }
                },

                tooltip: {
                    callbacks: {
                        label: context =>
                            context.label + ": " + formatMoney(context.raw)
                    }
                }

            }

        }

    });

}


// ------------------------------------------
// ANALYTICS BAR CHART
// ------------------------------------------

function renderAnalyticsBarChart() {

    const categoryTotals = getCategoryTotals(getMonthTransactions());

    const categories = Object.entries(categoryTotals)
        .sort((a, b) => b[1] - a[1]);


    createChart("analyticsBar", "category-bar-chart", {

        type: "bar",

        data: {

            labels: categories.map(item => item[0]),

            datasets: [{

                label: "Amount Spent",

                data: categories.map(item => item[1]),

                backgroundColor: categories.map(
                    (_, i) => chartColors[i % chartColors.length]
                ),

                borderRadius: 8,

                borderSkipped: false

            }]

        },

        options: {

            indexAxis: "y",

            responsive: true,

            maintainAspectRatio: false,

            plugins: {

                legend: {
                    display: false
                },

                tooltip: {
                    callbacks: {
                        label: context => formatMoney(context.raw)
                    }
                }

            },

            scales: {

                x: {
                    beginAtZero: true,
                    ticks: {
                        callback: value => "₹" + value
                    },
                    grid: {
                        color: "#f0f1f6"
                    }
                },

                y: {
                    grid: {
                        display: false
                    }
                }

            }

        }

    });

}


// ------------------------------------------
// ANALYTICS MONTHLY LINE CHART
// ------------------------------------------

function renderAnalyticsTrendChart() {

    const months = getLastSixMonths();

    const labels = months.map(m => m.label);

    const expenses = months.map(month => {

        return transactions
            .filter(tx =>
                tx.type === "expense" &&
                tx.date.startsWith(month.key)
            )
            .reduce((sum, tx) => sum + Number(tx.amount), 0);

    });


    createChart("analyticsTrend", "analytics-trend-chart", {

        type: "line",

        data: {

            labels,

            datasets: [{

                label: "Monthly Expenses",

                data: expenses,

                borderColor: "#7558E8",

                backgroundColor: "rgba(117,88,232,0.12)",

                fill: true,

                tension: 0.4,

                borderWidth: 3,

                pointRadius: 5,

                pointBackgroundColor: "#7558E8"

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            plugins: {

                legend: {
                    position: "bottom"
                },

                tooltip: {
                    callbacks: {
                        label: context => formatMoney(context.raw)
                    }
                }

            },

            scales: {

                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: value => "₹" + value
                    },
                    grid: {
                        color: "#f0f1f6"
                    }
                },

                x: {
                    grid: {
                        display: false
                    }
                }

            }

        }

    });

}


// ------------------------------------------
// RENDER ALL CHARTS
// ------------------------------------------

function renderCharts() {

    if (typeof Chart === "undefined") {

        showToast("Chart library could not be loaded.");

        return;

    }

    renderMonthlyTrendChart();

    renderCategoryBarChart();

    renderDashboardDoughnutChart();

    renderAnalyticsDoughnutChart();

    renderAnalyticsBarChart();

    renderAnalyticsTrendChart();

}


// ------------------------------------------
// NAVIGATION
// ------------------------------------------

function showPage(pageName) {

    document.querySelectorAll(".page").forEach(page => {
        page.classList.add("hidden");
    });


    const target = $(pageName + "-page");

    if (target) {
        target.classList.remove("hidden");
    }


    document.querySelectorAll(".nav-link").forEach(link => {

        link.classList.toggle(
            "active",
            link.dataset.page === pageName
        );

    });


    const titles = {
        dashboard: "Dashboard",
        income: "Income Management",
        expenses: "Expense Tracker",
        budget: "Budget Planner",
        savings: "Savings Overview",
        analytics: "Spending Analytics",
        daily: "Daily Money Tracker",
        planner: "Financial Plan",
        predictor: "Future Balance Predictor"
    };


    $("page-title").textContent = titles[pageName] || "Dashboard";


    const subtitle = document.querySelector(".page-subtitle");

    if (subtitle) {
        subtitle.textContent = pageName === "dashboard"
            ? "Manage your money, build better habits."
            : "Your financial journey, all in one place.";
    }


    window.location.hash = pageName;

    setTimeout(() => {

        Object.values(charts).forEach(chart => {
            chart.resize();
        });

    }, 100);

}


document.querySelectorAll(".nav-link").forEach(link => {

    link.addEventListener("click", event => {

        event.preventDefault();

        showPage(link.dataset.page);

    });

});


// ------------------------------------------
// TRANSACTION MODAL
// ------------------------------------------

function openModal(type = "expense") {

    $("transaction-form").reset();

    $("transaction-type").value = type;

    $("modal-title").textContent =
        type === "income" ? "Add Income" : "Add Expense";


    $("tx-date").value = localDate();


    const categories = type === "income"
        ? [
            "Salary",
            "Pocket Money",
            "Freelance",
            "Business",
            "Gift",
            "Other"
        ]
        : [
            "Food",
            "Travel",
            "Shopping",
            "Education",
            "Bills",
            "Health",
            "Entertainment",
            "Other"
        ];


    $("tx-category").innerHTML = categories.map(category => `
        <option value="${category}">${category}</option>
    `).join("");


    $("modal").classList.remove("hidden");

}


function closeModal() {

    $("modal").classList.add("hidden");

}


$("quick-add").addEventListener("click", () => openModal("expense"));


document.querySelectorAll("[data-add]").forEach(button => {

    button.addEventListener("click", () => {

        openModal(button.dataset.add);

    });

});


$("close-modal").addEventListener("click", closeModal);


$("modal").addEventListener("click", event => {

    if (event.target === $("modal")) {
        closeModal();
    }

});


document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
        closeModal();
    }

});


// ------------------------------------------
// SAVE TRANSACTION
// ------------------------------------------

$("transaction-form").addEventListener("submit", async event => {

    event.preventDefault();


    const transaction = {

        type: $("transaction-type").value,

        title: $("tx-title").value.trim(),

        amount: Number($("tx-amount").value),

        date: $("tx-date").value,

        category: $("tx-category").value,

        note: $("tx-note").value.trim()

    };


    if (!transaction.title || transaction.amount <= 0 || !transaction.date) {

        showToast("Please enter valid transaction details.");

        return;

    }


    try {

        await apiRequest("/api/transactions", {

            method: "POST",

            body: JSON.stringify(transaction)

        });


        closeModal();

        await loadData();

        showToast("Transaction added successfully!");

    } catch (error) {

        showToast(error.message);

    }

});


// ------------------------------------------
// SAVE MONTHLY BUDGET
// ------------------------------------------

$("budget-form").addEventListener("submit", async event => {

    event.preventDefault();


    const budget = Number($("budget-input").value);


    if (!Number.isFinite(budget) || budget < 0) {

        showToast("Enter a valid budget amount.");

        return;

    }


    try {

        settings.monthly_budget = budget;


        await apiRequest("/api/settings", {

            method: "POST",

            body: JSON.stringify(settings)

        });


        await loadData();

        showToast("Monthly budget saved successfully!");

    } catch (error) {

        showToast(error.message);

    }

});


// ------------------------------------------
// SAVE FINANCIAL PLAN
// ------------------------------------------

$("financial-plan-form").addEventListener("submit", async event => {

    event.preventDefault();


    const salary = Number($("monthly-salary").value);

    const savings = Number($("savings-target").value);

    const bills = Number($("fixed-bills").value);


    if (
        !Number.isFinite(salary) ||
        !Number.isFinite(savings) ||
        !Number.isFinite(bills) ||
        salary < 0 ||
        savings < 0 ||
        bills < 0
    ) {

        showToast("Please enter valid financial amounts.");

        return;

    }


    if (savings + bills > salary) {

        showToast("Savings and fixed bills cannot exceed salary.");

        return;

    }


    settings.monthly_salary = salary;

    settings.savings_target = savings;

    settings.fixed_bills = bills;


    try {

        await apiRequest("/api/settings", {

            method: "POST",

            body: JSON.stringify(settings)

        });


        await loadData();

        showToast("Financial plan saved successfully!");

    } catch (error) {

        showToast(error.message);

    }

});


// ------------------------------------------
// FUTURE BALANCE PREDICTOR
// ------------------------------------------

function runForecast() {

    const months = Number($("forecast-months").value);

    const startBalance = Number($("forecast-start").value || 0);


    const monthlyData = {};


    transactions.forEach(tx => {

        const month = tx.date.slice(0, 7);

        if (!monthlyData[month]) {
            monthlyData[month] = {
                income: 0,
                expense: 0
            };
        }


        if (tx.type === "income") {
            monthlyData[month].income += Number(tx.amount);
        } else {
            monthlyData[month].expense += Number(tx.amount);
        }

    });


    const recordedMonths = Object.values(monthlyData);


    if (recordedMonths.length === 0) {

        showToast("Add some transactions before running a prediction.");

        return;

    }


    const averageIncome = recordedMonths.reduce(
        (sum, month) => sum + month.income, 0
    ) / recordedMonths.length;


    const averageExpense = recordedMonths.reduce(
        (sum, month) => sum + month.expense, 0
    ) / recordedMonths.length;


    const averageSaving = averageIncome - averageExpense;


    const finalBalance = startBalance + (averageSaving * months);


    $("forecast-income").textContent = formatMoney(averageIncome);

    $("forecast-expense").textContent = formatMoney(averageExpense);

    $("forecast-saving").textContent = formatMoney(averageSaving);

    $("forecast-final").textContent = formatMoney(finalBalance);


    $("forecast-caption").textContent =
        `Based on ${recordedMonths.length} recorded month(s), your estimated balance after ${months} months is ${formatMoney(finalBalance)}.`;


    let tableHTML = `

        <table class="forecast-table">

            <thead>
                <tr>
                    <th>Month</th>
                    <th>Estimated Savings</th>
                    <th>Estimated Balance</th>
                </tr>
            </thead>

            <tbody>

    `;


    for (let i = 1; i <= months; i++) {

        const date = new Date();

        date.setMonth(date.getMonth() + i);

        const monthName = date.toLocaleDateString("en-IN", {
            month: "long",
            year: "numeric"
        });


        const balance = startBalance + averageSaving * i;


        tableHTML += `

            <tr>

                <td>${monthName}</td>

                <td>${formatMoney(averageSaving)}</td>

                <td>${formatMoney(balance)}</td>

            </tr>

        `;

    }


    tableHTML += `
            </tbody>
        </table>
    `;


    $("forecast-table").innerHTML = tableHTML;

}


$("run-forecast").addEventListener("click", runForecast);


// ------------------------------------------
// INITIAL APPLICATION START
// ------------------------------------------

document.addEventListener("DOMContentLoaded", async () => {

    if ($("forecast-start")) {
        $("forecast-start").value = "";
    }


    const hashPage = window.location.hash.replace("#", "");

    const validPages = [
        "dashboard",
        "income",
        "expenses",
        "budget",
        "savings",
        "analytics",
        "daily",
        "planner",
        "predictor"
    ];


    showPage(validPages.includes(hashPage) ? hashPage : "dashboard");


    await loadData();

});
