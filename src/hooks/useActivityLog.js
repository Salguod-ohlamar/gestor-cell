import { useEffect, useState } from 'react';

export const useActivityLog = () => {
    const [activityLog, setActivityLog] = useState(() => {
        try {
            const saved = localStorage.getItem('boycell-activityLog');
            if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed)) return parsed;
            }
        } catch (error) {
            console.error('Erro ao carregar o log de atividades:', error);
        }
        return [];
    });

    useEffect(() => {
        try {
            localStorage.setItem('boycell-activityLog', JSON.stringify(activityLog));
        } catch (error) {
            console.error('Erro ao salvar o log de atividades:', error);
        }
    }, [activityLog]);

    const logAdminActivity = (adminName, action, details) => {
        const newLogEntry = {
            id: Date.now(),
            timestamp: new Date(),
            admin: adminName || 'Sistema',
            action,
            details,
        };
        setActivityLog(prevLog => [newLogEntry, ...prevLog].slice(0, 500));
    };

    return { activityLog, logAdminActivity };
};
