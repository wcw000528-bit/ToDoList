import { app, BrowserWindow, dialog, ipcMain, Menu, nativeImage, screen, shell, Tray } from 'electron';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import type { PlanType, Task, TaskPriority, TodoData, WindowState } from '../src/shared/types';
import { clampBoundsToWorkArea, mainBoundsNearOrb } from '../src/windowPlacement';

const defaultData = (): TodoData => ({ plans: { day: {}, week: {}, month: {} } });
const dataFolderName = 'To Do List';
let mainWindow: BrowserWindow | null = null;
let orbWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let quitting = false;

function dataPath() {
  return path.join(dataDir(), 'tasks.json');
}

function dataDir() {
  return path.join(app.getPath('appData'), dataFolderName);
}

function backupDataPath() {
  return path.join(dataDir(), 'tasks.backup.json');
}

function legacyDataDirs() {
  return [
    path.join(app.getPath('appData'), 'To Do List'),
    path.join(app.getPath('appData'), 'ToDoList'),
  ];
}

function settingsPath() {
  return path.join(dataDir(), 'window-state.json');
}

function readJson<T>(filePath: string, fallback: T): T {
  try {
    return existsSync(filePath) ? (JSON.parse(readFileSync(filePath, 'utf8')) as T) : fallback;
  } catch {
    return fallback;
  }
}

function taskCount(data: Partial<TodoData> | null) {
  const plans = data?.plans;
  if (!plans) return -1;
  return (['day', 'week', 'month'] as PlanType[]).reduce((total, type) => {
    const collection = plans[type] ?? {};
    return total + Object.values(collection).reduce((sum, tasks) => sum + tasks.length, 0);
  }, 0);
}

async function saveJson(filePath: string, value: unknown) {
  await mkdir(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, JSON.stringify(value, null, 2), 'utf8');
}

function loadData(): TodoData {
  const candidates: Array<Partial<TodoData> | null> = [
    readJson<Partial<TodoData> | null>(dataPath(), null),
    readJson<Partial<TodoData> | null>(backupDataPath(), null),
    ...legacyDataDirs().map((directory) => readJson<Partial<TodoData> | null>(path.join(directory, 'tasks.json'), null)),
  ];
  const candidate = candidates.reduce<Partial<TodoData> | null>((best, value) => (
    taskCount(value) > taskCount(best) ? value : best
  ), null) ?? defaultData();
  const normalizeCollection = (collection: Record<string, Task[]> | undefined): Record<string, Task[]> => Object.fromEntries(
    Object.entries(collection ?? {}).map(([key, tasks]) => [key, tasks.map((task) => ({
      ...task,
      priority: task.priority === 'high' ? ('high' as const) : ('normal' as const),
    }))]),
  );
  return {
    plans: {
      day: normalizeCollection(candidate.plans?.day),
      week: normalizeCollection(candidate.plans?.week),
      month: normalizeCollection(candidate.plans?.month),
    },
  };
}

async function persistData(data: TodoData) {
  await saveJson(dataPath(), data);
  await saveJson(backupDataPath(), data);
  return data;
}

function loadWindowState(): WindowState {
  return readJson<WindowState>(settingsPath(), {});
}

async function saveWindowState(patch: Partial<WindowState>) {
  await saveJson(settingsPath(), { ...loadWindowState(), ...patch });
}

function isDev() {
  return Boolean(process.env.VITE_DEV_SERVER_URL);
}

function loadRenderer(window: BrowserWindow, mode: 'main' | 'orb') {
  const search = `?mode=${mode}`;
  if (isDev()) {
    return window.loadURL(`${process.env.VITE_DEV_SERVER_URL}${search}`);
  }
  return window.loadFile(path.join(__dirname, '../../dist/index.html'), { search });
}

