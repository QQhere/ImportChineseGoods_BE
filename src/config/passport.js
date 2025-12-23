require('dotenv').config();
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const oauthService = require('../services/oauthService');

passport.serializeUser((user, done) => {
    done(null, { id: user.id, type: user.type });
});

passport.deserializeUser(async (obj, done) => {
    try {
        const user = await oauthService.findUserById(obj.id, obj.type);
        done(null, user);
    } catch (error) {
        done(error, null);
    }
});

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    passport.use(
        new GoogleStrategy(
            {
                clientID: process.env.GOOGLE_CLIENT_ID,
                clientSecret: process.env.GOOGLE_CLIENT_SECRET,
                callbackURL: process.env.GOOGLE_CALLBACK_URL,
                scope: ['profile', 'email'],
            },
            async (accessToken, refreshToken, profile, done) => {
                try {
                    const result = await oauthService.findOrCreateOAuthUser({
                        provider: 'google',
                        providerId: profile.id,
                        email: profile.emails?.[0]?.value,
                        name: profile.displayName,
                        avatar: profile.photos?.[0]?.value,
                        accessToken,
                        refreshToken,
                        profileData: {
                            familyName: profile.name?.familyName,
                            givenName: profile.name?.givenName,
                            locale: profile._json?.locale,
                        },
                    });

                    if (result.success) {
                        return done(null, result.customer);
                    } else {
                        return done(null, false, { message: result.message });
                    }
                } catch (error) {
                    return done(error, null);
                }
            }
        )
    );
    console.log('Google OAuth đã cấu hình thành công');
} else {
    console.warn('Google OAuth chưa được cấu hình. Vui lòng thiết lập biến môi trường.');
}

module.exports = passport;
