const categories = ["Food", "Travel", "Shopping", "Bills", "Study", "Health", "Fun", "Other"];

// Everything we last got from the backend
let expenses = [];
let budgets = [];
let goals = [];
let justAdded = ""; // category of the newest expense, so its sticker can pop

// ---------- Small helpers ----------

const get = (id) => document.getElementById(id);

// Make an element with a class and some text
function make(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text || "";
  return element;
}

// A line with something on the left and something on the right
function makeRow(left, right, extraClass) {
  const row = make("div", "row " + (extraClass || ""));
  row.append(make("span", "", left), make("span", "", right));
  return row;
}

// 13000 becomes ₹13,000
function rupees(number) {
  return "₹" + number.toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

// A Date becomes text like 2026-12-25
function dateText(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return date.getFullYear() + "-" + month + "-" + day;
}
const today = () => dateText(new Date());

// 2026-12-25 becomes 25 Dec
function niceDate(text) {
  return new Date(text + "T00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

// "2026-12" moved by -1 becomes "2026-11"
function moveMonth(month, by) {
  const [year, number] = month.split("-").map(Number);
  return dateText(new Date(year, number - 1 + by, 1)).slice(0, 7);
}

function monthName(month, style) {
  return new Date(month + "-01T00:00").toLocaleDateString("en-IN", { month: style });
}

function sum(list) {
  let total = 0;
  for (const expense of list) total += expense.amount;
  return total;
}

const inMonth = (month) => expenses.filter((e) => e.date.startsWith(month));
const onDate = (date) => expenses.filter((e) => e.date === date);
const inCategory = (list, name) => list.filter((e) => e.category === name);

// ---------- Talking to the backend ----------

// Ask for data. If nobody is logged in, go to the login page
async function load(url) {
  const response = await fetch(url);
  if (response.status === 401) location.href = "login.html";
  if (!response.ok) throw new Error("Could not load " + url);
  return response.json();
}

// Send data. Gives back an error message, or "" if it worked
async function send(method, url, data) {
  const response = await fetch(url, {
    method: method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  return response.ok ? "" : (await response.json()).error;
}

async function remove(url, name) {
  if (!confirm("Delete " + name + "?")) return;
  await fetch(url, { method: "DELETE" });
  loadPage();
}

async function loadPage() {
  expenses = await load("/api/expenses");
  budgets = await load("/api/budgets");
  goals = await load("/api/goals");
  get("me").textContent = (await load("/api/me")).username;
  drawPage();
}

// ---------- Drawing the journal ----------

function drawPage() {
  if (!get("month").value) get("month").value = today().slice(0, 7);
  const month = get("month").value;
  const list = inMonth(month);
  drawNotes(month, list);
  drawStickers(list);
  drawWeek();
  drawBudgets(list);
  drawGoals();
  drawHabits(month, list);
  drawExpenses(list);
}

// Heading, receipt and yellow note
function drawNotes(month, list) {
  const name = monthName(month, "long");
  const over = budgets.filter((b) => sum(inCategory(list, b.category)) > b.amount);

  if (list.length === 0) get("title").textContent = "A fresh page for " + name;
  else if (over.length > 0) get("title").textContent = name + " needs a little care";
  else get("title").textContent = name + ", so far so good!";

  get("spentLabel").textContent = "Spent in " + name;
  get("total").textContent = rupees(sum(list));
  if (budgets.length === 0) get("subtitle").textContent = "No budgets yet. Add one on the next tab";
  else if (over.length > 0) get("subtitle").textContent = "Over budget: " + over.map((b) => b.category).join(", ");
  else get("subtitle").textContent = "Inside every budget";

  // This month shows today. An older month shows its last day with spending
  const thisMonth = month === today().slice(0, 7);
  const date = thisMonth || list.length === 0 ? today() : list[0].date;
  const bought = list.filter((e) => e.date === date);
  get("receiptTitle").textContent = date === today() ? "Today’s receipt" : niceDate(date);

  get("receipt").innerHTML = "";
  if (bought.length === 0) get("receipt").append(make("div", "", "Nothing yet!"));
  for (const expense of bought.slice(0, 4)) {
    get("receipt").append(makeRow(expense.note, rupees(expense.amount)));
  }
  if (bought.length > 4) get("receipt").append(make("div", "", "and " + (bought.length - 4) + " more"));
  get("receipt").append(makeRow("Total", rupees(sum(bought)), "sum"));
}

// ---------- Stickers ----------

// Where each sticker was dragged to. This is only decoration,
// so it is kept in the browser and not in the database
const phone = () => (innerWidth <= 860 ? " on phone" : ""); // phones get their own positions
let moved = {};
try { moved = JSON.parse(localStorage.getItem("stickers")) || {}; } catch {}

function saveMoved() {
  try { localStorage.setItem("stickers", JSON.stringify(moved)); } catch {}
}

function drawStickers(list) {
  const box = get("stickers");
  const total = sum(list);
  box.innerHTML = "";
  if (total === 0) box.append(make("p", "", "Add an expense and your first sticker appears here."));

  const rows = categories
    .map((name) => ({ name, spent: sum(inCategory(list, name)) }))
    .filter((row) => row.spent > 0)
    .sort((a, b) => b.spent - a.spent);

  for (const { name, spent } of rows) {
    // The sticker's area follows the money. 60 and 200 keep it readable
    const size = Math.max(60, Math.min(200, Math.sqrt((spent / total) * 62000)));
    const sticker = make("button", "sticker" + (name === justAdded ? " new" : ""));
    sticker.innerHTML =
      '<svg viewBox="0 0 160 146" width="' + size + '" height="' + size * 0.91 + '" aria-hidden="true">' +
      '<g stroke="#2a2550" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">' + drawings[name] + "</g></svg>";
    sticker.append(make("span", "", name + " " + rupees(spent)));
    makeDraggable(sticker, name, () => openPeek(name, inCategory(list, name)));
    box.append(sticker);
  }
  justAdded = "";
}

// Drag to move, tap to open
function makeDraggable(sticker, category, onTap) {
  const name = category + phone();
  let start = null;
  let dragged = false;
  const place = () => {
    const [x, y] = moved[name] || [0, 0];
    sticker.style.transform = "translate(" + x + "px, " + y + "px)";
  };
  place();

  sticker.addEventListener("pointerdown", (event) => {
    const [x, y] = moved[name] || [0, 0];
    const home = sticker.getBoundingClientRect();
    const page = get("stickers").getBoundingClientRect();
    // How far it may go before leaving the sticker area
    start = {
      x: event.clientX - x, y: event.clientY - y,
      left: page.left - home.left + x, right: page.right - home.right + x,
      top: page.top - home.top + y, bottom: page.bottom - home.bottom + y
    };
    dragged = false;
    sticker.setPointerCapture(event.pointerId);
  });
  sticker.addEventListener("pointermove", (event) => {
    if (!start) return;
    const [oldX, oldY] = moved[name] || [0, 0];
    const x = Math.max(start.left, Math.min(start.right, event.clientX - start.x));
    const y = Math.max(start.top, Math.min(start.bottom, event.clientY - start.y));
    if (!dragged && Math.hypot(x - oldX, y - oldY) < 6) return; // too small to be a drag
    dragged = true;
    moved[name] = [x, y];
    place();
  });
  const stop = () => {
    if (dragged) saveMoved();
    start = null;
  };
  sticker.addEventListener("pointerup", stop);
  sticker.addEventListener("pointercancel", stop);
  sticker.addEventListener("click", () => {
    if (!dragged) onTap();
    dragged = false;
  });
}

// The pop-up note
function openPeek(title, list) {
  get("peekTitle").textContent = title;
  get("peekList").innerHTML = "";
  if (list.length === 0) get("peekList").append(make("p", "", "Nothing spent. Well done!"));
  for (const expense of list) {
    get("peekList").append(makeRow(expense.note + ", " + niceDate(expense.date), rupees(expense.amount)));
  }
  if (list.length > 0) get("peekList").append(makeRow("Total", rupees(sum(list))));
  get("peek").showModal();
}

// ---------- No-spend week ----------

function drawWeek() {
  const monday = new Date();
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));

  let stars = 0;
  get("week").innerHTML = "";
  ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].forEach((name, i) => {
    const date = dateText(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i));
    const bought = onDate(date);
    const later = date > today();
    const star = !later && bought.length === 0;
    if (star) stars++;

    const day = make("button", "day" + (star ? " star" : "") + (later ? " later" : ""));
    day.append(make("div", "", name), make("div", "", star ? "★" : later ? "" : "•"));
    day.setAttribute("aria-label", name + (star ? ", no spending" : later ? ", not yet" : ", spent " + rupees(sum(bought))));
    day.disabled = later;
    day.addEventListener("click", () => openPeek(name + ", " + niceDate(date), bought));
    get("week").append(day);
  });
  get("weekText").textContent = stars + (stars === 1 ? " star" : " stars") + " this week. A day with no spending earns one.";
}

// ---------- Budgets and goals ----------

function makeTrack(percent, colour) {
  const fill = make("div", "");
  fill.style.width = Math.min(100, percent) + "%";
  fill.style.backgroundColor = colour;
  const track = make("div", "track");
  track.append(fill);
  return track;
}

function drawBudgets(list) {
  get("budgetList").innerHTML = "";
  for (const name of categories) {
    const spent = sum(inCategory(list, name));
    const budget = budgets.find((b) => b.category === name)?.amount;

    let text = rupees(spent) + " spent, no limit set";
    if (budget && spent > budget) text = "Over by " + rupees(spent - budget);
    else if (budget) text = rupees(budget - spent) + " left, " + rupees(spent) + " spent";

    const label = make("div", "");
    label.append(make("strong", "", name), make("small", "", text));

    const input = make("input", "");
    input.type = "number";
    input.placeholder = "Limit";
    input.setAttribute("aria-label", name + " budget");
    if (budget) input.value = budget;
    input.addEventListener("change", async () => {
      get("budgetMessage").textContent = await send("PUT", "/api/budgets/" + name, { amount: input.value });
      loadPage();
    });

    const row = make("div", budget && spent > budget ? "budget over" : "budget");
    row.append(label, input, makeTrack(budget ? (spent / budget) * 100 : 0, "var(--" + name + ")"));
    get("budgetList").append(row);
  }
}

function drawGoals() {
  get("goalList").innerHTML = "";
  if (goals.length === 0) get("goalList").append(make("p", "", "What would you love to have? Add your first goal below."));
  for (const goal of goals) {
    const left = goal.target - goal.saved;

    const input = make("input", "");
    input.type = "number";
    input.placeholder = "Amount";
    input.setAttribute("aria-label", "Amount to save for " + goal.name);

    const saveButton = make("button", "main", "Save");
    saveButton.addEventListener("click", async () => {
      const error = await send("PUT", "/api/goals/" + goal.id, { amount: input.value });
      get("goalMessage").textContent = error;
      if (error) return;
      if (left > 0 && Number(input.value) >= left) throwConfetti();
      loadPage();
    });
    const deleteButton = make("button", "", "Delete");
    deleteButton.addEventListener("click", () => remove("/api/goals/" + goal.id, goal.name));

    const controls = make("div", "controls");
    controls.append(input, saveButton, deleteButton);

    const box = make("div", "goal");
    box.append(
      makeRow(goal.name, rupees(goal.saved) + " of " + rupees(goal.target)),
      makeTrack((goal.saved / goal.target) * 100, "var(--mint)"),
      make("small", "", left > 0 ? rupees(left) + " to go" : "You did it!"),
      controls
    );
    get("goalList").append(box);
  }
}

function throwConfetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < 60; i++) {
    const piece = make("div", "confetti");
    piece.style.left = Math.random() * 100 + "vw";
    piece.style.background = "var(--" + categories[i % 8] + ")";
    piece.style.animationDelay = Math.random() * 0.8 + "s";
    document.body.append(piece);
    setTimeout(() => piece.remove(), 3600);
  }
}

