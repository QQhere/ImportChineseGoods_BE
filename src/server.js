require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const configViewEngine = require('./config/viewEngine');
const router = require('./routes/v1');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 8080;

app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                styleSrc: ["'self'", "'unsafe-inline'"],
                scriptSrc: ["'self'"],
                imgSrc: ["'self'", 'data:', 'https://res.cloudinary.com'],
            },
        },
        crossOriginEmbedderPolicy: false, // Allow embedding from Cloudinary
    })
);

const allowedOrigins = [
    'http://localhost:3000',
    process.env.FRONTEND_URL,
    process.env.ADMIN_URL,
].filter(Boolean);

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin) {
                return callback(null, true);
            }

            if (allowedOrigins.includes(origin)) {
                callback(null, true);
            } else {
                console.warn(`CORS blocked request from origin: ${origin}`);
                callback(new Error('Not allowed by CORS'));
            }
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
        preflightContinue: false,
        optionsSuccessStatus: 204,
    })
);

app.options('*', cors());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(cookieParser());

const passport = require('./config/passport');
app.use(passport.initialize());

const { sanitizeAll } = require('./middleware/sanitization');
app.use((req, res, next) => {
    if (req.path.startsWith('/v1/api/oauth')) {
        return next();
    }
    sanitizeAll(req, res, next);
});

const requestLogger = require('./middleware/requestLogger');
app.use(requestLogger);

configViewEngine(app);

app.use('/v1/api/', router);

require('./setup/setupDatabase')();

(async () => {
    try {
        app.listen(port, () => {
            console.log(`Backend Nodejs App listening on port ${port}`);
        });
    } catch (error) {
        console.log('>>> Error connect to DB: ', error);
    }
})();
