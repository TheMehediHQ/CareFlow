import type { RequestHandler } from "express";
import type { ZodTypeAny } from "zod";
import { AppError } from "../lib/errors";

export interface ValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

export const validateRequest = (schemas: ValidationSchemas): RequestHandler => {
  return (req, _res, next) => {
    try {
      if (schemas.body) {
        const result = schemas.body.safeParse(req.body);
        if (!result.success) {
          next(
            new AppError(
              400,
              "VALIDATION_ERROR",
              "Invalid request body",
              result.error.flatten().fieldErrors,
            ),
          );
          return;
        }
        req.body = result.data;
      }

      if (schemas.query) {
        const result = schemas.query.safeParse(req.query);
        if (!result.success) {
          next(
            new AppError(
              400,
              "VALIDATION_ERROR",
              "Invalid query parameters",
              result.error.flatten().fieldErrors,
            ),
          );
          return;
        }
        req.query = result.data as typeof req.query;
      }

      if (schemas.params) {
        const result = schemas.params.safeParse(req.params);
        if (!result.success) {
          next(
            new AppError(
              400,
              "VALIDATION_ERROR",
              "Invalid route parameters",
              result.error.flatten().fieldErrors,
            ),
          );
          return;
        }
        req.params = result.data as typeof req.params;
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};
