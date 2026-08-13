import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Circle, Ellipsis, Flag, GripVertical, Pencil, Plus, Trash2 } from 'lucide-react';
import { DragEvent, FormEvent, KeyboardEvent, MouseEvent, useEffect, useState } from 'react';
import { calendarDays, isSameLocalDay, localDateKey, periodKey, periodLabel, shiftPeriod } from './periods';
import type { PlanType, Task, TaskPriority, TodoData } from './shared/types';

const tabs: Array<{ type: PlanType; label: string }> = [
  { type: 'day', label: '日计划' },
  { type: 'week', label: '周计划' },
  { type: 'month', label: '月计划' },
];

const weekDays = ['一', '二', '三', '四', '五', '六', '日'];
const emptyData: TodoData = { plans: { day: {}, week: {}, month: {} } };

function Orb() {
  const [pointerOffset, setPointerOffset] = useState<{ x: number; y: number } | null>(null);
  const [moved, setMoved] = useState(false);
  return (
    <main className="orb-page">
      <button
        className="orb"
        aria-label="展开 To Do List"
        onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); setMoved(false); setPointerOffset({ x: event.clientX, y: event.clientY }); }}
        onPointerMove={(event) => {
          if (!pointerOffset) return;
          if (Math.abs(event.movementX) + Math.abs(event.movementY) > 0) setMoved(true);
          void window.todo.moveOrb(event.screenX - pointerOffset.x, event.screenY - pointerOffset.y);
        }}
        onPointerUp={() => setPointerOffset(null)}
        onClick={() => { if (!moved) void window.todo.showMain(); }}
      >
        <Check size={25} strokeWidth={3} />
      </button>
    </main>
  );
}

