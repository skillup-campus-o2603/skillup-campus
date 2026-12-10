import { Navigate, Route, Routes, useParams } from 'react-router';
import AppLayout from './components/layout/AppLayout.jsx';
import ProtectedRoute from './components/auth/ProtectedRoute.jsx';
import GuestOnlyRoute from './components/auth/GuestOnlyRoute.jsx';
import { useAuth } from './context/AuthContext.jsx';

//Auth and Identity
import Home from './pages/home.jsx';
import Login from './pages/login.jsx';
import Register from './pages/register.jsx';
import LostPassword from './pages/lostPassword.jsx';
import Profile from './pages/profile.jsx';
import NotFound from './pages/notFound.jsx';

//Student
import Dashboard from './pages/dashboard.jsx';
import Courses from './pages/courses.jsx';
import DetailsCourse from './pages/detailsCourse.jsx';
import JobBoard from './pages/jobBoard.jsx';
import DetailsJob from './pages/detailsJob.jsx';

//Teacher
import ControlPanel from './pages/controlPanel.jsx';

//Global administration
import ControlPanelAdmin from './pages/controlPanelAdmin.jsx';

// Courses management
import CreateCourse from './pages/createCourse.jsx';
import EditCourse from './pages/editCourse.jsx';

// Teachers management
import Teachers from './pages/teachers.jsx';
import CreateTeacher from './pages/createTeacher.jsx';
import EditTeacher from './pages/editTeacher.jsx';

// Students management
import Students from './pages/students.jsx';

// Administrators management
import Admins from './pages/admins.jsx';
import Users from './pages/users.jsx';
import CourseContent from './pages/courseContent.jsx';
import StartCourse from './pages/startCourse.jsx';
import CreateAdmin from './pages/createAdmin.jsx';
import EditAdmin from './pages/editAdmin.jsx';

const ADMIN = ['Administrator'];
const TEACHER = ['Teacher'];
const STUDENT = ['Student'];

function CourseContentEntry() {
    const { courseId } = useParams();
    const { user } = useAuth();

    // Los estudiantes siguen el reproductor secuencial; la vista content queda
    // para administración y docentes que gestionan los módulos y las lecciones.
    if (user?.role === 'Student') {
        return <Navigate to={`/courses/${courseId}/start`} replace />;
    }

    return <CourseContent />;
}

export default function App() {
    return (
        <Routes>
            <Route element={<AppLayout />}>
                {/*Auth and Identity
                El ProtectedRoute indica una ruta protegida, si no se posee tal rol, no podrá acceder a ella y será redirigido a courses. Si no se especifica rol, cualquier usuario logueado podrá acceder a la ruta.
                El GuestOnlyRoute indica que dichas rutas solo pueden ser accedidas por visitantes, es decir, todo usuario no logueado */}
                <Route index element={<Home />} />
                <Route path="login" element={<GuestOnlyRoute><Login /></GuestOnlyRoute>} />
                <Route path="register" element={<GuestOnlyRoute><Register /></GuestOnlyRoute>} />
                <Route path="lostPassword" element={<GuestOnlyRoute><LostPassword /></GuestOnlyRoute>} />
                <Route path="*" element={<NotFound />} />
                <Route path="profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

                {/*Student and course catalog */}
                <Route path="dashboard" element={<ProtectedRoute roles={STUDENT}><Dashboard /></ProtectedRoute>} />
                <Route path="courses" element={<Courses />} />
                <Route path="courses/:id" element={<DetailsCourse />} />
                {/* Modules and lessons management */}
                <Route path="courses/:courseId/content" element={<ProtectedRoute roles={[ADMIN, TEACHER, STUDENT]}><CourseContentEntry /></ProtectedRoute>} />
                <Route path="courses/:courseId/start" element={<ProtectedRoute roles={STUDENT}><StartCourse /></ProtectedRoute>} />

                <Route path="jobBoard" element={<ProtectedRoute roles={[ADMIN, STUDENT]}><JobBoard /></ProtectedRoute>} />
                <Route path="detailsJob" element={<ProtectedRoute roles={[ADMIN, STUDENT]}><DetailsJob /></ProtectedRoute>} />

                {/*Teacher */}
                <Route path="controlPanel" element={<ProtectedRoute roles={TEACHER}><ControlPanel /></ProtectedRoute>} />

                {/*Global administration */}
                <Route path="controlPanelAdmin" element={<ProtectedRoute roles={ADMIN}><ControlPanelAdmin /></ProtectedRoute>} />

                {/* Courses management */}
                <Route path="createCourse" element={<ProtectedRoute roles={ADMIN}><CreateCourse /></ProtectedRoute>} />
                <Route path="editCourse/:id" element={<ProtectedRoute roles={ADMIN}><EditCourse /></ProtectedRoute>} />

                {/* Teachers management */}
                <Route path="teachers" element={<ProtectedRoute roles={ADMIN}><Teachers /></ProtectedRoute>} />
                <Route path="createTeacher" element={<ProtectedRoute roles={ADMIN}><CreateTeacher /></ProtectedRoute>} />
                <Route path="editTeacher/:id" element={<ProtectedRoute roles={ADMIN}><EditTeacher /></ProtectedRoute>} />

                {/* Students management */}
                <Route path="students" element={<ProtectedRoute roles={ADMIN}><Students /></ProtectedRoute>} />

                {/* Administrators management */}
                <Route path="users" element={<ProtectedRoute roles={ADMIN}><Users /></ProtectedRoute>} />
                <Route path="admins" element={<ProtectedRoute roles={ADMIN}><Admins /></ProtectedRoute>} />
                <Route path="createAdmin" element={<ProtectedRoute roles={ADMIN}><CreateAdmin /></ProtectedRoute>} />
                <Route path="editAdmin/:id" element={<ProtectedRoute roles={ADMIN}><EditAdmin /></ProtectedRoute>} />
            </Route>
        </Routes>
    );
}
