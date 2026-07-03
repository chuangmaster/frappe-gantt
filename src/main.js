import './style.css';
import { initGantt } from './gantt.js';
import { getTasks, addTask, updateTask, deleteTask, checkCircularDependency } from './store.js';
import { openModal, closeModal, updateStats, initUI } from './ui.js';

let currentViewMode = 'Day';

const templates = {
  midnight: {
    primary: '#4f46e5',
    bg: '#020617',
    surface: 'rgba(15, 23, 42, 0.6)',
    text: '#f8fafc'
  },
  cyberpunk: {
    primary: '#ff007f',
    bg: '#0c0513',
    surface: 'rgba(23, 11, 36, 0.6)',
    text: '#f3e8ff'
  },
  forest: {
    primary: '#10b981',
    bg: '#051510',
    surface: 'rgba(9, 38, 29, 0.6)',
    text: '#f0fdf4'
  },
  mocha: {
    primary: '#f59e0b',
    bg: '#120c06',
    surface: 'rgba(31, 21, 12, 0.6)',
    text: '#fffbeb'
  },
  light: {
    primary: '#4f46e5',
    bg: '#f8fafc',
    surface: 'rgba(255, 255, 255, 0.85)',
    text: '#0f172a'
  }
};

function applyTemplate(templateName) {
  const template = templates[templateName] || templates.midnight;
  const root = document.documentElement;
  root.style.setProperty('--color-primary', template.primary);
  root.style.setProperty('--bg-base', template.bg);
  root.style.setProperty('--bg-surface', template.surface);
  root.style.setProperty('--text-primary', template.text);
  
  // Custom theme variables for light theme compatibility
  if (templateName === 'light') {
    root.style.setProperty('--border-color', 'rgba(15, 23, 42, 0.15)');
    root.style.setProperty('--bg-surface-hover', 'rgba(15, 23, 42, 0.05)');
    root.style.setProperty('--text-secondary', '#475569');
  } else {
    root.style.setProperty('--border-color', 'rgba(255, 255, 255, 0.1)');
    root.style.setProperty('--bg-surface-hover', 'rgba(255, 255, 255, 0.05)');
    root.style.setProperty('--text-secondary', '#94a3b8');
  }
  
  localStorage.setItem('gantt_template', templateName);
  
  document.querySelectorAll('.template-btn').forEach(btn => {
    if (btn.getAttribute('data-template') === templateName) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

function init() {
  initUI();
  updateStats();
  initGantt(currentViewMode);

  // Load and apply saved template style
  const savedTemplate = localStorage.getItem('gantt_template') || 'midnight';
  applyTemplate(savedTemplate);

  // Setup template button listeners
  document.querySelectorAll('.template-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const template = btn.getAttribute('data-template');
      applyTemplate(template);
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
      
      const customClassInput = document.querySelector('input[name="task-class"]:checked');
      const customClass = customClassInput ? customClassInput.value : 'gantt-indigo';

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
        updateTask(id, { name, start, end, progress, dependencies, custom_class: customClass });
      } else {
        const newId = `task-${Date.now()}`;
        addTask({ id: newId, name, start, end, progress, dependencies, custom_class: customClass });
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
