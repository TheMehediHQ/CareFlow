import { loginSchema, registerSchema } from "@careflow/shared";
import { Router, type Router as ExpressRouter } from "express";
import { loginController, meController, registerController } from "../controllers/auth.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { validateRequest } from "../middlewares/validate.middleware";

export const authRouter: ExpressRouter = Router();

authRouter.post("/register", validateRequest({ body: registerSchema }), registerController);
authRouter.post("/login", validateRequest({ body: loginSchema }), loginController);
authRouter.get("/me", authenticate, meController);
