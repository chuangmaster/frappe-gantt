import './style.css';
import { initGantt } from './gantt.js';
import { getTasks, addTask, updateTask, deleteTask, checkCircularDependency } from './store.js';
import { openModal, closeModal, updateStats, initUI, getSelectedCategoryId } from './ui.js';

let currentViewMode = 'Day';

const accentColors = {
  indigo: '#4f46e5',
  emerald: '#10b981',
  rose: '#f43f5e',
  amber: '#f59e0b',
  violet: '#8b5cf6'
};

const systemDarkQuery = window.matchMedia('(prefers-color-scheme: dark)');
let currentMode = 'system';

function resolveEffectiveTheme(mode) {
  if (mode === 'system') {
    return systemDarkQuery.matches ? 'dark' : 'light';
  }
  return mode;
}

function applyMode(mode) {
  currentMode = mode;
  document.documentElement.setAttribute('data-theme', resolveEffectiveTheme(mode));
  localStorage.setItem('gantt_theme_mode', mode);

  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-mode') === mode);
  });
}

function applyAccent(accentName) {
  const color = accentColors[accentName] || accentColors.indigo;
  document.documentElement.style.setProperty('--color-primary', color);
  localStorage.setItem('gantt_accent', accentName);

  document.querySelectorAll('.accent-dot').forEach(dot => {
    dot.classList.toggle('active', dot.getAttribute('data-accent') === accentName);
  });
}

function init() {
  // Re-render the gantt whenever categories are added/renamed/recolored/deleted
  initUI(() => initGantt(currentViewMode));
  updateStats();
  initGantt(currentViewMode);

  // Load and apply saved appearance mode (light / dark / system) and accent color
  const savedMode = localStorage.getItem('gantt_theme_mode') || 'system';
  applyMode(savedMode);

  const savedAccent = localStorage.getItem('gantt_accent') || 'indigo';
  applyAccent(savedAccent);

  // Re-resolve the effective theme whenever OS preference changes, but only
  // while the user has "system" selected.
  systemDarkQuery.addEventListener('change', () => {
    if (currentMode === 'system') {
      document.documentElement.setAttribute('data-theme', resolveEffectiveTheme('system'));
    }
  });

  // Setup mode selector listeners
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      applyMode(btn.getAttribute('data-mode'));
    });
  });

  // Setup accent selector listeners
  document.querySelectorAll('.accent-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      applyAccent(dot.getAttribute('data-accent'));
    });
  });

  // Setup view buttons
  const btnDay = document.getElementById('view-day');
  const btnWeek = document.getElementById('view-week');
  const btnMonth = document.getElementById('view-month');

  if (btnDay && btnWeek && btnMonth) {
    function selectViewBtn(activeBtn) {
      [btnDay, btnWeek, btnMonth].forEach(b => {
        b.classList.remove('active');
      });
      activeBtn.classList.add('active');
    }

    btnDay.addEventListener('click', () => {
      currentViewMode = 'Day';
      selectViewBtn(btnDay);
      initGantt('Day');
    });

    btnWeek.addEventListener('click', () => {
      currentViewMode = 'Week';
      selectViewBtn(btnWeek);
      initGantt('Week');
    });

    btnMonth.addEventListener('click', () => {
      currentViewMode = 'Month';
      selectViewBtn(btnMonth);
      initGantt('Month');
    });
  }

  // Add task button
  const btnAddTask = document.getElementById('btn-add-task');
  if (btnAddTask) {
    btnAddTask.addEventListener('click', () => {
      openModal();
    });
  }

  // Form Save Trigger
  const btnSave = document.getElementById('btn-save');
  if (btnSave) {
    btnSave.addEventListener('click', (e) => {
      e.preventDefault();
      const form = document.getElementById('task-form');
      if (!form || !form.reportValidity()) return;

      const idEl = document.getElementById('task-id');
      const nameEl = document.getElementById('task-name');
      const startEl = document.getElementById('task-start');
      const endEl = document.getElementById('task-end');
      const progressEl = document.getElementById('task-progress');
      const dependencyEl = document.getElementById('task-dependency');

      if (!nameEl || !startEl || !endEl || !progressEl || !dependencyEl) {
        console.error("Form fields missing in DOM");
        return;
      }

      const id = idEl ? idEl.value : '';
      const name = nameEl.value;
      const start = startEl.value;
      const end = endEl.value;
      const progress = Number(progressEl.value);
      const dependencies = dependencyEl.value;
      const category = getSelectedCategoryId();

      // Validate date order
      if (new Date(start) > new Date(end)) {
        alert('結束日期不能早於開始日期。');
        return;
      }

      const tasks = getTasks();

      if (id) {
        // Validate circular dependency
        if (dependencies && checkCircularDependency(tasks, id, dependencies)) {
          alert('偵測到循環相依性！前置任務不能直接或間接相依於目前任務。');
          return;
        }
        updateTask(id, { name, start, end, progress, dependencies, category });
      } else {
        const newId = `task-${Date.now()}`;
        addTask({ id: newId, name, start, end, progress, dependencies, category });
      }

      closeModal();
      updateStats();
      initGantt(currentViewMode);
    });
  }

  // Delete Trigger
  const btnDelete = document.getElementById('btn-delete');
  if (btnDelete) {
    btnDelete.addEventListener('click', (e) => {
      e.preventDefault();
      const idEl = document.getElementById('task-id');
      const id = idEl ? idEl.value : '';
      if (id && confirm('確定要刪除此任務嗎？相依此任務的關聯將自動移除。')) {
        deleteTask(id);
        closeModal();
        updateStats();
        initGantt(currentViewMode);
      }
    });
  }
}

// Lifecycle timing safety
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
