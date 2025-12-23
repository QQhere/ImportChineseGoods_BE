require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const configViewEngine = require('./config/viewEngine');
const router = require('./routes/v1');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 8080;

// Security headers with Helmet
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

//config cors
const allowedOrigins = [
    'http://localhost:3000',
    process.env.FRONTEND_URL,
    process.env.ADMIN_URL,
].filter(Boolean);

app.use(
    cors({
        origin: (origin, callback) => {
            // Allow requests with no origin (mobile apps, Postman, etc.)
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

//config req.body
app.use(express.json()); // for json
app.use(express.urlencoded({ extended: true })); // for form data

//config cookie parser
app.use(cookieParser());

// Passport configuration for OAuth
const passport = require('./config/passport');
app.use(passport.initialize());

//input sanitization middleware
const { sanitizeAll } = require('./middleware/sanitization');
app.use(sanitizeAll);

//request logging middleware
const requestLogger = require('./middleware/requestLogger');
app.use(requestLogger);

//config template engine
configViewEngine(app);

//khai báo route
app.use('/v1/api/', router);

require('./setup/setupDatabase')();

// Start cron jobs
const { startAllCronJobs } = require('./cron');

(async () => {
    try {
        app.listen(port, () => {
            console.log(`Backend Nodejs App listening on port ${port}`);

            // Start cron jobs after server is ready
            startAllCronJobs();
        });
    } catch (error) {
        console.log('>>> Error connect to DB: ', error);
    }
})();
