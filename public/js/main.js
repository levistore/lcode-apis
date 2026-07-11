const api = {
    request: async (url, options = {}) => {
        const token = localStorage.getItem('token');
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        try {
            const response = await fetch(url, { ...options, headers });
            const data = await response.json();
            
            if (response.status === 401 && !url.includes('/login')) {
                // Token expired or invalid, just logout for simplicity in v1
                localStorage.removeItem('token');
                window.location.href = '/login';
            }
            
            if (!response.ok) {
                throw new Error(data.message || 'Something went wrong');
            }
            
            return data;
        } catch (error) {
            throw error;
        }
    }
};

const checkAuth = () => {
    const token = localStorage.getItem('token');
    const isAuthPage = window.location.pathname === '/login' || window.location.pathname === '/register';
    
    if (token) {
        document.querySelectorAll('.guest-only').forEach(el => el.style.display = 'none');
        document.querySelectorAll('.auth-only').forEach(el => el.style.display = 'inline-block');
        if (isAuthPage) window.location.href = '/dashboard';
    } else {
        document.querySelectorAll('.guest-only').forEach(el => el.style.display = 'inline-block');
        document.querySelectorAll('.auth-only').forEach(el => el.style.display = 'none');
        if (window.location.pathname === '/dashboard') window.location.href = '/login';
    }
};

const logout = () => {
    localStorage.removeItem('token');
    window.location.href = '/';
};

document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            logout();
        });
    }
});