// ---------- Habits and the full list ----------

function drawHabits(month, list) {
  const facts = [];
  const total = sum(list);
  const lastMonth = moveMonth(month, -1);
  const before = sum(inMonth(lastMonth));

  if (total > 0) {
    const biggest = list.reduce((a, b) => (b.amount > a.amount ? b : a));
    facts.push([biggest.note + " for " + rupees(biggest.amount), "was the biggest expense."]);
    const small = list.filter((e) => e.amount < 100);
    if (small.length > 0) facts.push([rupees(sum(small)) + " in small buys", "from " + small.length + " under ₹100."]);
  }
  if (total > 0 && before > 0) {
    const change = total - before;
    facts.push([rupees(Math.abs(change)) + (change >= 0 ? " more" : " less"), "than the whole of " + monthName(lastMonth, "long") + "."]);
  }

  get("facts").innerHTML = "";
  if (facts.length === 0) facts.push(["Nothing to notice yet", "Add a few expenses first."]);
  for (const [big, small] of facts) {
    const fact = make("div", "");
    fact.append(make("strong", "", big), make("span", "", small));
    get("facts").append(fact);
  }

  // getDay() gives 0 for Sunday, 1 for Monday and so on
  drawBars("weekdays", ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, i) =>
    [day, sum(list.filter((e) => new Date(e.date + "T00:00").getDay() === (i + 1) % 7))]));
  drawBars("months", [-5, -4, -3, -2, -1, 0].map((by) => moveMonth(month, by)).map((m) =>
    [monthName(m, "short"), sum(inMonth(m))]));
}

