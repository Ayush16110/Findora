import { body } from 'express-validator';

const NAME_MIN_LENGTH = 2;
const NAME_MAX_LENGTH = 80;
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 128;

function emailRule() {
    return body('email')
        .trim()
        .toLowerCase()
        .notEmpty()
        .withMessage('Email is required')
        .bail()
        .isEmail()
        .withMessage('Email format is invalid');
}

export const registerValidator = [
    body('name')
        .trim()
        .notEmpty()
        .withMessage('Name is required')
        .bail()
        .isLength({ min: NAME_MIN_LENGTH, max: NAME_MAX_LENGTH })
        .withMessage(`Name must be between ${NAME_MIN_LENGTH} and ${NAME_MAX_LENGTH} characters`),
    emailRule(),
    body('password')
        .isString()
        .withMessage('Password is required')
        .bail()
        .notEmpty()
        .withMessage('Password is required')
        .bail()
        .isLength({ min: PASSWORD_MIN_LENGTH, max: PASSWORD_MAX_LENGTH })
        .withMessage(
            `Password must be between ${PASSWORD_MIN_LENGTH} and ${PASSWORD_MAX_LENGTH} characters`
        )
        .bail()
        .matches(/^(?=.*[A-Za-z])(?=.*\d)/)
        .withMessage('Password must contain at least one letter and one number'),
];

export const loginValidator = [
    emailRule(),
    body('password')
        .isString()
        .withMessage('Password is required')
        .bail()
        .notEmpty()
        .withMessage('Password is required'),
];
