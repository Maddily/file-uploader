// Workaround for the installed Passport Local types resolving as non-constructable
// with this project's TypeScript/NodeNext setup. Remove if the package types resolve
// correctly and `new LocalStrategy(...)` type-checks without this declaration.

declare module "passport-local" {
  import express = require("express");
  import passport = require("passport");

  interface StrategyOptions {
    usernameField?: string;
    passwordField?: string;
    session?: boolean;
    passReqToCallback?: false;
  }

  interface StrategyOptionsWithRequest {
    usernameField?: string;
    passwordField?: string;
    session?: boolean;
    passReqToCallback: true;
  }

  interface VerifyOptions {
    message: string;
  }

  type VerifyFunctionWithRequest = (
    req: express.Request,
    username: string,
    password: string,
    done: (
      error: any,
      user?: Express.User | false,
      options?: VerifyOptions,
    ) => void,
  ) => void;

  type VerifyFunction = (
    username: string,
    password: string,
    done: (
      error: any,
      user?: Express.User | false,
      options?: VerifyOptions,
    ) => void,
  ) => void;

  const Strategy: {
    new (
      options: StrategyOptionsWithRequest,
      verify: VerifyFunctionWithRequest,
    ): passport.Strategy;
    new (options: StrategyOptions, verify: VerifyFunction): passport.Strategy;
    new (verify: VerifyFunction): passport.Strategy;
  };

  export = Strategy;
}