function drawBars(id, rows) {
  const biggest = Math.max(...rows.map((row) => row[1]), 1);
  get(id).innerHTML = "";
  for (const [label, value] of rows) {
    const fill = make("i", "");
    fill.style.width = "calc((100% - 90px) * " + value / biggest + ")";
    const strip = make("div", "");
    strip.append(fill, make("span", "", rupees(value)));
    const bar = make("div", "bar");
    bar.append(make("span", "", label), strip);
    get(id).append(bar);
  }
}

function drawExpenses(list) {
  const search = get("search").value.trim().toLowerCase();
  const found = list.filter((e) => (e.note + " " + e.category).toLowerCase().includes(search));

  get("list").innerHTML = "";
  if (found.length === 0) get("list").textContent = search ? "Nothing matches your search." : "No expenses this month.";
  for (const expense of found) {
    const dot = make("span", "dot");
    dot.style.background = "var(--" + expense.category + ")";
    const info = make("div", "info", expense.note);
    info.append(make("small", "", expense.category + ", " + niceDate(expense.date)));
    const button = make("button", "small", "Delete");
    button.setAttribute("aria-label", "Delete " + expense.note);
    button.addEventListener("click", () => remove("/api/expenses/" + expense.id, expense.note));
    const item = make("li", "");
    item.append(dot, info, make("strong", "", rupees(expense.amount)), button);
    get("list").append(item);
  }
}

