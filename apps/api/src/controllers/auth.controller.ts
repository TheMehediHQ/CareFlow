import type { ApiSuccessResponse, AuthResponse, AuthUser } from "@careflow/shared";
import type { RequestHandler } from "express";
import { getCurrentUser, loginUser, registerPatient } from "../services/auth.service";

export const registerController: RequestHandler = async (req, res, next) => {
  try {
    const result = await registerPatient(req.body, req.ip);
    const payload: ApiSuccessResponse<AuthResponse> = { success: true, data: result };
    res.status(201).json(payload);
  } catch (error) {
    next(error);
  }
};

export const loginController: RequestHandler = async (req, res, next) => {
  try {
    const result = await loginUser(req.body);
    const payload: ApiSuccessResponse<AuthResponse> = { success: true, data: result };
    res.status(200).json(payload);
  } catch (error) {
    next(error);
  }
};

export const meController: RequestHandler = async (req, res, next) => {
  try {
    const user = await getCurrentUser(req.user!.id);
    const payload: ApiSuccessResponse<AuthUser> = { success: true, data: user };
    res.status(200).json(payload);
  } catch (error) {
    next(error);
  }
};
