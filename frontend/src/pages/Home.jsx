import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getHealth } from '../services/api';

const MVP_MODULES = [
    {
        step: '01',
        title: 'Accounts & Profile',
        status: 'Ready',
        description:
            'Register, sign in securely with HttpOnly session cookies, and manage your display profile.',
    },
    {
        step: '02',
        title: 'Lost & Found Reports',
        status: 'My Items Ready',
        description:
            'Publish structured lost or found item reports with optional images and track your listings.',
    },
    {
        step: '03',
        title: 'AI-Assisted Matching',
        status: 'Planned',
        description:
            'Compare active lost reports against eligible found candidates with explainable relevance suggestions.',
    },
    {
        step: '04',
        title: 'Controlled Claims',
        status: 'My Claims Ready',
        description:
            'Submit ownership verification messages and let listing owners accept, reject, or track recovery.',
    },
];

export default function Home() {
    const { isAuthenticated, user } = useAuth();
    const [health, setHealth] = useState({ state: 'loading', data: null, error: null });

    useEffect(() => {
        let active = true;

        getHealth()
            .then((res) => {
                if (active) {
                    setHealth({ state: 'ready', data: res.data, error: null });
                }
            })
            .catch((err) => {
                if (active) {
                    setHealth({ state: 'error', data: null, error: err.message });
                }
            });

        return () => {
            active = false;
        };
    }, []);

    const isDbConnected = health.data?.database === 'connected';

    return (
        <section className="home">
            <div className="hero">
                <span className="hero-eyebrow">AI-Assisted Lost &amp; Found Portal</span>
                <h1>Recover lost belongings with structured matching &amp; verified claims.</h1>
                <p className="subtitle">
                    Findora centralizes lost and found reports, replaces scattered chat posts, and
                    guides owners and finders through a controlled verification workflow.
                </p>

                <div className="hero-actions">
                    {isAuthenticated ? (
                        <>
                            <Link to="/dashboard" className="btn btn-primary">
                                Open Dashboard ({user?.name})
                            </Link>
                            <Link to="/my-items" className="btn btn-secondary">
                                My Items
                            </Link>
                            <Link to="/my-claims" className="btn btn-secondary">
                                My Claims
                            </Link>
                        </>
                    ) : (
                        <>
                            <Link to="/register" className="btn btn-primary">
                                Get Started
                            </Link>
                            <Link to="/login" className="btn btn-secondary">
                                Log In
                            </Link>
                        </>
                    )}
                </div>

                <div className="status-card" aria-live="polite">
                    <span
                        className={`status-dot ${
                            health.state === 'ready'
                                ? isDbConnected
                                    ? 'dot-ok'
                                    : 'dot-warn'
                                : health.state === 'error'
                                  ? 'dot-err'
                                  : ''
                        }`}
                        aria-hidden="true"
                    />
                    <span>
                        <strong>API:</strong>{' '}
                        {health.state === 'loading' && 'Checking /api/v1/health...'}
                        {health.state === 'ready' && (
                            <>
                                <span className="status-ok">Connected</span> —{' '}
                                <strong>Database:</strong>{' '}
                                <span className={isDbConnected ? 'status-ok' : 'status-warn'}>
                                    {health.data?.database}
                                </span>
                            </>
                        )}
                        {health.state === 'error' && (
                            <span className="status-err">Unavailable ({health.error})</span>
                        )}
                    </span>
                </div>
            </div>

            <div className="module-grid">
                {MVP_MODULES.map((mod) => (
                    <article key={mod.title} className="module-card">
                        <div className="module-card-top">
                            <span className="module-step">{mod.step}</span>
                            <span className="badge badge-neutral">{mod.status}</span>
                        </div>
                        <h2>{mod.title}</h2>
                        <p>{mod.description}</p>
                    </article>
                ))}
            </div>
        </section>
    );
}
