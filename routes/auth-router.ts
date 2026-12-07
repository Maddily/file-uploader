import {
  Router,
  type Request,
  type Response,
  type NextFunction,
} from "express";
import {
  signUp,
  showSignUpForm,
  showLoginForm,
  login,
  logout,
} from "../controllers/auth-controller.ts";
import {
  validateSignUp,
  validateLogin,
} from "../middleware/validators/user-validators.ts";
import passport, { type AuthenticateCallback } from "passport";
import {
  checkNotAuthenticated,
  checkAuthenticated,
} from "../middleware/auth.ts";

const authRouter = Router();

authRouter.get("/sign-up", checkNotAuthenticated, showSignUpForm);
authRouter.post("/sign-up", checkNotAuthenticated, validateSignUp, signUp);
authRouter.get("/login", checkNotAuthenticated, showLoginForm);
authRouter.post(
  "/login",
  checkNotAuthenticated,
  validateLogin,
  login,
  (req: Request, res: Response, next: NextFunction) => {
    /**
     * Pass a callback function instead of the options object
     * to have control over redirection.
     * `req.session.save(callback)` guarantees the session, including
     * the flashed messages from the verify function, is fully written
     * to the sessions table before `res.redirect` fires,
     * fixing the race condition.
     */
    const authenticateCallback: AuthenticateCallback = (error, user) => {
      if (error) return next(error);

      if (!user)
        return req.session.save((error) => {
          if (error) return next(error);
          res.redirect("/login");
        });

      req.logIn(user, (error) => {
        if (error) return next(error);

        req.session.save((error) => {
          if (error) return next(error);
          res.redirect("/");
        });
      });
    };
    passport.authenticate("local", authenticateCallback)(req, res, next);
  },
);
authRouter.post("/logout", checkAuthenticated, logout);

export default authRouter;
