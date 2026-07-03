import './style.css';
import { initGantt } from './gantt.js';
import { getTasks, addTask, updateTask, deleteTask, checkCircularDependency } from './store.js';
import { openModal, closeModal, updateStats, initUI } from './ui.js';

let currentViewMode = 'Day';

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  initUI();
  updateStats();
  initGantt(currentViewMode);

  // Setup view buttons
  const btnDay = document.getElementById('view-day');
  const btnWeek = document.getElementById('view-week');
  const btnMonth = document.getElementById('view-month');

  if (btnDay && btnWeek && btnMonth) {
    function selectViewBtn(activeBtn) {
      [btnDay, btnWeek, btnMonth].forEach(b => {
        b.classList.remove('bg-indigo-600', 'text-white');
        b.classList.add('text-slate-400');
      });
      activeBtn.classList.remove('text-slate-400');
      activeBtn.classList.add('bg-indigo-600', 'text-white');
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

      const id = document.getElementById('task-id').value;
      const name = document.getElementById('task-name').value;
      const start = document.getElementById('task-start').value;
      const end = document.getElementById('task-end').value;
      const progress = Number(document.getElementById('task-progress').value);
      const dependencies = document.getElementById('task-dependency').value;
      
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
      const id = document.getElementById('task-id').value;
      if (id && confirm('確定要刪除此任務嗎？相依此任務的關聯將自動移除。')) {
        deleteTask(id);
        closeModal();
        updateStats();
        initGantt(currentViewMode);
      }
    });
  }
});