function createTrayIcon() {
  const icon = nativeImage.createFromDataURL('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAJHSURBVFhH1Ze/S+RAFMe3tFM2J4iNtnaW17l/gViJjWBpYWEpWLjFbeKPQrBZNgtuo4iF2giCCMdhsdVxpWAjVjaCYrOKQnzfyUt2MjNZM0ks7gufYp2X933zI29i5b9V1d/86bS9mgwPfY9GO9tjju8uO753QWZBOm7XaTfWhpveJD9aTMOdjRFKXK/6Xk83G0y17TVROKeyFyWp0Yyf1MQ2oPAfrcYCp8wuenApz6wHUOfUXwvmhgRlsMsW6aKgWskzT0IHma10hSe92J6rzJ4fBuP7O/FvTG7U/zXNlklRwG4UWJSZ0/3g/uU5gJ7fesHUwV48Rm/HGVv2hdmXtfQwh6msrb/XiRhtFdA85IC8mMwhbIUchx7B1qHCDpZMZkuauTp7UPXdB7aOu50WZIONeUS8DXyxGIPUU2wijzmIO6TTasypgzC9fXoUiZB8/uI4MR6R1xzQNqyGBeCWUwYXL084VajXj3etiCLmTNiesRTqIN5bmMqSiyjBnGisiQLoBz4otICVP+ecti8Usd69KsFcdMUlUYBowYYAYCrCJFtzgMMvCoCoD9yZgsBXReQz93oTnY0hthfbMPAeSCsijznQ7gM0BVOgjFpEXnMBvfps3ReqMgZLREUUMSeff2yZVJZVAHgFTX/PjGn2kcq6FdPQbkGTKOjI9HBx3G7i5KcJQeUX4XZx67JFNtGDdT2RPVj2TDM3iRLQV7L7W02aBTK+GXjgbIRE2JZM3430/2Pc579DZEKXl3hbsEUyNbulrlQ+ATG2/B+KYzzqAAAAAElFTkSuQmCC');
  icon.setTemplateImage(false);
  return icon;
}

function updateTrayMenu() {
  if (!tray) return;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: '显示主窗口', click: showMainWindow },
    { label: '缩成悬浮球', click: showOrbWindow },
    { type: 'separator' },
    { label: '退出 To Do List', click: () => { quitting = true; app.quit(); } },
  ]));
}

function setChineseApplicationMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {
      label: '文件',
      submenu: [
        { label: '显示主窗口', accelerator: 'Ctrl+Shift+T', click: showMainWindow },
        { label: '缩成悬浮球', click: showOrbWindow },
        { type: 'separator' },
        { label: '退出 To Do List', accelerator: 'Alt+F4', click: () => { quitting = true; app.quit(); } },
      ],
    },
    {
      label: '编辑',
      submenu: [
        { label: '撤销', role: 'undo' },
        { label: '重做', role: 'redo' },
        { type: 'separator' },
        { label: '剪切', role: 'cut' },
        { label: '复制', role: 'copy' },
        { label: '粘贴', role: 'paste' },
        { label: '全选', role: 'selectAll' },
      ],
    },
    {
      label: '视图',
      submenu: [
        { label: '放大', role: 'zoomIn' },
        { label: '缩小', role: 'zoomOut' },
        { label: '实际大小', role: 'resetZoom' },
        { type: 'separator' },
        { label: '重新加载', role: 'reload' },
      ],
    },
    {
      label: '窗口',
      submenu: [
        { label: '最小化', role: 'minimize' },
        { label: '关闭窗口', role: 'close' },
      ],
    },
    {
      label: '帮助',
      submenu: [
        {
          label: '关于 To Do List',
          click: () => void dialog.showMessageBox({
            type: 'info',
            title: '关于 To Do List',
            message: 'To Do List',
            detail: '简洁的月、周、日计划桌面清单。',
          }),
        },
      ],
    },
  ]));
}

