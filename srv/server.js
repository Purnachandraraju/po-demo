const cds = require('@sap/cds');
require('dotenv').config();

cds.on('bootstrap', (app) => {
    app.get('/health', (_req, res) => {
        res.status(200).json({ status: 'UP' });
    });
});

module.exports = cds.server;
