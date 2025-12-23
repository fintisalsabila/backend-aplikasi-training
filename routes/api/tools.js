const tools = require('../../controllers/api/tools');

module.exports = {
    configure: function(app) {
        app.route('/listAudits').get(tools.listAudits);
        app.route('/addAudit').post(tools.addAudit);
        app.route('/listTools').get(tools.listTools);
        app.route('/listCatalogTools').get(tools.listCatalogTools);
        app.route('/addTool').post(tools.addTool);
        app.route('/addToolOrder').post(tools.addToolOrder);
    }
};
