const $ = id => document.getElementById(id);
const state = { user: null, tasks: [], page: "dashboard", authMode: "login" };
const pageCopy = {
  dashboard: ["Dashboard", "Good day", "A little progress each day adds up to big results."],
  tasks: ["All tasks", "Your task list", "Everything you need to keep moving forward."],
  calendar: ["Calendar", "Your schedule", "A date-based view of the tasks you've planned."],
  analytics: ["Analytics", "Your progress", "A clear picture of what you've accomplished."],
  important: ["Important", "Your priorities", "The tasks you've marked as important."],
  completed: ["Completed", "Well done", "A record of the steps you've completed."]
};

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[c]);
}
function icons() { if (window.lucide) lucide.createIcons(); }
let toastTimer;
function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.remove("show"), 2600);
}
async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && !url.includes("/api/auth/")) showAuth();
    throw new Error(data.message || "Request failed. Please try again.");
  }
  return data;
}
function showAuth() {
  $("appShell").hidden = true;
  $("authScreen").hidden = false;
  setAuthMode("login");
}
function showApp(user) {
  state.user = user;
  $("authScreen").hidden = true;
  $("appShell").hidden = false;
  const initial = (user.name || "U").charAt(0).toUpperCase();
  $("userName").textContent = user.name;
  $("userEmail").textContent = user.email;
  $("userAvatar").textContent = initial;
  $("topAvatar").textContent = initial;
  $("pageTitle").innerHTML = `Good day, ${escapeHTML(user.name.split(" ")[0])} <span class="title-spark">✦</span>`;
  icons();
}
function setAuthMode(mode) {
  state.authMode = mode;
  const register = mode === "register";
  $("authTitle").textContent = register ? "Create your space." : "Welcome back.";
  $("authSubtitle").textContent = register ? "A calmer way to organize your day starts here." : "Sign in and pick up where you left off.";
  $("nameField").hidden = !register;
  $("authName").required = register;
  $("authPassword").autocomplete = register ? "new-password" : "current-password";
  $("authSubmit").innerHTML = register ? 'Create account <i data-lucide="arrow-right"></i>' : 'Sign in <i data-lucide="arrow-right"></i>';
  $("authSwitchText").textContent = register ? "Already have an account?" : "New to TaskFlow?";
  $("authSwitch").textContent = register ? "Sign in" : "Create an account";
  icons();
}
$("authSwitch").addEventListener("click", () => setAuthMode(state.authMode === "login" ? "register" : "login"));
$("authForm").addEventListener("submit", async event => {
  event.preventDefault();
  const register = state.authMode === "register";
  const payload = { email: $("authEmail").value.trim(), password: $("authPassword").value };
  if (register) payload.name = $("authName").value.trim();
  const button = $("authSubmit");
  button.disabled = true;
  try {
    const data = await api(`/api/auth/${register ? "register" : "login"}`, { method: "POST", body: JSON.stringify(payload) });
    showApp(data.user);
    await loadTasks();
    toast(register ? "Your TaskFlow account is ready." : "Welcome back.");
  } catch (error) { toast(error.message); }
  finally { button.disabled = false; }
});
$("logoutBtn").addEventListener("click", async () => {
  try { await api("/api/auth/logout", { method: "POST", body: "{}" }); } catch (_) {}
  state.user = null; state.tasks = []; showAuth();
});

