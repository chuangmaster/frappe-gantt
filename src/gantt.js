import Gantt from 'frappe-gantt';
import 'frappe-gantt/dist/frappe-gantt.css';
import { getTasks, updateTask } from './store.js';
import { openModal, updateStats } from './ui.js';

let ganttInstance = null;

export function initGantt(viewMode = 'Day') {
  const ganttElement = document.getElementById('gantt-target');
  if (!ganttElement) return;

  const tasks = getTasks();

  // Map tasks to frappe-gantt requirement format
  const formattedTasks = tasks.map(t => ({
    id: t.id,
    name: t.name,
    start: t.start,
    end: t.end,
    progress: Number(t.progress),
    dependencies: t.dependencies || '',
    custom_class: t.custom_class || 'gantt-indigo'
  }));

  // If no tasks, clear target HTML
  if (formattedTasks.length === 0) {
    ganttInstance = null;
    ganttElement.innerHTML = '<text x="20" y="40" fill="#94a3b8">目前沒有任務，請點擊右上角新增。</text>';
    return;
  }

  // Reuse ganttInstance to prevent listener memory leaks
  if (ganttInstance) {
    try {
      if (ganttInstance.options.view_mode !== viewMode) {
        ganttInstance.change_view_mode(viewMode);
      }
      ganttInstance.refresh(formattedTasks);
      return;
    } catch (e) {
      console.warn("Gantt refresh failed, attempting recreation:", e);
      ganttInstance = null;
    }
  }

  try {
    ganttInstance = new Gantt('#gantt-target', formattedTasks, {
      header_height: 50,
      column_width: 30,
      step: 24,
      view_modes: ['Day', 'Week', 'Month'],
      bar_height: 25,
      bar_corner_radius: 6,
      view_mode: viewMode,
      date_format: 'YYYY-MM-DD',
      language: 'zh',
      on_click: (task) => {
        // Open edit modal
        openModal(task);
      },
      on_date_change: (task, start, end) => {
        const startStr = formatDateString(start);
        const endStr = formatDateString(end);
        updateTask(task.id, { start: startStr, end: endStr });
        updateStats();
      },
      on_progress_change: (task, progress) => {
        updateTask(task.id, { progress: Math.round(progress) });
        updateStats();
      }
    });
  } catch (e) {
    console.error("Gantt error init", e);
  }
}

export function changeGanttView(mode) {
  if (ganttInstance) {
    ganttInstance.change_view_mode(mode);
  }
}

function formatDateString(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
