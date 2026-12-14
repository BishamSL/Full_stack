import * as service from './product.service.js';

export const create = async (req, res) => {
  res.status(201).json(await service.createProduct(req.body));
};

export const getOne = async (req, res) => {
  res.json(await service.getProduct(req.validatedParams.id));
};

export const list = async (req, res) => {
  res.json(await service.listProducts(req.validatedQuery));
};

export const update = async (req, res) => {
  res.json(await service.updateProduct(req.validatedParams.id, req.body));
};

export const remove = async (req, res) => {
  await service.deleteProduct(req.validatedParams.id);
  res.status(204).end();
};