function localDate(date = new Date()) {
  const y = date.getFullYear(), m = String(date.getMonth() + 1).padStart(2, "0"), d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function parseDate(value) {
  if (!value) return null;
  const [y,m,d] = value.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date : null;
}
function dateLabel(value) {
  const date = parseDate(value);
  return date ? date.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "No due date";
}
function overdue(task) { return task.status !== "completed" && task.dueDate && task.dueDate < localDate(); }
function dueLabel(task) {
  if (!task.dueDate) return "";
  if (task.status !== "completed" && task.dueDate < localDate()) return `Overdue · ${dateLabel(task.dueDate)}`;
  if (task.dueDate === localDate()) return "Due today";
  return dateLabel(task.dueDate);
}
async function loadTasks() {
  const data = await api("/api/tasks");
  state.tasks = data.tasks;
  render();
}
function pageTasks() {
  const search = $("searchInput").value.trim().toLowerCase();
  const priority = $("priorityFilter").value;
  return state.tasks.filter(task => {
    const text = `${task.title} ${task.description || ""} ${task.category || ""}`.toLowerCase();
    if (search && !text.includes(search)) return false;
    if (priority !== "all" && task.priority !== priority) return false;
    if (state.page === "dashboard") return task.status !== "completed";
    if (state.page === "important") return task.important && task.status !== "completed";
    if (state.page === "completed") return task.status === "completed";
    if (state.page === "calendar") return Boolean(task.dueDate);
    return true;
  }).sort((a,b) => {
    if (a.status === "completed" && b.status !== "completed") return 1;
    if (b.status === "completed" && a.status !== "completed") return -1;
    const rank = { high:0, medium:1, low:2 };
    return rank[a.priority] - rank[b.priority] || (a.dueDate || "9999").localeCompare(b.dueDate || "9999");
  });
}
function renderStats() {
  const all = state.tasks, done = all.filter(t => t.status === "completed").length;
  const progress = all.filter(t => t.status === "progress").length;
  const late = all.filter(overdue).length;
  $("totalTasks").textContent = all.length;
  $("progressTasks").textContent = progress;
  $("completedTasks").textContent = done;
  $("overdueTasks").textContent = late;
  $("navCount").textContent = all.filter(t => t.status !== "completed").length;
  const percent = all.length ? Math.round(done / all.length * 100) : 0;
  $("productivityPercent").textContent = `${percent}%`;
  $("productivityBar").style.width = `${percent}%`;
  $("completedSummary").textContent = `${done} of ${all.length} done`;
  $("productivityMessage").textContent = percent === 100 && all.length ? "Everything complete!" : percent >= 50 ? "You're making great progress." : "Every small step counts.";
  renderChart();
}
function taskProgress(task) {
  if (task.steps?.length) return Math.round(task.steps.filter(step => step.completed).length / task.steps.length * 100);
  return task.status === "completed" ? 100 : 0;
}
function renderTasks() {
  const list = pageTasks();
  const labels = { dashboard:"My tasks", tasks:"All tasks", calendar:"Scheduled tasks", analytics:"Task overview", important:"Important tasks", completed:"Completed tasks" };
  $("taskHeading").textContent = labels[state.page];
  $("taskSubheading").textContent = `${list.length} ${list.length === 1 ? "task" : "tasks"} shown`;
  $("taskList").hidden = list.length === 0;
  $("emptyState").hidden = list.length !== 0;
  $("taskList").innerHTML = list.map(task => {
    const id = escapeHTML(task._id);
    return `<div class="task-item ${task.status === "completed" ? "is-completed" : ""}">
      <input class="task-check ${task.steps?.length ? "task-check-hidden" : ""}" type="checkbox" data-action="toggle" data-id="${id}" aria-label="Mark task complete" ${task.status === "completed" ? "checked" : ""}>
      <div class="task-details"><div class="task-title">${escapeHTML(task.title)}</div>
      ${task.description ? `<div class="task-description">${escapeHTML(task.description)}</div>` : ""}
      <div class="task-meta"><span class="priority ${escapeHTML(task.priority)}">${escapeHTML(task.priority)}</span><span class="category-label">${escapeHTML(task.category)}</span>
      ${task.dueDate ? `<span class="task-date ${overdue(task) ? "overdue" : ""}"><i data-lucide="calendar-days"></i>${escapeHTML(dueLabel(task))}</span>` : ""}
      ${task.important ? '<span class="category-label">★ Important</span>' : ""}</div>
      ${task.steps?.length ? `<div class="task-progress"><div class="task-progress-label"><span>${task.steps.filter(step => step.completed).length}/${task.steps.length} steps completed</span><strong>${taskProgress(task)}%</strong></div><div class="progress-track"><span style="width:${taskProgress(task)}%"></span></div><div class="task-steps">${task.steps.map((step,index)=>`<label class="task-step ${step.completed ? "done" : ""}"><input type="checkbox" data-action="step" data-id="${id}" data-step="${index}" ${step.completed ? "checked" : ""}><span>${escapeHTML(step.text)}</span></label>`).join("")}</div></div>` : ""}</div>
      <div class="task-actions"><button class="task-action" data-action="edit" data-id="${id}" aria-label="Edit task"><i data-lucide="pencil"></i></button><button class="task-action delete" data-action="delete" data-id="${id}" aria-label="Delete task"><i data-lucide="trash-2"></i></button></div>
    </div>`;
  }).join("");
  icons();
}
function renderUpcoming() {
  const list = state.tasks.filter(t => t.dueDate && t.dueDate >= localDate() && t.status !== "completed").sort((a,b) => a.dueDate.localeCompare(b.dueDate)).slice(0,4);
  $("upcomingList").innerHTML = list.length ? list.map(t => {
    const d = parseDate(t.dueDate);
    return `<div class="upcoming-item"><div class="date-box"><strong>${d.getDate()}</strong><span>${d.toLocaleDateString("en-US",{month:"short"})}</span></div><div class="upcoming-details"><strong>${escapeHTML(t.title)}</strong><span>${escapeHTML(t.category)} · ${escapeHTML(t.priority)} priority</span></div></div>`;
  }).join("") : '<div class="empty-state"><p>No upcoming deadlines. You are all caught up.</p></div>';
}
function renderChart() {
  const today = new Date(), start = new Date(today);
  start.setHours(0,0,0,0); start.setDate(today.getDate() - 6);
  const days = Array.from({length:7}, (_,i) => {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const key = localDate(d);
    const count = state.tasks.filter(t => t.status === "completed" && t.completedAt && localDate(new Date(t.completedAt)) === key).length;
    return { label:d.toLocaleDateString("en-US",{weekday:"short"}), count, today:key === localDate() };
  });
  const max = Math.max(1, ...days.map(d => d.count));
  $("weeklyChart").innerHTML = days.map(d => `<div class="chart-column" title="${d.count} completed"><div class="chart-bar-wrap"><div class="chart-bar ${d.today ? "today" : ""}" style="height:${d.count ? Math.max(10,d.count/max*100) : 5}%"></div></div><span class="chart-label">${d.label}</span></div>`).join("");
}
function render() { renderStats(); renderTasks(); renderUpcoming(); icons(); }
function navigate(page) {
  state.page = page;
  document.querySelectorAll(".nav-link").forEach(b => b.classList.toggle("active", b.dataset.page === page));
  const [crumb,title,subtitle] = pageCopy[page];
  $("crumbPage").textContent = crumb;
  if (page === "dashboard") $("pageTitle").innerHTML = `Good day, ${escapeHTML(state.user.name.split(" ")[0])} <span class="title-spark">✦</span>`;
  else $("pageTitle").textContent = title;
  $("pageSubtitle").textContent = subtitle;
  $("searchInput").value = "";
  $("priorityFilter").value = "all";
  render();
}
document.querySelectorAll(".nav-link").forEach(button => button.addEventListener("click", () => {
  navigate(button.dataset.page); $("sidebar").classList.remove("open");
}));
$("searchInput").addEventListener("input", renderTasks);
$("priorityFilter").addEventListener("change", renderTasks);

function addStepInput(value = "", completed = false) {
  const row = document.createElement("div");
  row.className = "step-input-row";
  row.innerHTML = `<input class="step-input" maxlength="120" placeholder="e.g. Research the topic" value="${escapeHTML(value)}"><button type="button" class="icon-btn remove-step" aria-label="Remove step"><i data-lucide="x"></i></button>`;
  row.querySelector(".step-input").dataset.completed = String(completed);
  row.querySelector(".remove-step").addEventListener("click", () => row.remove());
  $("stepInputs").appendChild(row);
  icons();
}
function openModal(task = null) {
  $("taskForm").reset();
  $("taskId").value = task?._id || "";
  $("modalTitle").textContent = task ? "Edit task" : "Create a task";
  $("saveTaskBtn").textContent = task ? "Save changes" : "Create task";
  $("taskName").value = task?.title || "";
  $("taskDescription").value = task?.description || "";
  $("taskPriority").value = task?.priority || "medium";
  $("taskStatus").value = task?.status || "pending";
  $("taskCategory").value = task?.category || "Personal";
  $("taskDate").value = task?.dueDate || "";
  $("taskImportant").checked = Boolean(task?.important);
  $("stepInputs").innerHTML = "";
  (task?.steps || []).forEach(step => addStepInput(step.text, step.completed));
  $("taskModal").classList.add("open");
  $("taskModal").setAttribute("aria-hidden","false");
  document.body.style.overflow = "hidden";
  $("taskName").focus();
}
function closeModal() {
  $("taskModal").classList.remove("open");
  $("taskModal").setAttribute("aria-hidden","true");
  document.body.style.overflow = "";
}
$("addTaskBtn").addEventListener("click", () => openModal());
$("addStepBtn").addEventListener("click", () => addStepInput());
$("emptyAddBtn").addEventListener("click", () => openModal());
$("closeModal").addEventListener("click", closeModal);
$("cancelModal").addEventListener("click", closeModal);
$("taskModal").addEventListener("click", e => { if (e.target === $("taskModal")) closeModal(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") { closeModal(); closeProfileModal(); } });

$("taskForm").addEventListener("submit", async event => {
  event.preventDefault();
  const id = $("taskId").value;
  const payload = {
    title: $("taskName").value.trim(),
    description: $("taskDescription").value.trim(),
    priority: $("taskPriority").value,
    status: $("taskStatus").value,
    category: $("taskCategory").value,
    dueDate: $("taskDate").value,
    important: $("taskImportant").checked,
    steps: [...document.querySelectorAll("#stepInputs .step-input")].map(input => ({ text: input.value.trim(), completed: input.dataset.completed === "true" })).filter(step => step.text)
  };
  const button = $("saveTaskBtn");
  button.disabled = true;
  try {
    await api(id ? `/api/tasks/${encodeURIComponent(id)}` : "/api/tasks", {
      method: id ? "PATCH" : "POST", body: JSON.stringify(payload)
    });
    closeModal();
    await loadTasks();
    toast(id ? "Task updated." : "Task created.");
  } catch (error) { toast(error.message); }
  finally { button.disabled = false; }
});
$("taskList").addEventListener("click", async event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const task = state.tasks.find(t => t._id === button.dataset.id);
  if (!task) return;
  if (button.dataset.action === "edit") openModal(task);
  if (button.dataset.action === "delete") {
    if (!confirm(`Delete "${task.title}"? This cannot be undone.`)) return;
    try {
      await api(`/api/tasks/${encodeURIComponent(task._id)}`, { method:"DELETE" });
      await loadTasks(); toast("Task deleted.");
    } catch (error) { toast(error.message); }
  }
});
$("taskList").addEventListener("change", async event => {
  const control = event.target;
  const action = control.dataset.action;
  if (action !== "toggle" && action !== "step") return;
  const task = state.tasks.find(t => t._id === control.dataset.id);
  if (!task) return;
  control.disabled = true;
  try {
    if (action === "step") {
      await api(`/api/tasks/${encodeURIComponent(task._id)}/steps/${control.dataset.step}`, {
        method: "PATCH", body: JSON.stringify({ completed: control.checked })
      });
    } else {
      await api(`/api/tasks/${encodeURIComponent(task._id)}`, {
        method: "PATCH", body: JSON.stringify({ status: control.checked ? "completed" : "pending" })
      });
    }
    await loadTasks();
    toast(action === "step" ? "Step progress saved." : control.checked ? "Task completed." : "Task moved back to to-do.");
  } catch (error) { control.checked = !control.checked; toast(error.message); }
});

$("viewAllBtn").addEventListener("click", () => navigate("tasks"));
$("menuToggle").addEventListener("click", () => $("sidebar").classList.toggle("open"));


function closeProfileModal() {
  $("profileModal").classList.remove("open");
  $("profileModal").setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}
$("editProfileBtn").addEventListener("click", () => {
  $("profileName").value = state.user?.name || "";
  $("profileModal").classList.add("open");
  $("profileModal").setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  $("profileName").focus();
});
$("closeProfileModal").addEventListener("click", closeProfileModal);
$("cancelProfileModal").addEventListener("click", closeProfileModal);
$("profileModal").addEventListener("click", event => { if (event.target === $("profileModal")) closeProfileModal(); });
$("profileForm").addEventListener("submit", async event => {
  event.preventDefault();
  const button = $("saveProfileBtn");
  button.disabled = true;
  try {
    const data = await api("/api/auth/profile", { method: "PATCH", body: JSON.stringify({ name: $("profileName").value.trim() }) });
    state.user = data.user;
    showApp(data.user);
    closeProfileModal();
    toast("Your display name was updated.");
  } catch (error) { toast(error.message); }
  finally { button.disabled = false; }
});

async function boot() {
  $("todayDate").textContent = new Date().toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",year:"numeric"});
  $("year").textContent = new Date().getFullYear();
  setAuthMode("login");
  try {
    const data = await api("/api/auth/me");
    showApp(data.user);
    await loadTasks();
  } catch (_) {
    showAuth();
  }
}
boot();
