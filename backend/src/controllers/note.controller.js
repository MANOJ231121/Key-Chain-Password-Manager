const { validateNoteInput } = require('../utils/validation');
const {
  listNotes,
  getNote,
  createNote,
  updateNote,
  deleteNote,
} = require('../services/note.service');

async function list(req, res) {
  res.status(200).json(await listNotes(req.vaultKey));
}

async function getById(req, res) {
  res.status(200).json(await getNote(req.params.id, req.vaultKey));
}

async function create(req, res) {
  const input = validateNoteInput(req.body);
  res.status(201).json(await createNote(input, req.vaultKey));
}

async function update(req, res) {
  const input = validateNoteInput(req.body);
  res.status(200).json(await updateNote(req.params.id, input, req.vaultKey));
}

async function remove(req, res) {
  await deleteNote(req.params.id);
  res.status(204).send();
}

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
};
