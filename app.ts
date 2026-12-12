import express from "express";
import expressSession from "express-session";
import "dotenv/config";
import path, { dirname } from "node:path";
import flash from "connect-flash";
import { fileURLToPath } from "node:url";
import { PrismaSessionStore } from "@quixo3/prisma-session-store";
import prismaClient from "./prisma/client.ts";
import authRouter from "./routes/auth-router.ts";
import passport from "passport";

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Import the entire Passport config module so app.ts knows about it
import "./config/passport.ts";
import fileRouter from "./routes/file-router.ts";

// -------------- SESSION SETUP ----------------
const sessionStore = new PrismaSessionStore(prismaClient, {
  checkPeriod: 2 * 60 * 1000,
  dbRecordIdIsSessionId: true,
});

const sessionSecret = process.env.SESSION_SECRET;

if (!sessionSecret) {
  throw new Error("SESSION_SECRET must be set");
}

const isProduction = process.env.NODE_ENV === "production";

app.use(
  expressSession({
    cookie: {
      maxAge: 24 * 60 * 60 * 1000, // 1 day,
      secure: isProduction,
    },
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    store: sessionStore,
  }),
);

// -------------- PASSPORT AUTHENTICATION ----------------
app.use(passport.session());

// Use flash middleware for flash messages
app.use(flash());

app.use(express.static(path.join(__dirname, "public/images")));
app.use(express.static(path.join(__dirname, "public/styles")));
app.use(express.static(path.join(__dirname, "public/scripts")));
app.use("/", authRouter);
app.use("/", fileRouter);

app.listen(PORT, (error) => {
  if (error) throw error;
  console.log("App is running...");
});
