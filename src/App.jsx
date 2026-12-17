import { lazy, Suspense, useEffect } from 'react';
import { ClockProvider } from './context/ClockContext.jsx';
import { NotificationsProvider } from './context/NotificationsContext.jsx';
import { ScheduleProvider } from './context/ScheduleContext.jsx';
import { SettingsProvider } from './context/SettingsContext.jsx';
import { TaskEditorProvider } from './context/TaskEditorContext.jsx';
import { TasksProvider } from './context/TasksContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { NavigationProvider, useNavigation } from './context/NavigationContext.jsx';
import { AiProvider } from './context/AiContext.jsx';
import { ContentProvider } from './context/ContentContext.jsx';
import { LearningProvider } from './context/LearningContext.jsx';
import { AppLayout } from './components/layout/AppLayout.jsx';
import { ScheduleGate } from './components/layout/ScheduleGate.jsx';
import { NAV_BY_ID } from './components/layout/nav.js';
import { ErrorBoundary } from './components/ui/ErrorBoundary.jsx';
import { PageSkeleton } from './components/ui/Loaders.jsx';

// Каждый раздел — отдельный файл сборки: первый экран грузится быстрее
const PAGES = {
  dashboard: lazy(() => import('./pages/Dashboard.jsx')),
  schedule: lazy(() => import('./pages/Schedule.jsx')),
  homework: lazy(() => import('./pages/Homework.jsx')),
  calendar: lazy(() => import('./pages/Calendar.jsx')),
  stats: lazy(() => import('./pages/Statistics.jsx')),
  settings: lazy(() => import('./pages/Settings.jsx')),
  courses: lazy(() => import('./pages/Courses.jsx')),
  course: lazy(() => import('./pages/Course.jsx')),
  lesson: lazy(() => import('./pages/Lesson.jsx')),
  assistant: lazy(() => import('./pages/Assistant.jsx')),
  teacher: lazy(() => import('./pages/Teacher.jsx')),
  'teacher-course': lazy(() => import('./pages/TeacherCourse.jsx')),
  'teacher-lesson': lazy(() => import('./pages/TeacherLesson.jsx')),
};
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

// Урок → следующий урок — новая страница: состояние теста и прокрутка не переносятся
const pageKey = (route) => (['lesson', 'course', 'teacher-course', 'teacher-lesson'].includes(route.name) ? `${route.name}:${route.params.course || ''}:${route.params.id || ''}` : route.name);

function CurrentPage() {
  const { route } = useNavigation();
  const Page = PAGES[route.name] || NotFound;
  const meta = NAV_BY_ID[route.name];

  useEffect(() => {
    document.title = meta ? `${meta.title} · StudyFlow College` : 'StudyFlow College';
  }, [meta]);

  return (
    <ErrorBoundary resetKey={route.name}>
      <Suspense fallback={<PageSkeleton />}>
        <ScheduleGate>
          <div className="page" key={pageKey(route)}>
            <Page params={route.params} />
          </div>
        </ScheduleGate>
      </Suspense>
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <ClockProvider>
        <SettingsProvider>
          <ScheduleProvider>
            <TasksProvider>
              <ContentProvider>
                <LearningProvider>
                  <AiProvider>
                    <NotificationsProvider>
                      <NavigationProvider>
                        <TaskEditorProvider>
                          <AppLayout>
                            <CurrentPage />
                          </AppLayout>
                        </TaskEditorProvider>
                      </NavigationProvider>
                    </NotificationsProvider>
                  </AiProvider>
                </LearningProvider>
              </ContentProvider>
            </TasksProvider>
          </ScheduleProvider>
        </SettingsProvider>
      </ClockProvider>
    </ToastProvider>
  );
}
