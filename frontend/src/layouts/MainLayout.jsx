import Navbar from '../components/Navbar';

export default function MainLayout({ children }) {
    return (
        <div className="app-shell">
            <Navbar />
            <main className="container main-content">{children}</main>
            <footer className="footer">
                <div className="container">Findora — AI-Assisted Lost &amp; Found Portal (MVP)</div>
            </footer>
        </div>
    );
}