// ---------- When someone uses the journal ----------

// "momos 80" becomes a note (momos) and an amount (80)
function readQuick(text) {
  const numbers = text.match(/\d[\d,]*(\.\d+)?/g);
  if (!numbers) return null;
  const last = numbers[numbers.length - 1];
  const at = text.lastIndexOf(last);
  const note = (text.slice(0, at) + " " + text.slice(at + last.length)).replace(/₹|\brs\.?(?=\s|$)/gi, "").replace(/\s+/g, " ").trim();
  return { note: note.charAt(0).toUpperCase() + note.slice(1), amount: Number(last.replaceAll(",", "")) };
}

get("form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const quick = readQuick(get("quick").value);
  if (!quick || !quick.note) {
    get("message").textContent = "Write what it was and the price, like: momos 80";
    return;
  }
  const category = get("category").value || guessCategory(quick.note);
  const date = get("date").value;
  const error = await send("POST", "/api/expenses", { note: quick.note, amount: quick.amount, category, date });
  get("message").textContent = error;
  if (error) return;

  get("form").reset();
  get("date").value = today();
  get("month").value = date.slice(0, 7);
  justAdded = category;
  loadPage();
});

get("goalForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const error = await send("POST", "/api/goals", { name: get("goalName").value, target: get("goalTarget").value });
  get("goalMessage").textContent = error;
  if (error) return;
  get("goalForm").reset();
  loadPage();
});

// Turn to a page. The name after # in the address remembers which one is open
function turnTo(name) {
  for (const spread of document.querySelectorAll(".spread")) spread.classList.toggle("open", spread.id === name);
  for (const tab of document.querySelectorAll("nav button")) {
    tab.classList.toggle("open", tab.dataset.page === name);
    tab.setAttribute("aria-pressed", tab.dataset.page === name);
  }
  history.replaceState(null, "", "#" + name);
}
for (const tab of document.querySelectorAll("nav button")) {
  tab.addEventListener("click", () => turnTo(tab.dataset.page));
}

get("tidy").addEventListener("click", () => { moved = {}; saveMoved(); drawPage(); });
get("peekClose").addEventListener("click", () => get("peek").close());
get("month").addEventListener("change", drawPage);
get("search").addEventListener("input", drawPage);
get("logout").addEventListener("click", async () => {
  await fetch("/api/logout", { method: "POST" });
  location.href = "login.html";
});

// ---------- Start ----------

for (const name of categories) get("category").append(new Option(name));
get("date").value = today();
turnTo(["plans", "habits"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "today");
loadPage();
