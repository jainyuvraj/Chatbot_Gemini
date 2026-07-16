import { Router, Request, Response, NextFunction } from "express";
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import session from "express-session";
import ConnectPgSimple from "connect-pg-simple";
import { supabaseAdmin } from "./db.js";

const PgSession = ConnectPgSimple(session);

// ─── Session Middleware ─────────────────────────────────────────────────────

export function createSessionMiddleware() {
  // Use Postgres session store only if DATABASE_URL is provided.
  // Falls back to in-memory store for development (sessions reset on server restart).
  const store = process.env.DATABASE_URL
    ? new PgSession({
        conString: process.env.DATABASE_URL,
        tableName: "session",
        createTableIfMissing: false,
      })
    : undefined; // express-session uses MemoryStore by default

  if (!process.env.DATABASE_URL) {
    console.warn("⚠️  DATABASE_URL not set — using in-memory session store (sessions will reset on restart).");
  }

  return session({
    store,
    secret: process.env.SESSION_SECRET || "dev-secret-change-in-production",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    },
  });
}

// ─── Passport Configuration ─────────────────────────────────────────────────

export function configurePassport() {
  // Serialize: store only the user's internal DB id in the session cookie
  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  // Deserialize: look up the full user record from Supabase using the id in the session
  passport.deserializeUser(async (id: string, done) => {
    try {
      const { data, error } = await supabaseAdmin
        .from("users")
        .select("*")
        .eq("id", id)
        .single();
      if (error || !data) return done(null, false);
      done(null, data);
    } catch (err) {
      done(err, null);
    }
  });

  // Google OAuth Strategy
  // When Google returns the user's profile, we upsert them in our DB
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        callbackURL: `${process.env.APP_URL || "http://localhost:3000"}/api/auth/google/callback`,
        scope: ["profile", "email"],
      },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          const picture = profile.photos?.[0]?.value;

          if (!email) {
            return done(new Error("No email returned from Google"), undefined);
          }

          // Upsert: insert the user if they don't exist, or update name/picture if they do
          const { data, error } = await supabaseAdmin
            .from("users")
            .upsert(
              {
                google_id: profile.id,
                email,
                name: profile.displayName,
                picture,
              },
              { onConflict: "google_id" }
            )
            .select()
            .single();

          if (error) return done(error, undefined);
          return done(null, data);
        } catch (err: any) {
          return done(err, undefined);
        }
      }
    )
  );
}

// ─── Auth Routes ────────────────────────────────────────────────────────────

export const authRouter = Router();

// Start Google OAuth flow
authRouter.get(
  "/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);

// Google redirects here after user consents
authRouter.get(
  "/google/callback",
  passport.authenticate("google", { failureRedirect: "/?auth_error=1" }),
  (_req: Request, res: Response) => {
    // On success, redirect to home (React app takes over)
    res.redirect("/");
  }
);

// Return current logged-in user (React calls this on mount to check auth state)
authRouter.get("/me", (req: Request, res: Response) => {
  if (req.isAuthenticated && req.isAuthenticated() && req.user) {
    const user = req.user as any;
    res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      picture: user.picture,
    });
  } else {
    res.status(401).json({ error: "Not authenticated" });
  }
});

// Logout — destroys the session
authRouter.post("/logout", (req: Request, res: Response, next: NextFunction) => {
  req.logout((err) => {
    if (err) return next(err);
    req.session.destroy(() => {
      res.clearCookie("connect.sid");
      res.json({ success: true });
    });
  });
});

// ─── Middleware: Protect API routes ─────────────────────────────────────────

// Use this on any route that requires login
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ error: "Authentication required. Please log in." });
}
