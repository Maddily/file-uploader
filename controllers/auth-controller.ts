import bcrypt from "bcryptjs";
import prismaClient from "../prisma/client.ts";
import { matchedData, validationResult } from "express-validator";
import { type Request, type Response, type NextFunction } from "express";

function showSignUpForm(req: Request, res: Response) {
  const messages = {
    username: req.flash("username"),
    password: req.flash("password"),
    "confirm-password": req.flash("confirm-password"),
    general: req.flash("messages"),
  };

  res.render("sign-up", {
    title: "sign up",
    stylesheet: "sign-up",
    messages,
  });
}

async function signUp(req: Request, res: Response, next: NextFunction) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      for (const error of errors.array()) {
        if (error.type === "field") {
          req.flash(error.path, String(error.msg));
        } else {
          req.flash("messages", String(error.msg));
        }
      }
      return req.session.save((error) => {
        if (error) return next(error);
        res.redirect("/sign-up");
      });
    }

    const { username, password } = matchedData(req);

    const hashedPassword = await bcrypt.hash(password, 10);
    await prismaClient.user.create({
      data: {
        username,
        password: hashedPassword,
      },
    });

    res.redirect("/login");
  } catch (error) {
    console.error(error);
    next(error);
  }
}

function showLoginForm(req: Request, res: Response) {
  const messages = {
    username: req.flash("username"),
    password: req.flash("password"),
    general: req.flash("messages"),
  };

  res.render("login", {
    title: "login",
    stylesheet: "login",
    messages,
  });
}

function login(req: Request, res: Response, next: NextFunction) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      for (const error of errors.array()) {
        if (error.type === "field") {
          req.flash(error.path, String(error.msg));
        } else {
          req.flash("messages", String(error.msg));
        }
      }
      return req.session.save((error) => {
        if (error) return next(error);
        res.redirect("/login");
      });
    }

    next();
  } catch (error) {
    console.error(error);
    next(error);
  }
}

function logout(req: Request, res: Response, next: NextFunction) {
  req.logout((error) => {
    if (error) {
      return next(error);
    }
    res.redirect("/");
  });
}

export { showSignUpForm, signUp, showLoginForm, login, logout };
