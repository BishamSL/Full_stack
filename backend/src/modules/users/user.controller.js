import * as service from './user.service.js';

export const register = async (req, res) => {
  const user = await service.register(req.body);
  res.status(201).json(user);
};

export const login = async (req, res) => {
  res.json(await service.login(req.body));
};

export const getMe = async (req, res) => {
  res.json(await service.getProfile(req.user.id));
};

export const updateMe = async (req, res) => {
  res.json(await service.updateProfile(req.user.id, req.body));
};
