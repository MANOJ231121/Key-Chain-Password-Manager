const { getSettings, updateSettings } = require('../services/settings.service');

async function get(req, res) {
  res.status(200).json(await getSettings());
}

async function update(req, res) {
  res.status(200).json(await updateSettings(req.body));
}

module.exports = {
  get,
  update,
};
