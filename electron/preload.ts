import { contextBridge, ipcRenderer } from 'electron';
import type { PlanType, TaskPriority, TodoApi } from '../src/shared/types';

const api: TodoApi = {
  loadData: () => ipcRenderer.invoke('data:load'),
  addTask: (type: PlanType, periodKey: string, title: string, priority: TaskPriority) => ipcRenderer.invoke('task:add', type, periodKey, title, priority),
  updateTask: (type: PlanType, periodKey: string, taskId: string, title: string) => ipcRenderer.invoke('task:update', type, periodKey, taskId, title),
  toggleTask: (type: PlanType, periodKey: string, taskId: string) => ipcRenderer.invoke('task:toggle', type, periodKey, taskId),
  updateTaskPriority: (type: PlanType, periodKey: string, taskId: string, priority: TaskPriority) => ipcRenderer.invoke('task:priority', type, periodKey, taskId, priority),
  deleteTask: (type: PlanType, periodKey: string, taskId: string) => ipcRenderer.invoke('task:delete', type, periodKey, taskId),
  reorderTasks: (type: PlanType, periodKey: string, sourceTaskId: string, targetTaskId: string) => ipcRenderer.invoke('task:reorder', type, periodKey, sourceTaskId, targetTaskId),
  showOrb: () => ipcRenderer.invoke('window:show-orb'),
  showMain: () => ipcRenderer.invoke('window:show-main'),
  moveOrb: (x: number, y: number) => ipcRenderer.invoke('window:move-orb', x, y),
};

contextBridge.exposeInMainWorld('todo', api);
