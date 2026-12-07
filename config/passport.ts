import LocalStrategy from "passport-local";
import passport from "passport";
import bcrypt from "bcryptjs";
import prismaClient from "../prisma/client.ts";
import { type Request } from "express";
import { type User } from "../prisma/generated/client.ts";

type VerifyDone = (
  error: unknown,
  user?: Express.User | false,
  options?: { message: string },
) => void;

async function verify(
  req: Request,
  username: string,
  password: string,
  done: VerifyDone,
) {
  try {
    const user: User | null = await prismaClient.user.findUnique({
      where: { username },
    });
    if (!user) {
      req.flash("messages", "invalid username or password.");
      return done(null, false);
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      req.flash("messages", "invalid username or password.");
      return done(null, false);
    }

    return done(null, { id: user.id });
  } catch (error) {
    console.error(error);
    done(error);
  }
}

const strategy = new LocalStrategy(
  {
    passReqToCallback: true,
  },
  verify,
);
passport.use(strategy);

// Passport stores this ID in the session to identify the user on later requests.
passport.serializeUser((user, done) => {
  done(null, user.id);
});

// On a later request, Passport passes the stored ID here.
// Load the user so Passport can attach them to req.user.
passport.deserializeUser(async (id: Express.User["id"], done) => {
  try {
    const user = await prismaClient.user.findUnique({
      where: { id },
      select: {
        id: true,
      },
    });
    done(null, user ?? false);
  } catch (error) {
    console.error(error);
    done(error);
  }
});
