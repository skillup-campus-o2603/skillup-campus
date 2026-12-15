import { Outlet } from 'react-router';
import { useAuth } from '../../context/AuthContext.jsx';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';

export default function AppLayout() {
    const { user } = useAuth();
    const isAdministrator = user?.role === 'Administrator';

    return (
        <div className={`app-shell${isAdministrator ? ' app-shell-admin' : ''}`}>
            <Navbar />
            <main className="main-content " id="contenido-principal">
                <Outlet />
            </main>
            <Footer />
            {/* {!isAdministrator && <Footer />} */}
        </div>
    );
}
