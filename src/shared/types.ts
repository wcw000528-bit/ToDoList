export type PlanType = 'day' | 'week' | 'month';
export type TaskPriority = 'high' | 'normal';

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: number;
  priority: TaskPriority;
}

export type TaskCollection = Record<string, Task[]>;

export interface TodoData {
  plans: Record<PlanType, TaskCollection>;
}

export interface WindowState {
  mainBounds?: { x: number; y: number; width: number; height: number };
  orbPosition?: { x: number; y: number };
}

export interface TodoApi {
  loadData: () => Promise<TodoData>;
  addTask: (type: PlanType, periodKey: string, title: string, priority: TaskPriority) => Promise<TodoData>;
  updateTask: (type: PlanType, periodKey: string, taskId: string, title: string) => Promise<TodoData>;
  toggleTask: (type: PlanType, periodKey: string, taskId: string) => Promise<TodoData>;
  updateTaskPriority: (type: PlanType, periodKey: string, taskId: string, priority: TaskPriority) => Promise<TodoData>;
  deleteTask: (type: PlanType, periodKey: string, taskId: string) => Promise<TodoData>;
  reorderTasks: (type: PlanType, periodKey: string, sourceTaskId: string, targetTaskId: string) => Promise<TodoData>;
  showOrb: () => Promise<void>;
  showMain: () => Promise<void>;
  moveOrb: (x: number, y: number) => Promise<void>;
}
