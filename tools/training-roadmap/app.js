(function () {
  const data = window.SCANBIM_DATA;
  const storageKey = "scanbim-roadmap-progress-v1";
  const defaultState = { tasks: {}, notes: {}, expandedWeeks: {}, view: "calendar" };
  const state = loadState();

  const refs = {
    calendarRoot: document.getElementById("calendarRoot"),
    architectureRoot: document.getElementById("architectureRoot"),
    testsRoot: document.getElementById("testsRoot"),
    resourcesRoot: document.getElementById("resourcesRoot"),
    searchInput: document.getElementById("searchInput"),
    weekFilter: document.getElementById("weekFilter"),
    statusFilter: document.getElementById("statusFilter"),
    resourceSearch: document.getElementById("resourceSearch"),
    totalProgressText: document.getElementById("totalProgressText"),
    totalProgressBar: document.getElementById("totalProgressBar"),
    todayStatus: document.getElementById("todayStatus"),
    emptyState: document.getElementById("emptyState"),
    toast: document.getElementById("toast"),
    promptDialog: document.getElementById("promptDialog"),
    promptDialogTitle: document.getElementById("promptDialogTitle"),
    promptText: document.getElementById("promptText"),
    copyPromptBtn: document.getElementById("copyPromptBtn"),
    copyStatus: document.getElementById("copyStatus"),
    expandAllBtn: document.getElementById("expandAllBtn"),
    exportBtn: document.getElementById("exportBtn"),
    importInput: document.getElementById("importInput"),
    resetBtn: document.getElementById("resetBtn"),
    todayBtn: document.getElementById("todayBtn")
  };

  init();

  function init() {
    fillStaticMeta();
    populateWeekFilter();
    bindEvents();
    renderAll();
  }

  function fillStaticMeta() {
    refs.todayStatus.innerHTML = [
      `<span class="eyebrow">Estado del plan</span>`,
      `<strong>${data.meta.criticalMilestone}</strong>`,
      `<p>${data.overview.context[0]}</p>`
    ].join("");
  }

  function populateWeekFilter() {
    data.weeks.forEach((week) => {
      const option = document.createElement("option");
      option.value = String(week.week);
      option.textContent = week.label;
      refs.weekFilter.appendChild(option);
    });
  }

  function bindEvents() {
    refs.searchInput.addEventListener("input", renderCalendar);
    refs.weekFilter.addEventListener("change", renderCalendar);
    refs.statusFilter.addEventListener("change", renderCalendar);
    refs.resourceSearch.addEventListener("input", renderResources);
    refs.todayBtn.addEventListener("click", scrollToToday);
    refs.expandAllBtn.addEventListener("click", toggleAllWeeks);
    refs.exportBtn.addEventListener("click", exportState);
    refs.importInput.addEventListener("change", importState);
    refs.resetBtn.addEventListener("click", resetState);
    refs.copyPromptBtn.addEventListener("click", copyPrompt);

    document.querySelectorAll(".nav-tab").forEach((button) => {
      button.addEventListener("click", () => switchView(button.dataset.view));
    });
  }

  function renderAll() {
    renderCalendar();
    renderArchitecture();
    renderTests();
    renderResources();
    updateProgress();
    switchView(state.view || "calendar");
  }

  function renderCalendar() {
    const search = refs.searchInput.value.trim().toLowerCase();
    const weekValue = refs.weekFilter.value;
    const statusValue = refs.statusFilter.value;
    const groups = groupDaysByWeek();
    const fragments = [];
    let visibleDays = 0;

    groups.forEach(({ week, days }) => {
      const filteredDays = days.filter((day) => matchesFilters(day, search, weekValue, statusValue));
      if (!filteredDays.length) {
        return;
      }

      visibleDays += filteredDays.length;
      const progress = getWeekProgress(filteredDays);
      const isExpanded = Boolean(state.expandedWeeks[week.week]);
      fragments.push(`
        <section class="week-card" data-week="${week.week}">
          <button class="week-card__header" type="button" data-action="toggle-week" data-week="${week.week}" aria-expanded="${isExpanded}">
            <div>
              <span class="eyebrow">Semana ${week.week}</span>
              <h2>${week.label}</h2>
              <p>${week.milestone}</p>
            </div>
            <div class="week-card__status">
              <strong>${progress}%</strong>
              <span>${filteredDays.length} jornadas visibles</span>
            </div>
          </button>
          <div class="week-card__body ${isExpanded ? "is-open" : ""}">
            ${filteredDays.map(renderDayCard).join("")}
          </div>
        </section>
      `);
    });

    refs.calendarRoot.innerHTML = fragments.join("");
    refs.emptyState.hidden = visibleDays > 0;
    attachCalendarEvents();
  }

  function renderDayCard(day) {
    const trainingTasks = createTaskEntries(day, "training");
    const projectTasks = createTaskEntries(day, "project");
    const dayStatus = getDayStatus([...trainingTasks, ...projectTasks]);

    return `
      <article class="day-card" data-day-id="${day.id}">
        <header class="day-card__header">
          <div>
            <span class="eyebrow">Semana ${day.week} · ${day.day}</span>
            <h3>${day.label}</h3>
          </div>
          <div class="day-card__badges">
            <span class="status-pill status-pill--${dayStatus}">${statusLabel(dayStatus)}</span>
            ${day.milestone ? `<span class="milestone-pill">Hito</span>` : ""}
          </div>
        </header>

        <div class="day-card__grid">
          ${renderBlock(day, "training", "Formación", trainingTasks)}
          ${renderBlock(day, "project", "Proyecto", projectTasks)}
        </div>

        <div class="day-card__meta">
          ${renderList("Dependencias", day.dependencies)}
          ${renderList("Entregables del día", [...day.training.deliverables, ...day.project.deliverables])}
          ${renderList("Pruebas del día", day.project.tests || [])}
          ${renderList("Notas y observaciones", day.notes)}
          ${renderList("Advertencias", day.warnings)}
          ${day.milestone ? `<div class="meta-block"><h4>Hito relevante</h4><p>${escapeHtml(day.milestone)}</p></div>` : ""}
        </div>

        <label class="notes-block">
          <span>Notas personales</span>
          <textarea data-action="note" data-day-id="${day.id}" placeholder="Anotaciones, dudas, resultados o bloqueos...">${escapeHtml(state.notes[day.id] || "")}</textarea>
        </label>
      </article>
    `;
  }

  function renderBlock(day, key, label, tasks) {
    const section = day[key];
    return `
      <section class="work-block work-block--${key}">
        <div class="work-block__heading">
          <span class="eyebrow">${label}</span>
          <h4>${escapeHtml(section.title)}</h4>
          <p>${section.duration}</p>
        </div>
        ${renderList("Objetivos", section.objectives)}
        ${renderChecklist(`${day.id}-${key}`, tasks)}
        ${renderList("Instrucciones paso a paso", section.instructions)}
        ${renderResourceTags(section.resources)}
        <div class="meta-block">
          <h4>Prompt para agente IA</h4>
          <button class="inline-button" type="button" data-action="prompt" data-day-id="${day.id}" data-block="${key}">
            Ver y copiar prompt
          </button>
        </div>
        ${renderList("Criterios de terminado", section.completionCriteria)}
      </section>
    `;
  }

  function renderChecklist(groupId, tasks) {
    if (!tasks.length) return "";
    return `
      <div class="meta-block">
        <h4>Tareas</h4>
        <ul class="task-list">
          ${tasks.map((task) => `
            <li>
              <label class="task-item">
                <input type="checkbox" data-action="task" data-task-id="${task.id}" ${task.done ? "checked" : ""}>
                <span>${escapeHtml(task.label)}</span>
              </label>
            </li>
          `).join("")}
        </ul>
      </div>
    `;
  }

  function renderList(title, items) {
    if (!items || !items.length) return "";
    return `
      <div class="meta-block">
        <h4>${title}</h4>
        <ul>
          ${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
        </ul>
      </div>
    `;
  }

  function renderResourceTags(resources) {
    if (!resources || !resources.length) return "";
    const mapped = resources
      .map((label) => data.resources.find((resource) => resource.label === label))
      .filter(Boolean);
    if (!mapped.length) return "";

    return `
      <div class="meta-block">
        <h4>Recursos y URLs</h4>
        <div class="resource-tags">
          ${mapped.map((resource) => `
            <a href="${resource.url}" target="_blank" rel="noreferrer noopener" class="resource-chip">
              <span>${escapeHtml(resource.label)}</span>
              <small>${escapeHtml(resource.category)}</small>
            </a>
          `).join("")}
        </div>
      </div>
    `;
  }

  function renderArchitecture() {
    refs.architectureRoot.innerHTML = `
      <div class="overview-grid">
        ${renderOverviewCard("Contexto general", data.overview.context)}
        ${renderOverviewCard("Objetivos finales", data.overview.finalObjectives)}
        ${renderOverviewCard("Limitaciones del MVP", data.overview.mvpLimitations)}
        ${renderOverviewCard("Responsabilidades del usuario", data.overview.userResponsibilities)}
        ${renderOverviewCard("Tareas que puede realizar el agente", data.overview.agentResponsibilities)}
        ${renderOverviewCard("Mejoras futuras", data.overview.futureImprovements)}
      </div>
      <div class="architecture-stack">
        ${data.architecture.map((section) => `
          <article class="architecture-card">
            <h3>${escapeHtml(section.title)}</h3>
            <ul>${section.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
          </article>
        `).join("")}
      </div>
    `;
  }

  function renderTests() {
    refs.testsRoot.innerHTML = data.tests.map((group) => `
      <article class="test-card">
        <span class="eyebrow">${escapeHtml(group.area)}</span>
        <h3>Pruebas obligatorias</h3>
        <ul>${group.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      </article>
    `).join("");
  }

  function renderResources() {
    const query = refs.resourceSearch.value.trim().toLowerCase();
    const filtered = data.resources.filter((resource) => {
      const haystack = `${resource.category} ${resource.label} ${resource.note}`.toLowerCase();
      return !query || haystack.includes(query);
    });

    refs.resourcesRoot.innerHTML = filtered.map((resource) => `
      <article class="resource-card">
        <span class="eyebrow">${escapeHtml(resource.category)}</span>
        <h3>${escapeHtml(resource.label)}</h3>
        <p>${escapeHtml(resource.note)}</p>
        <a href="${resource.url}" target="_blank" rel="noreferrer noopener">Abrir recurso</a>
      </article>
    `).join("");
  }

  function renderOverviewCard(title, items) {
    return `
      <article class="overview-card">
        <h3>${title}</h3>
        <ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      </article>
    `;
  }

  function attachCalendarEvents() {
    refs.calendarRoot.querySelectorAll("[data-action='toggle-week']").forEach((button) => {
      button.addEventListener("click", () => {
        const week = button.dataset.week;
        state.expandedWeeks[week] = !state.expandedWeeks[week];
        persist();
        renderCalendar();
      });
    });

    refs.calendarRoot.querySelectorAll("[data-action='task']").forEach((input) => {
      input.addEventListener("change", () => {
        state.tasks[input.dataset.taskId] = input.checked;
        persist();
        updateProgress();
        renderCalendar();
      });
    });

    refs.calendarRoot.querySelectorAll("[data-action='note']").forEach((textarea) => {
      textarea.addEventListener("input", () => {
        state.notes[textarea.dataset.dayId] = textarea.value;
        persist();
      });
    });

    refs.calendarRoot.querySelectorAll("[data-action='prompt']").forEach((button) => {
      button.addEventListener("click", () => openPrompt(button.dataset.dayId, button.dataset.block));
    });
  }

  function createTaskEntries(day, block) {
    return day[block].tasks.map((task, index) => {
      const id = `${day.id}-${block}-${index}`;
      return { id, label: task, done: Boolean(state.tasks[id]) };
    });
  }

  function getDayStatus(tasks) {
    if (!tasks.length) return "pending";
    const done = tasks.filter((task) => task.done).length;
    if (done === 0) return "pending";
    if (done === tasks.length) return "done";
    return "partial";
  }

  function getWeekProgress(days) {
    const tasks = days.flatMap((day) => [...createTaskEntries(day, "training"), ...createTaskEntries(day, "project")]);
    if (!tasks.length) return 0;
    const done = tasks.filter((task) => task.done).length;
    return Math.round((done / tasks.length) * 100);
  }

  function matchesFilters(day, search, weekValue, statusValue) {
    if (weekValue !== "all" && String(day.week) !== weekValue) return false;
    const tasks = [...createTaskEntries(day, "training"), ...createTaskEntries(day, "project")];
    const status = getDayStatus(tasks);
    if (statusValue !== "all" && status !== statusValue) return false;
    if (!search) return true;
    const haystack = [
      day.label,
      day.milestone,
      day.notes.join(" "),
      day.warnings.join(" "),
      day.dependencies.join(" "),
      day.training.title,
      day.project.title,
      day.training.objectives.join(" "),
      day.project.objectives.join(" "),
      day.training.tasks.join(" "),
      day.project.tasks.join(" "),
      day.training.instructions.join(" "),
      day.project.instructions.join(" "),
      day.training.deliverables.join(" "),
      day.project.deliverables.join(" "),
      (day.project.tests || []).join(" ")
    ].join(" ").toLowerCase();
    return haystack.includes(search);
  }

  function groupDaysByWeek() {
    return data.weeks.map((week) => ({
      week,
      days: data.days.filter((day) => day.week === week.week)
    }));
  }

  function updateProgress() {
    const allTasks = data.days.flatMap((day) => [...createTaskEntries(day, "training"), ...createTaskEntries(day, "project")]);
    const done = allTasks.filter((task) => task.done).length;
    const percent = allTasks.length ? Math.round((done / allTasks.length) * 100) : 0;
    refs.totalProgressText.textContent = `${percent}%`;
    refs.totalProgressBar.style.width = `${percent}%`;
  }

  function switchView(view) {
    state.view = view;
    persist();
    document.querySelectorAll(".nav-tab").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.view === view);
    });
    document.querySelectorAll(".view").forEach((section) => {
      section.classList.toggle("is-active", section.id === `view-${view}`);
    });
  }

  function openPrompt(dayId, block) {
    const day = data.days.find((entry) => entry.id === dayId);
    if (!day) return;
    const section = day[block];
    refs.promptDialogTitle.textContent = `${block === "training" ? "Formación" : "Proyecto"} · ${day.label}`;
    refs.promptText.value = section.aiPrompts.join("\n\n");
    refs.copyStatus.textContent = "";
    refs.promptDialog.showModal();
  }

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(refs.promptText.value);
      refs.copyStatus.textContent = "Prompt copiado.";
      showToast("Prompt copiado al portapapeles.");
    } catch (error) {
      refs.copyStatus.textContent = "No se pudo copiar.";
    }
  }

  function toggleAllWeeks() {
    const shouldOpen = Object.keys(state.expandedWeeks).length !== data.weeks.length ||
      data.weeks.some((week) => !state.expandedWeeks[week.week]);
    data.weeks.forEach((week) => {
      state.expandedWeeks[week.week] = shouldOpen;
    });
    refs.expandAllBtn.textContent = shouldOpen ? "Cerrar semanas" : "Abrir semanas";
    persist();
    renderCalendar();
  }

  function exportState() {
    const payload = JSON.stringify(state, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "scanbim-roadmap-progress.json";
    link.click();
    URL.revokeObjectURL(url);
    showToast("Progreso exportado.");
  }

  function importState(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        Object.assign(state, defaultState, parsed);
        persist();
        renderAll();
        showToast("Progreso importado.");
      } catch (error) {
        showToast("El archivo JSON no es válido.");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  }

  function resetState() {
    Object.assign(state, structuredClone(defaultState));
    persist();
    renderAll();
    showToast("Progreso reiniciado.");
  }

  function scrollToToday() {
    const today = new Date().toISOString().slice(0, 10);
    const target = refs.calendarRoot.querySelector(`[data-day-id='${today}']`);
    if (!target) {
      showToast("Hoy no forma parte del roadmap original.");
      return;
    }

    const day = data.days.find((entry) => entry.id === today);
    if (day) {
      state.expandedWeeks[day.week] = true;
      persist();
      renderCalendar();
      const refreshed = refs.calendarRoot.querySelector(`[data-day-id='${today}']`);
      refreshed?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function showToast(message) {
    refs.toast.textContent = message;
    refs.toast.classList.add("is-visible");
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => refs.toast.classList.remove("is-visible"), 2200);
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? Object.assign({}, structuredClone(defaultState), JSON.parse(raw)) : structuredClone(defaultState);
    } catch (error) {
      return structuredClone(defaultState);
    }
  }

  function persist() {
    localStorage.setItem(storageKey, JSON.stringify(state));
  }

  function statusLabel(status) {
    return status === "done" ? "Completado" : status === "partial" ? "En progreso" : "Pendiente";
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }
})();
