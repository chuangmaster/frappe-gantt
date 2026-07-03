import './style.css';
import { initGantt } from './gantt.js';
import { getTasks, addTask, updateTask, deleteTask, checkCircularDependency } from './store.js';
import { openModal, closeModal, updateStats, initUI } from './ui.js';

let currentViewMode = 'Day';

const themes = {
  indigo: {
    primary: '#4f46e5',
    hover: '#6366f1',
    glow: 'rgba(79, 70, 229, 0.3)'
  },
  emerald: {
    primary: '#10b981',
    hover: '#34d399',
    glow: 'rgba(16, 185, 129, 0.3)'
  },
  rose: {
    primary: '#f43f5e',
    hover: '#fb7185',
    glow: 'rgba(244, 63, 94, 0.3)'
  },
  amber: {
    primary: '#f59e0b',
    hover: '#fbbf24',
    glow: 'rgba(245, 158, 11, 0.3)'
  },
  violet: {
    primary: '#8b5cf6',
    hover: '#a78bfa',
    glow: 'rgba(139, 92, 246, 0.3)'
  }
};

function applyTheme(themeName) {
  const theme = themes[themeName] || themes.indigo;
  const root = document.documentElement;
  root.style.setProperty('--color-primary', theme.primary);
  root.style.setProperty('--color-primary-hover', theme.hover);
  root.style.setProperty('--color-primary-glow', theme.glow);
  
  localStorage.setItem('gantt_theme', themeName);
  
  document.querySelectorAll('.theme-dot').forEach(dot => {
    if (dot.getAttribute('data-theme') === themeName) {
      dot.classList.add('active');
    } else {
      dot.classList.remove('active');
    }
  });
}

function init() {
  initUI();
  updateStats();
  initGantt(currentViewMode);

  // Load and apply saved theme
  const savedTheme = localStorage.getItem('gantt_theme') || 'indigo';
  applyTheme(savedTheme);

  // Setup theme dot listeners
  document.querySelectorAll('.theme-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      const theme = dot.getAttribute('data-theme');
      applyTheme(theme);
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
