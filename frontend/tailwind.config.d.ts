declare const _default: {
    darkMode: ["class"];
    content: string[];
    theme: {
        extend: {
            fontFamily: {
                sans: [string, string, string];
                heading: [string, string, string, string];
            };
            colors: {
                background: string;
                surface: string;
                primary: string;
                accent: string;
                success: string;
                warning: string;
                danger: string;
                border: string;
                text: {
                    primary: string;
                    muted: string;
                };
            };
            boxShadow: {
                glow: string;
            };
            borderRadius: {
                '2xl': string;
            };
            animation: {
                'slow-spin': string;
                float: string;
            };
            keyframes: {
                float: {
                    '0%, 100%': {
                        transform: string;
                    };
                    '50%': {
                        transform: string;
                    };
                };
            };
        };
    };
    plugins: any[];
};
export default _default;
