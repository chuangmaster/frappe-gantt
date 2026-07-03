const LOCAL_STORAGE_KEY = 'gantt_dashboard_tasks';
const CATEGORY_STORAGE_KEY = 'gantt_dashboard_categories';

const defaultCategories = [
  { id: 'cat-plan', name: '規劃', color: '#4f46e5' },
  { id: 'cat-design', name: '設計', color: '#f59e0b' },
  { id: 'cat-dev', name: '開發', color: '#10b981' },
  { id: 'cat-test', name: '測試', color: '#f43f5e' }
];

// Maps legacy fixed-class values (pre-custom-category feature) to their closest category
const legacyClassToCategory = {
  'gantt-indigo': 'cat-plan',
  'gantt-amber': 'cat-design',
  'gantt-emerald': 'cat-dev',
  'gantt-rose': 'cat-test'
};

const defaultTasks = [
  {
    id: 'task-1',
    name: '專案規劃與需求分析',
    start: '2026-07-03',
    end: '2026-07-06',
    progress: 80,
    dependencies: '',
    category: 'cat-plan'
  },
  {
    id: 'task-2',
    name: '視覺與 UI/UX 設計',
    start: '2026-07-07',
    end: '2026-07-12',
    progress: 40,
    dependencies: 'task-1',
    category: 'cat-design'
  },
  {
    id: 'task-3',
    name: '前端程式碼開發',
    start: '2026-07-13',
    end: '2026-07-24',
    progress: 10,
    dependencies: 'task-2',
    category: 'cat-dev'
  },
  {
    id: 'task-4',
    name: '系統整合測試',
    start: '2026-07-25',
    end: '2026-07-30',
    progress: 0,
    dependencies: 'task-3',
    category: 'cat-test'
  }
];

// Categories (name + color) that classify tasks. Fully user-editable.
export function getCategories() {
  const raw = localStorage.getItem(CATEGORY_STORAGE_KEY);
  if (!raw) {
    try {
      localStorage.setItem(CATEGORY_STORAGE_KEY, JSON.stringify(defaultCategories));
    } catch (e) {
      console.error('Failed to initialize default categories in localStorage:', e);
    }
    return defaultCategories;
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error("Parsed content is not a non-empty array");
    }
    return parsed;
  } catch (e) {
    console.error("Failed to parse categories from localStorage, resetting to defaults:", e);
    try {
      localStorage.setItem(CATEGORY_STORAGE_KEY, JSON.stringify(defaultCategories));
    } catch (writeErr) {
      console.error("Failed to write default categories to localStorage:", writeErr);
    }
    return defaultCategories;
  }
}

export function saveCategories(categories) {
  try {
    localStorage.setItem(CATEGORY_STORAGE_KEY, JSON.stringify(categories));
  } catch (e) {
    console.error('Failed to save categories to localStorage due to quota limit or other write error:', e);
  }
}

export function addCategory(category) {
  const categories = getCategories();
  categories.push(category);
  saveCategories(categories);
}

export function updateCategory(id, updatedFields) {
  const categories = getCategories();
  const index = categories.findIndex(c => c.id === id);
  if (index !== -1) {
    categories[index] = { ...categories[index], ...updatedFields };
    saveCategories(categories);
  }
}

// Deleting a category reassigns any tasks using it to the first remaining category
export function deleteCategory(id) {
  const categories = getCategories();
  if (categories.length <= 1) return;

  const remaining = categories.filter(c => c.id !== id);
  const fallbackId = remaining[0].id;

  // Reassign affected tasks first, while `id` is still a known category, so
  // getTasks()'s read-time migration (below) doesn't race with this and
  // reassign them to its own hardcoded fallback instead.
  const tasks = getTasks().map(t => t.category === id ? { ...t, category: fallbackId } : t);
  saveTasks(tasks);

  saveCategories(remaining);
}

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
    return migrateTaskCategories(parsed);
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

// Backfills `category` for tasks saved before the custom-category feature existed
function migrateTaskCategories(tasks) {
  const categoryIds = new Set(getCategories().map(c => c.id));
  let migrated = false;

  const result = tasks.map(t => {
    if (t.category && categoryIds.has(t.category)) return t;
    migrated = true;
    const { custom_class, ...rest } = t;
    return { ...rest, category: legacyClassToCategory[custom_class] || defaultCategories[0].id };
  });

  if (migrated) saveTasks(result);
  return result;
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
