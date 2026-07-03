const LOCAL_STORAGE_KEY = 'gantt_dashboard_tasks';

const defaultTasks = [
  {
    id: 'task-1',
    name: '專案規劃與需求分析',
    start: '2026-07-03',
    end: '2026-07-06',
    progress: 80,
    dependencies: '',
    custom_class: 'gantt-indigo'
  },
  {
    id: 'task-2',
    name: '視覺與 UI/UX 設計',
    start: '2026-07-07',
    end: '2026-07-12',
    progress: 40,
    dependencies: 'task-1',
    custom_class: 'gantt-amber'
  },
  {
    id: 'task-3',
    name: '前端程式碼開發',
    start: '2026-07-13',
    end: '2026-07-24',
    progress: 10,
    dependencies: 'task-2',
    custom_class: 'gantt-emerald'
  },
  {
    id: 'task-4',
    name: '系統整合測試',
    start: '2026-07-25',
    end: '2026-07-30',
    progress: 0,
    dependencies: 'task-3',
    custom_class: 'gantt-rose'
  }
];

export function getTasks() {
  const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (!raw) {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(defaultTasks));
    } catch (e) {
      console.error('Failed to initialize default tasks in localStorage:', e);
    }
    return defaultTasks;
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error("Parsed content is not an array");
    }
    return parsed;
  } catch (e) {
    console.error("Failed to parse tasks from localStorage, resetting to defaults:", e);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(defaultTasks));
    } catch (writeErr) {
      console.error("Failed to write default tasks to localStorage:", writeErr);
    }
    return defaultTasks;
  }
}

export function saveTasks(tasks) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(tasks));
  } catch (e) {
    console.error('Failed to save tasks to localStorage due to quota limit or other write error:', e);
  }
}

export function addTask(task) {
  const tasks = getTasks();
  if (tasks.some(t => t.id === task.id)) {
    throw new Error(`Task with ID "${task.id}" already exists.`);
  }
  tasks.push(task);
  saveTasks(tasks);
}

export function updateTask(id, updatedFields) {
  const tasks = getTasks();
  const index = tasks.findIndex(t => t.id === id);
  if (index !== -1) {
    tasks[index] = { ...tasks[index], ...updatedFields };
    saveTasks(tasks);
  }
}

export function deleteTask(id) {
  let tasks = getTasks();
  const taskExists = tasks.some(t => t.id === id);
  if (!taskExists) {
    return;
  }
  // Remove dependency references
  tasks = tasks.map(t => {
    if (t.dependencies && typeof t.dependencies === 'string') {
      const deps = t.dependencies.split(',').map(d => d.trim()).filter(d => d !== id);
      return { ...t, dependencies: deps.join(', ') };
    }
    return t;
  });
  tasks = tasks.filter(t => t.id !== id);
  saveTasks(tasks);
}

// Detects if adding dependency links creates a circular loop
export function checkCircularDependency(tasks, taskId, newDependencyId) {
  if (!newDependencyId) return false;
  if (taskId === newDependencyId) return true;

  const taskMap = new Map(tasks.map(t => [t.id, t]));
  let visited = new Set();
  
  function dfs(currentId) {
    if (currentId === taskId) return true;
    if (visited.has(currentId)) return false;
    visited.add(currentId);
    
    const currentTask = taskMap.get(currentId);
    if (!currentTask || !currentTask.dependencies || typeof currentTask.dependencies !== 'string') return false;
    
    const deps = currentTask.dependencies.split(',').map(d => d.trim()).filter(Boolean);
    for (const depId of deps) {
      if (dfs(depId)) return true;
    }
    return false;
  }

  return dfs(newDependencyId);
}