function TaskRow({ task, draggable, onToggle, onUpdate, onDelete, onDragStart, onDrop, onContextMenu }: {
  task: Task;
  draggable: boolean;
  onToggle: () => void;
  onUpdate: (title: string) => void;
  onDelete: () => void;
  onDragStart: () => void;
  onDrop: () => void;
  onContextMenu: (event: MouseEvent<HTMLLIElement>) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(task.title);
  useEffect(() => setTitle(task.title), [task.title]);
  const finishEditing = () => {
    const next = title.trim();
    setEditing(false);
    if (next && next !== task.title) onUpdate(next);
    else setTitle(task.title);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') finishEditing();
    if (event.key === 'Escape') { setTitle(task.title); setEditing(false); }
  };
  const handleDragOver = (event: DragEvent<HTMLLIElement>) => {
    if (draggable) event.preventDefault();
  };
  return (
    <li
      className={`task ${task.completed ? 'completed' : ''} ${task.priority === 'high' ? 'high-priority' : ''}`}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={handleDragOver}
      onDrop={onDrop}
      onContextMenu={onContextMenu}
    >
      {draggable && <span className="drag-handle" aria-label="拖动排序"><GripVertical size={16} /></span>}
      <button className="check-button" aria-label={task.completed ? '标为未完成' : '标为完成'} onClick={onToggle}>
        {task.completed ? <Check size={15} strokeWidth={3} /> : <Circle size={19} />}
      </button>
      <span className="priority-mark" title={task.priority === 'high' ? '优先任务' : '普通任务'}><Flag size={14} fill="currentColor" /></span>
      {editing ? (
        <input className="edit-input" autoFocus value={title} maxLength={200} onChange={(event) => setTitle(event.target.value)} onBlur={finishEditing} onKeyDown={onKeyDown} aria-label="编辑任务" />
      ) : (
        <span className="task-title" onDoubleClick={() => setEditing(true)}>{task.title}</span>
      )}
      <div className="task-actions">
        <button className="icon-button" aria-label="编辑任务" onClick={() => setEditing(true)}><Pencil size={15} /></button>
        <button className="icon-button delete" aria-label="删除任务" onClick={onDelete}><Trash2 size={15} /></button>
      </div>
    </li>
  );
}

function MonthCalendar({ date, data, onPickDay }: { date: Date; data: TodoData; onPickDay: (day: Date) => void }) {
  const today = new Date();
  return (
    <div className="calendar" aria-label="选择日计划日期">
      <div className="calendar-weekdays">{weekDays.map((day) => <span key={day}>{day}</span>)}</div>
      <div className="calendar-grid">
        {calendarDays(date).map((day) => {
          const inCurrentMonth = day.getMonth() === date.getMonth();
          const dayTasks = data.plans.day[localDateKey(day)] ?? [];
          const hasHigh = dayTasks.some((task) => task.priority === 'high' && !task.completed);
          const hasNormal = dayTasks.some((task) => task.priority === 'normal' && !task.completed);
          return (
            <button key={localDateKey(day)} className={`calendar-day ${inCurrentMonth ? '' : 'outside-month'} ${isSameLocalDay(day, today) ? 'current-day' : ''}`} onClick={() => onPickDay(day)} aria-label={`打开 ${day.getMonth() + 1}月${day.getDate()}日的日计划`}>
              <span>{day.getDate()}</span>
              <i className="calendar-dots">{hasHigh && <b className="high-dot" />}{hasNormal && <b />}</i>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function MainApp() {
  const [data, setData] = useState<TodoData>(emptyData);
  const [type, setType] = useState<PlanType>('day');
  const [date, setDate] = useState(() => new Date());
  const [newTitle, setNewTitle] = useState('');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [monthCalendarOpen, setMonthCalendarOpen] = useState(false);
  const [taskMenu, setTaskMenu] = useState<{ task: Task; x: number; y: number } | null>(null);
  const [completedExpanded, setCompletedExpanded] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const key = periodKey(type, date);
  const tasks = data.plans[type][key] ?? [];
  const completedCount = tasks.filter((task) => task.completed).length;
  const percentage = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0;
  const isMonth = type === 'month';
  const isDay = type === 'day';
  const activeTasks = tasks.filter((task) => !task.completed);
  const completedTasks = tasks.filter((task) => task.completed);

  useEffect(() => {
    window.todo.loadData().then((saved) => { setData(saved); setLoaded(true); });
  }, []);

  useEffect(() => {
    if (!taskMenu) return;
    const dismiss = () => setTaskMenu(null);
    window.addEventListener('click', dismiss);
    return () => window.removeEventListener('click', dismiss);
  }, [taskMenu]);

  useEffect(() => {
    setCompletedExpanded(false);
  }, [type, key]);

  const apply = (operation: Promise<TodoData>) => void operation.then(setData);
  const addTask = (event: FormEvent) => {
    event.preventDefault();
    if (!newTitle.trim()) return;
    apply(window.todo.addTask(type, key, newTitle, 'normal'));
    setNewTitle('');
  };
  const openDay = (day: Date) => {
    setDate(day);
    setMonthCalendarOpen(false);
    setType('day');
  };
  const dropTask = (targetTaskId: string) => {
    if (draggedTaskId && draggedTaskId !== targetTaskId) apply(window.todo.reorderTasks('day', key, draggedTaskId, targetTaskId));
    setDraggedTaskId(null);
  };
  const openTaskMenu = (task: Task, event: MouseEvent<HTMLLIElement>) => {
    if (!isDay) return;
    event.preventDefault();
    setTaskMenu({ task, x: Math.min(event.clientX, window.innerWidth - 150), y: Math.min(event.clientY, window.innerHeight - 88) });
  };
  const setTaskPriority = (priority: TaskPriority) => {
    if (!taskMenu) return;
    apply(window.todo.updateTaskPriority('day', key, taskMenu.task.id, priority));
    setTaskMenu(null);
  };
  const selectTab = (nextType: PlanType) => {
    setType(nextType);
    setMonthCalendarOpen(false);
    setTaskMenu(null);
  };
  const renderTask = (task: Task) => <TaskRow key={task.id} task={task} draggable={isDay} onToggle={() => apply(window.todo.toggleTask(type, key, task.id))} onUpdate={(title) => apply(window.todo.updateTask(type, key, task.id, title))} onDelete={() => apply(window.todo.deleteTask(type, key, task.id))} onDragStart={() => setDraggedTaskId(task.id)} onDrop={() => dropTask(task.id)} onContextMenu={(event) => openTaskMenu(task, event)} />;

  return (
    <main className="app-shell">
      <header className="app-header">
        <div className="brand"><span className="brand-mark"><Check size={16} strokeWidth={3} /></span><span>To Do List</span></div>
      </header>

      <nav className="tabs" aria-label="计划类型">
        {tabs.map((tab) => <button key={tab.type} className={type === tab.type ? 'active' : ''} onClick={() => selectTab(tab.type)}>{tab.label}</button>)}
      </nav>

      <section className={`content ${isMonth && monthCalendarOpen ? 'month-content' : ''}`} aria-busy={!loaded}>
        <div className="period-nav">
          <button className="icon-button" aria-label="上一周期" onClick={() => setDate((value) => shiftPeriod(type, value, -1))}><ChevronLeft size={18} /></button>
          {isMonth ? <button className="period-title month-title" aria-expanded={monthCalendarOpen} onClick={() => setMonthCalendarOpen((open) => !open)}>{periodLabel(type, date)}</button> : <div className="period-title">{periodLabel(type, date)}</div>}
          <button className="icon-button" aria-label="下一周期" onClick={() => setDate((value) => shiftPeriod(type, value, 1))}><ChevronRight size={18} /></button>
        </div>

        {isMonth && monthCalendarOpen ? <MonthCalendar date={date} data={data} onPickDay={openDay} /> : <>
          <div className="progress-section">
            <div className="progress-label"><span>完成进度</span><span>{completedCount}/{tasks.length} · {percentage}%</span></div>
            <div className="progress-track" aria-label={`完成进度 ${percentage}%`}><div className="progress-value" style={{ width: `${percentage}%` }} /></div>
          </div>

          <form className="add-task" onSubmit={addTask}>
            <input value={newTitle} maxLength={200} onChange={(event) => setNewTitle(event.target.value)} placeholder="添加一项计划..." aria-label="新任务标题" />
            <button className="add-button" type="submit" aria-label="添加任务" title="添加任务"><Plus size={20} /></button>
          </form>

          {!loaded ? <div className="empty-state">正在加载计划...</div> : tasks.length === 0 ? (
            <div className="empty-state"><Ellipsis size={26} /><span>这个周期还没有计划</span></div>
          ) : isDay ? (
            <div className="daily-task-groups">
              {activeTasks.length > 0 && <ul className="task-list">{activeTasks.map(renderTask)}</ul>}
              {completedTasks.length > 0 && <>
                <button className="completed-toggle" onClick={() => setCompletedExpanded((expanded) => !expanded)} aria-expanded={completedExpanded}>
                  <span>已完成 {completedTasks.length} 项</span>
                  {completedExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                {completedExpanded && <ul className="task-list completed-list">{completedTasks.map(renderTask)}</ul>}
              </>}
            </div>
          ) : (
            <ul className="task-list">{tasks.map(renderTask)}</ul>
          )}
        </>}
      </section>

      {taskMenu && <div className="task-context-menu" style={{ left: taskMenu.x, top: taskMenu.y }} role="menu">
        <button type="button" className={taskMenu.task.priority === 'normal' ? 'selected normal' : ''} onClick={() => setTaskPriority('normal')}><span className="menu-dot normal-dot" />设为普通任务</button>
        <button type="button" className={taskMenu.task.priority === 'high' ? 'selected high' : ''} onClick={() => setTaskPriority('high')}><span className="menu-dot high-dot" />设为优先任务</button>
      </div>}
    </main>
  );
}

export default function App() {
  return new URLSearchParams(window.location.search).get('mode') === 'orb' ? <Orb /> : <MainApp />;
}
