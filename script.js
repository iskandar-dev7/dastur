"use strict";

const STORAGE_KEY = "hisobchi-transactions-v1";
const SAVINGS_GOAL_KEY = "hisobchi-savings-goal-v1";
const SAVINGS_CATEGORY = "Jamg‘arma";
const INCOME_CATEGORIES = ["Oylik to‘lov", "Xizmat haqi", "Boshqa kirim"];
const EXPENSE_CATEGORIES = ["Ijara", "Ish haqi", "Kommunal", "Xaridlar", SAVINGS_CATEGORY, "Boshqa chiqim"];
const CATEGORY_COLORS = ["#7657e8", "#3bbd91", "#f0ac55", "#5a9de6", "#f07883", "#43b6c4", "#9d77df"];
const MONTH_NAMES = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const SHORT_MONTH_NAMES = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"];
const WEEKDAY_NAMES = ["yakshanba", "dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba"];
const moneyFormatter = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });

const elements = {
  todayLabel: document.getElementById("todayLabel"),
  monthFilter: document.getElementById("monthFilter"),
  incomeValue: document.getElementById("incomeValue"),
  expenseValue: document.getElementById("expenseValue"),
  balanceValue: document.getElementById("balanceValue"),
  balancePeriod: document.getElementById("balancePeriod"),
  transactionCount: document.getElementById("transactionCount"),
  trendChart: document.getElementById("trendChart"),
  categoryChart: document.getElementById("categoryChart"),
  categoryTotal: document.getElementById("categoryTotal"),
  categoryCaption: document.getElementById("categoryCaption"),
  categoryLegend: document.getElementById("categoryLegend"),
  savedAmount: document.getElementById("savedAmount"),
  goalAmount: document.getElementById("goalAmount"),
  savingsProgress: document.getElementById("savingsProgress"),
  savingsProgressFill: document.getElementById("savingsProgressFill"),
  savingsProgressText: document.getElementById("savingsProgressText"),
  savingsPercent: document.getElementById("savingsPercent"),
  savingsTip: document.getElementById("savingsTip"),
  transactionRows: document.getElementById("transactionRows"),
  resultCount: document.getElementById("resultCount"),
  emptyState: document.getElementById("emptyState"),
  emptyTitle: document.getElementById("emptyTitle"),
  emptyDescription: document.getElementById("emptyDescription"),
  searchInput: document.getElementById("searchInput"),
  typeFilterButton: document.getElementById("typeFilterButton"),
  typeFilterMenu: document.getElementById("typeFilterMenu"),
  transactionDialog: document.getElementById("transactionDialog"),
  transactionForm: document.getElementById("transactionForm"),
  transactionType: document.getElementById("transactionType"),
  transactionCategory: document.getElementById("transactionCategory"),
  transactionAmount: document.getElementById("transactionAmount"),
  transactionDate: document.getElementById("transactionDate"),
  dialogError: document.getElementById("dialogError"),
  savingsGoalDialog: document.getElementById("savingsGoalDialog"),
  savingsGoalForm: document.getElementById("savingsGoalForm"),
  savingsGoalInput: document.getElementById("savingsGoalInput"),
  goalDialogError: document.getElementById("goalDialogError"),
  toast: document.getElementById("toast")
};

let transactions = loadTransactions();
let savingsGoal = loadSavingsGoal();
let activeTypeFilter = "all";
let toastTimer;

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateFromKey(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthDate(key) {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1, 1);
}

function formatMoney(value) {
  return `${moneyFormatter.format(value)} so‘m`;
}

