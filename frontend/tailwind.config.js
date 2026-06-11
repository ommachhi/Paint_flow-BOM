export default {
    darkMode: ['class'],
    content: ['./index.html', './src/**/*.{ts,tsx}'],
    theme: {
        extend: {
            fontFamily: {
                sans: ['"DM Sans"', 'ui-sans-serif', 'system-ui'],
                heading: ['"Plus Jakarta Sans"', 'sans-serif'],
                body: ['"DM Sans"', 'sans-serif'],
            },
            colors: {
                primary: '#3B0FA0',
                'primary-light': '#5B21B6',
                sidebar: '#1E0A5C',
                accent: '#F59E0B', // Amber
                success: '#10B981', // Green
                warning: '#F59E0B',
                danger: '#EF4444',
                border: '#E2E8F0',
            },
            boxShadow: {
                glow: '0 20px 60px rgba(99, 102, 241, 0.24)',
            },
            borderRadius: {
                '2xl': '1.25rem',
            },
            animation: {
                'slow-spin': 'spin 14s linear infinite',
                float: 'float 6s ease-in-out infinite',
            },
            keyframes: {
                float: {
                    '0%, 100%': { transform: 'translateY(0px)' },
                    '50%': { transform: 'translateY(-8px)' },
                },
            },
        },
    },
    plugins: [],
};
