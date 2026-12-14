import * as service from './order.service.js';

export const create = async (req, res) => {
  res.status(201).json(await service.createOrder(req.user.id, req.body));
};

export const list = async (req, res) => {
  res.json(await service.listMyOrders(req.user.id, req.validatedQuery));
};

export const listAll = async (req, res) => {
  res.json(await service.listAllOrders(req.validatedQuery));
};

export const getOne = async (req, res) => {
  res.json(await service.getOrder(req.user, req.validatedParams.id));
};

export const updateStatus = async (req, res) => {
  res.json(await service.updateStatus(req.validatedParams.id, req.body.status));
};