function formatMonth(date) {
  return `${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

function formatShortMonth(date) {
  return SHORT_MONTH_NAMES[date.getMonth()];
}

function formatShortMoney(value) {
  if (value >= 1000000000) return `${moneyFormatter.format(Math.round(value / 100000000) / 10)} mlrd`;
  if (value >= 1000000) return `${moneyFormatter.format(Math.round(value / 100000) / 10)} mln`;
  if (value >= 1000) return `${moneyFormatter.format(Math.round(value / 100) / 10)} ming`;
  return moneyFormatter.format(value);
}

function isValidTransaction(item) {
  return item && typeof item.id === "string" &&
    (item.type === "income" || item.type === "expense") &&
    typeof item.name === "string" && typeof item.category === "string" &&
    Number.isFinite(item.amount) && item.amount > 0 &&
    typeof item.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
    typeof item.note === "string";
}

function loadTransactions() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed) || !parsed.every(isValidTransaction)) {
      throw new Error("Saqlangan yozuvlar formati noto‘g‘ri.");
    }
    return parsed;
  } catch (error) {
    showToast(`Saqlangan ma’lumotlarni o‘qib bo‘lmadi: ${error.message}`, true);
    return [];
  }
}

function loadSavingsGoal() {
  try {
    const stored = localStorage.getItem(SAVINGS_GOAL_KEY);
    if (stored === null) return 0;
    const goal = Number(stored);
    if (!Number.isSafeInteger(goal) || goal <= 0) throw new Error("Jamg‘arma maqsadi noto‘g‘ri.");
    return goal;
  } catch (error) {
    showToast(`Jamg‘arma maqsadini o‘qib bo‘lmadi: ${error.message}`, true);
    return 0;
  }
}

function persistTransactions(nextTransactions) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextTransactions));
    transactions = nextTransactions;
    return true;
  } catch (error) {
    showToast(`Ma’lumotni saqlab bo‘lmadi: ${error.message}`, true);
    return false;
  }
}

function showToast(message, isError) {
  elements.toast.textContent = message;
  elements.toast.classList.toggle("error", Boolean(isError));
  elements.toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => elements.toast.classList.remove("visible"), 3500);
}

function initializeMonthFilter() {
  const current = new Date();
  for (let offset = 0; offset < 12; offset += 1) {
    const date = new Date(current.getFullYear(), current.getMonth() - offset, 1);
    const option = document.createElement("option");
    option.value = monthKey(date);
    option.textContent = formatMonth(date);
    elements.monthFilter.append(option);
  }
}

function selectedMonth() {
  return elements.monthFilter.value;
}

function selectedMonthTransactions() {
  return transactions.filter(item => item.date.slice(0, 7) === selectedMonth());
}

function updateSummary(monthTransactions) {
  const income = monthTransactions.reduce((sum, item) => item.type === "income" ? sum + item.amount : sum, 0);
  const expense = monthTransactions.reduce((sum, item) => item.type === "expense" ? sum + item.amount : sum, 0);
  const monthLabel = formatMonth(monthDate(selectedMonth()));
  elements.incomeValue.textContent = formatMoney(income);
  elements.expenseValue.textContent = formatMoney(expense);
  elements.balanceValue.textContent = formatMoney(income - expense);
  elements.balancePeriod.textContent = monthLabel;
  elements.transactionCount.textContent = String(monthTransactions.length);
}

function renderTrendChart() {
  const selected = monthDate(selectedMonth());
  const months = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    months.push(new Date(selected.getFullYear(), selected.getMonth() - offset, 1));
  }
  const values = months.map(date => {
    const key = monthKey(date);
    return transactions.reduce((totals, item) => {
      if (item.date.slice(0, 7) === key) totals[item.type] += item.amount;
      return totals;
    }, { income: 0, expense: 0 });
  });

  const width = 620;
  const height = 184;
  const left = 43;
  const right = 8;
  const top = 7;
  const bottom = 27;
  const chartHeight = height - top - bottom;
  const maxValue = Math.max(0, ...values.flatMap(value => [value.income, value.expense]));
  const scaleMax = maxValue === 0 ? 4 : maxValue * 1.15;
  const groupWidth = (width - left - right) / months.length;
  const barWidth = Math.min(20, groupWidth * 0.25);
  let svg = `<svg class="trend-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true">`;

  for (let line = 0; line <= 3; line += 1) {
    const y = top + chartHeight * line / 3;
    const value = scaleMax * (3 - line) / 3;
    svg += `<line class="grid-line" x1="${left}" y1="${y}" x2="${width - right}" y2="${y}"></line>`;
    svg += `<text x="${left - 7}" y="${y + 3}" text-anchor="end">${formatShortMoney(value)}</text>`;
  }

  months.forEach((date, index) => {
    const center = left + groupWidth * index + groupWidth / 2;
    const incomeHeight = values[index].income / scaleMax * chartHeight;
    const expenseHeight = values[index].expense / scaleMax * chartHeight;
    const incomeX = center - barWidth - 2;
    const expenseX = center + 2;
    const incomeY = top + chartHeight - incomeHeight;
    const expenseY = top + chartHeight - expenseHeight;
    svg += `<g class="bar-group" style="--bar-delay:${index * 75}ms">`;
    if (incomeHeight > 0) svg += `<rect class="income-bar" x="${incomeX}" y="${incomeY}" width="${barWidth}" height="${incomeHeight}" rx="3"><title>Kirim: ${formatMoney(values[index].income)}</title></rect>`;
    if (expenseHeight > 0) svg += `<rect class="expense-bar" x="${expenseX}" y="${expenseY}" width="${barWidth}" height="${expenseHeight}" rx="3"><title>Chiqim: ${formatMoney(values[index].expense)}</title></rect>`;
    svg += `<text x="${center}" y="${height - 7}" text-anchor="middle">${formatShortMonth(date)}</text></g>`;
  });
  svg += "</svg>";
  elements.trendChart.innerHTML = svg;
}

function renderCategories(monthTransactions) {
  const categoryTotals = new Map();
  monthTransactions.filter(item => item.type === "expense").forEach(item => {
    categoryTotals.set(item.category, (categoryTotals.get(item.category) || 0) + item.amount);
  });
  const categories = [...categoryTotals.entries()].sort((a, b) => b[1] - a[1]);
  const total = categories.reduce((sum, [, amount]) => sum + amount, 0);
  elements.categoryCaption.textContent = `${formatMonth(monthDate(selectedMonth()))} chiqimlari`;
  elements.categoryTotal.textContent = formatShortMoney(total);

  if (total === 0) {
    elements.categoryChart.style.background = "conic-gradient(#eceef4 0deg 360deg)";
    elements.categoryChart.setAttribute("aria-label", "Bu oy chiqimlar mavjud emas");
    elements.categoryLegend.innerHTML = '<span class="category-empty">Chiqim qo‘shilgach, taqsimot ko‘rinadi</span>';
    return;
  }

  let currentAngle = 0;
  const segments = categories.map(([category, amount], index) => {
    const endAngle = currentAngle + amount / total * 360;
    const segment = `${CATEGORY_COLORS[index % CATEGORY_COLORS.length]} ${currentAngle}deg ${endAngle}deg`;
    currentAngle = endAngle;
    return segment;
  });
  elements.categoryChart.style.background = `conic-gradient(${segments.join(", ")})`;
  elements.categoryChart.setAttribute("aria-label", `Jami chiqim ${formatMoney(total)}. ${categories.map(([name, amount]) => `${name}: ${formatMoney(amount)}`).join(", ")}`);
  elements.categoryLegend.replaceChildren();

  categories.slice(0, 6).forEach(([name, amount], index) => {
    const item = document.createElement("div");
    item.className = "legend-item";
    const color = document.createElement("i");
    color.style.backgroundColor = CATEGORY_COLORS[index % CATEGORY_COLORS.length];
    const label = document.createElement("span");
    label.textContent = name;
    label.title = name;
    const value = document.createElement("b");
    value.textContent = `${Math.round(amount / total * 100)}%`;
    item.append(color, label, value);
    elements.categoryLegend.append(item);
  });
}

function renderSavings(monthTransactions) {
  const saved = transactions.reduce((sum, item) => {
    return item.type === "expense" && item.category === SAVINGS_CATEGORY ? sum + item.amount : sum;
  }, 0);
  const progress = savingsGoal > 0 ? Math.min(100, Math.round(saved / savingsGoal * 100)) : 0;
  elements.savedAmount.textContent = formatMoney(saved);
  elements.goalAmount.textContent = savingsGoal > 0 ? formatMoney(savingsGoal) : "Belgilanmagan";
  elements.savingsProgressFill.style.width = `${progress}%`;
  elements.savingsProgress.setAttribute("aria-valuenow", String(progress));
  elements.savingsPercent.textContent = `${progress}%`;
  if (savingsGoal === 0) {
    elements.savingsProgressText.textContent = "Maqsad belgilang";
  } else if (saved >= savingsGoal) {
    elements.savingsProgressText.textContent = "Maqsadga yetdingiz!";
  } else {
    elements.savingsProgressText.textContent = `${formatMoney(savingsGoal - saved)} qoldi`;
  }

  const expenseByCategory = new Map();
  monthTransactions
    .filter(item => item.type === "expense" && item.category !== SAVINGS_CATEGORY)
    .forEach(item => expenseByCategory.set(item.category, (expenseByCategory.get(item.category) || 0) + item.amount));
  const largestExpense = [...expenseByCategory.entries()].sort((a, b) => b[1] - a[1])[0];
  if (largestExpense) {
    const suggestedSaving = Math.round(largestExpense[1] * 0.1);
    elements.savingsTip.textContent = `Bu oy eng katta xarajat — ${largestExpense[0]}. Uni 10% kamaytirsangiz, taxminan ${formatMoney(suggestedSaving)} tejashingiz mumkin.`;
  } else {
    const income = monthTransactions.reduce((sum, item) => item.type === "income" ? sum + item.amount : sum, 0);
    elements.savingsTip.textContent = income > 0
      ? `Hozircha xarajat yozilmagan. Kirimingizdan ${formatMoney(Math.round(income * 0.1))} ni jamg‘armaga ajratib ko‘ring.`
      : "Xarajatlaringizni yozib boring — qaysi yo‘nalishda tejash mumkinligini birga aniqlaymiz.";
  }
}

function makeCell(text, className) {
  const cell = document.createElement("td");
  if (className) cell.className = className;
  cell.textContent = text;
  return cell;
}

function createTransactionRow(item) {
  const row = document.createElement("tr");
  const userCell = document.createElement("td");
  const userWrap = document.createElement("div");
  userWrap.className = "user-cell";
  const avatar = document.createElement("span");
  avatar.className = `row-avatar${item.type === "expense" ? " expense" : ""}`;
  avatar.textContent = item.name.trim().charAt(0).toLocaleUpperCase("uz-UZ");
  const details = document.createElement("span");
  const name = document.createElement("strong");
  name.textContent = item.name;
  name.title = item.name;
  const subtitle = document.createElement("small");
  subtitle.className = "row-subtitle";
  subtitle.textContent = item.type === "income" ? "Kirim" : "Chiqim";
  details.append(name, subtitle);
  userWrap.append(avatar, details);
  userCell.append(userWrap);
  row.append(userCell);

  const categoryCell = document.createElement("td");
  const badge = document.createElement("span");
  badge.className = `category-badge${item.type === "expense" ? " expense" : ""}`;
  badge.textContent = item.category;
  categoryCell.append(badge);
  row.append(categoryCell);

  const date = dateFromKey(item.date);
  row.append(makeCell(`${date.getDate()}-${formatShortMonth(date)} ${date.getFullYear()}`, "date-cell"));
  row.append(makeCell(item.note || "—", "note-cell"));
  row.append(makeCell(`${item.type === "income" ? "+" : "−"} ${formatMoney(item.amount)}`, `amount-cell ${item.type}`));

  const actionCell = document.createElement("td");
  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "delete-button";
  deleteButton.textContent = "×";
  deleteButton.setAttribute("aria-label", `${item.name} yozuvini o‘chirish`);
  deleteButton.addEventListener("click", () => deleteTransaction(item.id));
  actionCell.append(deleteButton);
  row.append(actionCell);
  return row;
}

function renderTable(monthTransactions) {
  const search = elements.searchInput.value.trim().toLocaleLowerCase("uz-UZ");
  const filtered = monthTransactions
    .filter(item => activeTypeFilter === "all" || item.type === activeTypeFilter)
    .filter(item => !search || [item.name, item.category, item.note].some(value => value.toLocaleLowerCase("uz-UZ").includes(search)))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  elements.transactionRows.replaceChildren(...filtered.map(createTransactionRow));
  elements.resultCount.textContent = `${filtered.length} ta yozuv`;
  elements.emptyState.classList.toggle("hidden", filtered.length > 0);
  if (monthTransactions.length === 0) {
    elements.emptyTitle.textContent = "Hozircha yozuvlar yo‘q";
    elements.emptyDescription.textContent = "Birinchi kirim yoki chiqimni qo‘shib, hisob-kitobni boshlang.";
  } else {
    elements.emptyTitle.textContent = "Mos yozuv topilmadi";
    elements.emptyDescription.textContent = "Qidiruv yoki filtrni o‘zgartirib ko‘ring.";
  }
}

function render() {
  const monthTransactions = selectedMonthTransactions();
  updateSummary(monthTransactions);
  renderTrendChart();
  renderCategories(monthTransactions);
  renderSavings(monthTransactions);
  renderTable(monthTransactions);
}

function updateCategoryOptions(type) {
  const categories = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  elements.transactionCategory.replaceChildren(...categories.map(category => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    return option;
  }));
}

function setTransactionType(type) {
  elements.transactionType.value = type;
  document.querySelectorAll(".type-option").forEach(button => {
    button.classList.toggle("selected", button.dataset.value === type);
  });
  updateCategoryOptions(type);
}

function openDialog() {
  elements.transactionForm.reset();
  elements.dialogError.textContent = "";
  document.getElementById("transactionEyebrow").textContent = "YANGI MA’LUMOT";
  document.getElementById("dialogTitle").textContent = "Yozuv qo‘shish";
  document.getElementById("transactionNameLabel").textContent = "Foydalanuvchi yoki nomi";
  setTransactionType("income");
  elements.transactionDate.value = localDateKey(new Date());
  elements.transactionDialog.showModal();
  document.getElementById("transactionName").focus();
}

function openSavingsContributionDialog() {
  openDialog();
  setTransactionType("expense");
  document.getElementById("transactionEyebrow").textContent = "JAMG‘ARMA";
  document.getElementById("dialogTitle").textContent = "Jamg‘armaga pul qo‘shish";
  document.getElementById("transactionNameLabel").textContent = "Jamg‘arma nomi";
  document.getElementById("transactionName").value = "Jamg‘arma";
  elements.transactionCategory.value = SAVINGS_CATEGORY;
  document.getElementById("transactionNote").value = "Jamg‘arma maqsadiga ajratildi";
  elements.transactionAmount.focus();
}

function openSavingsGoalDialog() {
  elements.savingsGoalForm.reset();
  elements.goalDialogError.textContent = "";
  elements.savingsGoalInput.value = savingsGoal > 0 ? String(savingsGoal) : "";
  elements.savingsGoalDialog.showModal();
  elements.savingsGoalInput.focus();
}

function closeDialog() {
  elements.transactionDialog.close();
}

function closeSavingsGoalDialog() {
  elements.savingsGoalDialog.close();
}

function handleSavingsGoalSubmit(event) {
  event.preventDefault();
  elements.goalDialogError.textContent = "";
  const goal = Number(elements.savingsGoalInput.value);
  if (!Number.isSafeInteger(goal) || goal <= 0) {
    elements.goalDialogError.textContent = "Maqsad summasini musbat butun son sifatida kiriting.";
    return;
  }
  try {
    localStorage.setItem(SAVINGS_GOAL_KEY, String(goal));
    savingsGoal = goal;
    closeSavingsGoalDialog();
    renderSavings(selectedMonthTransactions());
    showToast("Jamg‘arma maqsadi saqlandi.");
  } catch (error) {
    elements.goalDialogError.textContent = `Maqsadni saqlab bo‘lmadi: ${error.message}`;
  }
}

function deleteTransaction(id) {
  const item = transactions.find(transaction => transaction.id === id);
  if (!item || !window.confirm(`“${item.name}” yozuvini o‘chirmoqchimisiz?`)) return;
  const nextTransactions = transactions.filter(transaction => transaction.id !== id);
  if (persistTransactions(nextTransactions)) {
    render();
    showToast("Yozuv o‘chirildi.");
  }
}

function handleSubmit(event) {
  event.preventDefault();
  elements.dialogError.textContent = "";
  const formData = new FormData(elements.transactionForm);
  const amount = Number(formData.get("amount"));
  const date = String(formData.get("date"));
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    elements.dialogError.textContent = "Summani musbat butun son sifatida kiriting.";
    return;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(dateFromKey(date).getTime())) {
    elements.dialogError.textContent = "To‘g‘ri sanani tanlang.";
    return;
  }

  const item = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    type: String(formData.get("type")),
    name: String(formData.get("name")).trim(),
    category: String(formData.get("category")),
    amount,
    date,
    note: String(formData.get("note")).trim()
  };
  if (!isValidTransaction(item)) {
    elements.dialogError.textContent = "Ma’lumotlarni tekshirib qayta kiriting.";
    return;
  }

  if (persistTransactions([...transactions, item])) {
    closeDialog();
    if (selectedMonth() !== date.slice(0, 7)) elements.monthFilter.value = date.slice(0, 7);
    render();
    showToast("Yozuv muvaffaqiyatli saqlandi.");
  }
}

function initialize() {
  initializeMonthFilter();
  const today = new Date();
  elements.todayLabel.textContent = `${WEEKDAY_NAMES[today.getDay()]}, ${today.getDate()}-${formatShortMonth(today)} ${today.getFullYear()}`;
  elements.monthFilter.value = monthKey(new Date());
  updateCategoryOptions("income");

  document.getElementById("addTransactionButton").addEventListener("click", openDialog);
  document.getElementById("emptyAddButton").addEventListener("click", openDialog);
  document.getElementById("addSavingsButton").addEventListener("click", openSavingsContributionDialog);
  document.getElementById("editSavingsGoalButton").addEventListener("click", openSavingsGoalDialog);
  document.getElementById("setSavingsGoalButton").addEventListener("click", openSavingsGoalDialog);
  document.getElementById("closeDialogButton").addEventListener("click", closeDialog);
  document.getElementById("cancelDialogButton").addEventListener("click", closeDialog);
  document.getElementById("closeGoalDialogButton").addEventListener("click", closeSavingsGoalDialog);
  document.getElementById("cancelGoalDialogButton").addEventListener("click", closeSavingsGoalDialog);
  elements.transactionForm.addEventListener("submit", handleSubmit);
  elements.savingsGoalForm.addEventListener("submit", handleSavingsGoalSubmit);
  elements.monthFilter.addEventListener("change", render);
  elements.searchInput.addEventListener("input", render);
  document.querySelectorAll(".type-option").forEach(button => {
    button.addEventListener("click", () => setTransactionType(button.dataset.value));
  });
  elements.typeFilterButton.addEventListener("click", () => {
    const isOpen = elements.typeFilterButton.getAttribute("aria-expanded") === "true";
    elements.typeFilterButton.setAttribute("aria-expanded", String(!isOpen));
    elements.typeFilterMenu.classList.toggle("hidden", isOpen);
  });
  elements.typeFilterMenu.addEventListener("click", event => {
    const button = event.target.closest("button[data-type]");
    if (!button) return;
    activeTypeFilter = button.dataset.type;
    elements.typeFilterButton.setAttribute("aria-expanded", "false");
    elements.typeFilterMenu.classList.add("hidden");
    render();
  });
  document.addEventListener("click", event => {
    if (!elements.typeFilterMenu.contains(event.target) && !elements.typeFilterButton.contains(event.target)) {
      elements.typeFilterButton.setAttribute("aria-expanded", "false");
      elements.typeFilterMenu.classList.add("hidden");
    }
  });
  document.querySelectorAll(".nav-item").forEach(link => {
    link.addEventListener("click", () => {
      document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
      link.classList.add("active");
    });
  });
  render();
}

initialize();
