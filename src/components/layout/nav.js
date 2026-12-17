import { Bot, CalendarDays, CalendarRange, ChartColumn, ClipboardList, GraduationCap, LayoutDashboard, Presentation, Settings } from 'lucide-react';

// Разделы приложения: порядок здесь — порядок в меню.
// teacher: true — пункт видит только преподаватель.
export const NAV = [
  { id: 'dashboard', label: 'Dashboard', title: 'Dashboard', icon: LayoutDashboard },
  { id: 'courses', label: 'Курсы', title: 'Курсы', icon: GraduationCap },
  { id: 'schedule', label: 'Расписание', title: 'Расписание', icon: CalendarRange },
  { id: 'homework', label: 'Домашние задания', title: 'Домашние задания', icon: ClipboardList },
  { id: 'calendar', label: 'Календарь', title: 'Календарь', icon: CalendarDays },
  { id: 'stats', label: 'Статистика', title: 'Статистика', icon: ChartColumn },
  { id: 'assistant', label: 'ИИ-помощник', title: 'ИИ-помощник', icon: Bot },
  { id: 'teacher', label: 'Кабинет преподавателя', title: 'Кабинет преподавателя', icon: Presentation, teacher: true },
  { id: 'settings', label: 'Настройки', title: 'Настройки', icon: Settings },
];

// Вложенные страницы: в меню подсвечивается родительский раздел
const SUB = [
  { id: 'course', title: 'Курс', parent: 'courses' },
  { id: 'lesson', title: 'Урок', parent: 'courses' },
  { id: 'teacher-course', title: 'Редактор курса', parent: 'teacher' },
  { id: 'teacher-lesson', title: 'Редактор урока', parent: 'teacher' },
];

export const NAV_BY_ID = Object.fromEntries([...NAV, ...SUB].map((n) => [n.id, n]));

export const navFor = (role) => NAV.filter((n) => !n.teacher || role === 'teacher');

export const activeSection = (routeName) => NAV_BY_ID[routeName]?.parent || routeName;
