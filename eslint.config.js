const js = require('@eslint/js');
const prettier = require('eslint-plugin-prettier');
const prettierConfig = require('eslint-config-prettier');

module.exports = [
    {
        ignores: [
            '**/node_modules/**',
            '**/dist/**',
            '**/build/**',
            '**/logs/**',
            '**/*.log',
            '**/.env*',
            '**/package-lock.json',
        ],
    },
    js.configs.recommended,
    {
        files: ['**/*.js'],
        languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'commonjs',
            globals: {
                // Node.js globals
                process: 'readonly',
                console: 'readonly',
                __dirname: 'readonly',
                __filename: 'readonly',
                module: 'readonly',
                require: 'readonly',
                exports: 'readonly',
                Buffer: 'readonly',
                setTimeout: 'readonly',
                clearTimeout: 'readonly',
                setInterval: 'readonly',
                clearInterval: 'readonly',
                setImmediate: 'readonly',
                clearImmediate: 'readonly',
            },
        },
        plugins: {
            prettier,
        },
        rules: {
            ...prettierConfig.rules,
            'no-console': 'off',
            'no-unused-vars': [
                'warn',
                {
                    argsIgnorePattern: '^_',
                    varsIgnorePattern: '^_',
                },
            ],
            'no-undef': 'error',
            'prefer-const': 'warn',
            'no-var': 'warn',
            eqeqeq: ['warn', 'always'],
            curly: ['warn', 'all'],
            'brace-style': ['warn', '1tbs'],
            'comma-dangle': ['warn', 'only-multiline'],
            quotes: ['warn', 'single', { avoidEscape: true }],
            semi: ['warn', 'always'],
            indent: ['warn', 4, { SwitchCase: 1 }],
            'linebreak-style': 'off', // Disabled for Windows compatibility
            'no-multiple-empty-lines': ['warn', { max: 1 }],
            'no-trailing-spaces': 'warn',
            'prettier/prettier': [
                'warn',
                {
                    endOfLine: 'auto',
                },
            ],
        },
    },
];
