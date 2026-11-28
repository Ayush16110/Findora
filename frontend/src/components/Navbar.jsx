import { Link } from 'react-router-dom';

export default function Navbar() {
    return (
        <header className="navbar">
            <div className="container navbar-inner">
                <Link to="/" className="brand">
                    Findora
                </Link>
                <nav aria-label="Main navigation" className="nav-links">
                    <Link to="/">Home</Link>
                    <span className="nav-badge">MVP Setup</span>
                </nav>
            </div>
        </header>
    );
}
