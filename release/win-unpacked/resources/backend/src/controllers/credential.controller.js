const { validateCredentialInput } = require('../utils/validation');
const {
  listCredentials,
  getCredential,
  createCredential,
  updateCredential,
  deleteCredential,
} = require('../services/credential.service');

async function list(req, res) {
  res.status(200).json(await listCredentials(req.vaultKey));
}

async function getById(req, res) {
  res.status(200).json(await getCredential(req.params.id, req.vaultKey));
}

async function create(req, res) {
  const input = validateCredentialInput(req.body);
  res.status(201).json(await createCredential(input, req.vaultKey));
}

async function update(req, res) {
  const input = validateCredentialInput(req.body);
  res.status(200).json(await updateCredential(req.params.id, input, req.vaultKey));
}

async function remove(req, res) {
  await deleteCredential(req.params.id);
  res.status(204).send();
}

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
};