function createMainWindow() {
  const state = loadWindowState();
  const savedBounds = state.mainBounds;
  const mainBounds = savedBounds
    ? clampBoundsToWorkArea(
        savedBounds,
        screen.getDisplayNearestPoint({ x: savedBounds.x, y: savedBounds.y }).workArea,
      )
    : undefined;
  if (mainBounds && (
    !savedBounds ||
    mainBounds.x !== savedBounds.x ||
    mainBounds.y !== savedBounds.y ||
    mainBounds.width !== savedBounds.width ||
    mainBounds.height !== savedBounds.height
  )) {
    void saveWindowState({ mainBounds });
  }
  mainWindow = new BrowserWindow({
    width: mainBounds?.width ?? 400,
    height: mainBounds?.height ?? 600,
    x: mainBounds?.x,
    y: mainBounds?.y,
    minWidth: 330,
    minHeight: 420,
    title: 'To Do List',
    backgroundColor: '#f7f8f8',
    show: false,
    skipTaskbar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  mainWindow.once('ready-to-show', () => mainWindow?.show());
  mainWindow.on('close', (event) => {
    if (!quitting) {
      event.preventDefault();
      saveWindowState({ mainBounds: mainWindow?.getBounds() });
      showOrbWindow();
    }
  });
  mainWindow.on('resize', () => saveWindowState({ mainBounds: mainWindow?.getBounds() }));
  mainWindow.on('move', () => saveWindowState({ mainBounds: mainWindow?.getBounds() }));
  mainWindow.on('closed', () => { mainWindow = null; });
  void loadRenderer(mainWindow, 'main');
}

function createOrbWindow() {
  const state = loadWindowState();
  const savedPosition = state.orbPosition;
  const orbBounds = savedPosition
    ? clampBoundsToWorkArea(
        { x: savedPosition.x, y: savedPosition.y, width: 56, height: 56 },
        screen.getDisplayNearestPoint({ x: savedPosition.x, y: savedPosition.y }).workArea,
      )
    : undefined;
  if (orbBounds && (!savedPosition || orbBounds.x !== savedPosition.x || orbBounds.y !== savedPosition.y)) {
    void saveWindowState({ orbPosition: { x: orbBounds.x, y: orbBounds.y } });
  }
  orbWindow = new BrowserWindow({
    width: 56,
    height: 56,
    x: orbBounds?.x,
    y: orbBounds?.y,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    show: false,
    hasShadow: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  orbWindow.setAlwaysOnTop(true, 'floating');
  orbWindow.webContents.on('context-menu', (event) => {
    event.preventDefault();
    Menu.buildFromTemplate([
      { label: '显示主窗口', click: showMainWindow },
      { label: '最小化到托盘', click: hideToTray },
      { type: 'separator' },
      { label: '退出 To Do List', click: () => { quitting = true; app.quit(); } },
    ]).popup({ window: orbWindow ?? undefined });
  });
  orbWindow.on('move', () => {
    const [x, y] = orbWindow?.getPosition() ?? [0, 0];
    void saveWindowState({ orbPosition: { x, y } });
  });
  orbWindow.once('ready-to-show', () => orbWindow?.show());
  orbWindow.on('closed', () => { orbWindow = null; });
  void loadRenderer(orbWindow, 'orb');
}

function showMainWindow() {
  const anchorToOrb = orbWindow?.isVisible() ?? false;
  if (!mainWindow) createMainWindow();
  if (anchorToOrb && mainWindow && orbWindow) {
    const orbBounds = orbWindow.getBounds();
    const display = screen.getDisplayNearestPoint({
      x: orbBounds.x + Math.round(orbBounds.width / 2),
      y: orbBounds.y + Math.round(orbBounds.height / 2),
    });
    mainWindow.setBounds(mainBoundsNearOrb(orbBounds, mainWindow.getBounds(), display.workArea));
  } else if (mainWindow) {
    const bounds = mainWindow.getBounds();
    const display = screen.getDisplayNearestPoint({
      x: bounds.x + Math.round(bounds.width / 2),
      y: bounds.y + Math.round(bounds.height / 2),
    });
    const corrected = clampBoundsToWorkArea(bounds, display.workArea);
    if (corrected.x !== bounds.x || corrected.y !== bounds.y) {
      mainWindow.setBounds(corrected);
      void saveWindowState({ mainBounds: corrected });
    }
  }
  orbWindow?.hide();
  mainWindow?.show();
  mainWindow?.focus();
}

function showOrbWindow() {
  if (!orbWindow) createOrbWindow();
  mainWindow?.hide();
  orbWindow?.show();
}

function hideToTray() {
  mainWindow?.hide();
  orbWindow?.hide();
}

function registerIpc() {
  ipcMain.handle('data:load', () => loadData());
  ipcMain.handle('task:add', async (_event, type: PlanType, periodKey: string, title: string, priority: TaskPriority) => {
    const trimmed = title.trim();
    if (!trimmed) return loadData();
    const data = loadData();
    const task: Task = { id: crypto.randomUUID(), title: trimmed.slice(0, 200), completed: false, createdAt: Date.now(), priority: priority === 'high' ? 'high' : 'normal' };
    const tasks = [...(data.plans[type][periodKey] ?? [])];
    const firstNormalTask = tasks.findIndex((existing) => existing.priority !== 'high');
    if (type === 'day' && task.priority === 'high' && firstNormalTask !== -1) tasks.splice(firstNormalTask, 0, task);
    else tasks.push(task);
    data.plans[type][periodKey] = tasks;
    return persistData(data);
  });
  ipcMain.handle('task:update', async (_event, type: PlanType, periodKey: string, taskId: string, title: string) => {
    const trimmed = title.trim();
    const data = loadData();
    if (!trimmed) return data;
    data.plans[type][periodKey] = (data.plans[type][periodKey] ?? []).map((task) => task.id === taskId ? { ...task, title: trimmed.slice(0, 200) } : task);
    return persistData(data);
  });
  ipcMain.handle('task:toggle', async (_event, type: PlanType, periodKey: string, taskId: string) => {
    const data = loadData();
    data.plans[type][periodKey] = (data.plans[type][periodKey] ?? []).map((task) => task.id === taskId ? { ...task, completed: !task.completed } : task);
    return persistData(data);
  });
  ipcMain.handle('task:priority', async (_event, type: PlanType, periodKey: string, taskId: string, priority: TaskPriority) => {
    const data = loadData();
    const tasks = [...(data.plans[type][periodKey] ?? [])];
    const taskIndex = tasks.findIndex((task) => task.id === taskId);
    if (taskIndex < 0) return data;
    const [task] = tasks.splice(taskIndex, 1);
    const updated = { ...task, priority: priority === 'high' ? ('high' as const) : ('normal' as const) };
    if (updated.priority === 'high') {
      tasks.unshift(updated);
    } else {
      const highPriorityCount = tasks.filter((existing) => existing.priority === 'high').length;
      tasks.splice(highPriorityCount, 0, updated);
    }
    data.plans[type][periodKey] = tasks;
    return persistData(data);
  });
  ipcMain.handle('task:delete', async (_event, type: PlanType, periodKey: string, taskId: string) => {
    const data = loadData();
    data.plans[type][periodKey] = (data.plans[type][periodKey] ?? []).filter((task) => task.id !== taskId);
    return persistData(data);
  });
  ipcMain.handle('task:reorder', async (_event, type: PlanType, periodKey: string, sourceTaskId: string, targetTaskId: string) => {
    const data = loadData();
    const tasks = [...(data.plans[type][periodKey] ?? [])];
    const sourceIndex = tasks.findIndex((task) => task.id === sourceTaskId);
    const targetIndex = tasks.findIndex((task) => task.id === targetTaskId);
    if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return data;
    const [source] = tasks.splice(sourceIndex, 1);
    tasks.splice(targetIndex, 0, source);
    data.plans[type][periodKey] = tasks;
    return persistData(data);
  });
  ipcMain.handle('window:show-orb', showOrbWindow);
  ipcMain.handle('window:show-main', showMainWindow);
  ipcMain.handle('window:move-orb', (_event, x: number, y: number) => {
    orbWindow?.setPosition(Math.round(x), Math.round(y));
  });
}

app.whenReady().then(() => {
  void persistData(loadData());
  registerIpc();
  setChineseApplicationMenu();
  tray = new Tray(createTrayIcon());
  tray.setToolTip('To Do List');
  tray.on('click', showMainWindow);
  updateTrayMenu();
  createMainWindow();
  app.on('activate', showMainWindow);
});

app.on('before-quit', () => { quitting = true; });
