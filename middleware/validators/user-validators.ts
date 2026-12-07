import { body } from "express-validator";
import prismaClient from "../../prisma/client.ts";

const validateSignUp = [
  body("username")
    .isString()
    .withMessage("username must be a string.")
    .bail()
    .trim()
    .notEmpty()
    .withMessage("username is required.")
    .bail()
    .isLength({ min: 3, max: 30 })
    .withMessage("username must be between 3 and 30 characters.")
    .bail()
    .matches(/^[A-Za-z0-9_]+$/)
    .withMessage("username can only contain letters, numbers, or underscores.")
    .bail()
    .custom(async (value) => {
      const user = await prismaClient.user.findUnique({
        where: { username: value },
      });
      if (user) throw new Error("username already in use.");
    }),
  body("password")
    .isString()
    .withMessage("password must be a string.")
    .bail()
    .notEmpty()
    .withMessage("password is required.")
    .bail()
    .isLength({ min: 12 })
    .withMessage("password must be at least 12 characters")
    .bail()
    // bcrypt only considers the first 72 UTF-8 bytes,
    // so longer passwords are rejected rather than silently truncated
    .isByteLength({ max: 72 })
    .withMessage("password must be no more than 72 bytes."),
  body("confirm-password")
    .isString()
    .withMessage("confirm password must be a string.")
    .bail()
    .notEmpty()
    .withMessage("confirm password is required.")
    .bail()
    .custom((value, { req }) => {
      return value === req.body.password;
    })
    .withMessage("passwords do not match."),
];

const validateLogin = [
  body("username")
    .isString()
    .withMessage("username must be a string.")
    .bail()
    .trim()
    .notEmpty()
    .withMessage("username is required."),
  body("password")
    .isString()
    .withMessage("password must be a string.")
    .bail()
    .notEmpty()
    .withMessage("password is required."),
];

export { validateSignUp, validateLogin };
