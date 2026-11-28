import { useEffect, useState } from 'react';
import { getHealth } from '../services/api';

const MVP_MODULES = [
    {
        title: 'Report Lost & Found',
        description:
            'Publish structured lost or found item reports with optional images and descriptive locations.',
    },
    {
        title: 'Browse & Search',
        description:
            'Filter active listings by keyword, category, type, location, and status with pagination.',
    },
    {
        title: 'AI-Assisted Matching',
        description:
            'Compare active lost reports against eligible found candidates with explainable relevance suggestions.',
    },
    {
        title: 'Controlled Claims',
        description:
            'Submit ownership verification messages and let listing owners accept, reject, or track recovery.',
    },
];

export default function Home() {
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

    return (
        <section className="home">
            <div className="hero">
                <h1>Findora</h1>
                <p className="subtitle">
                    AI-assisted lost-and-found web portal to centralize reports, surface potential
                    matches, and manage verified item claims.
                </p>

                <div className="status-card" aria-live="polite">
                    <strong>Backend API Status: </strong>
                    {health.state === 'loading' && <span>Checking /api/v1/health...</span>}
                    {health.state === 'ready' && (
                        <span className="status-ok">
                            Connected ({health.data?.status}) — DB: {health.data?.database}
                        </span>
                    )}
                    {health.state === 'error' && (
                        <span className="status-err">Unavailable ({health.error})</span>
                    )}
                </div>
            </div>

            <div className="module-grid">
                {MVP_MODULES.map((mod) => (
                    <article key={mod.title} className="module-card">
                        <h2>{mod.title}</h2>
                        <p>{mod.description}</p>
                    </article>
                ))}
            </div>
        </section>
    );
}
