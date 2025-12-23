var MasterTraining = require('../../../controllers/web/master/master_training');
var masterTraining = new MasterTraining();

module.exports = {
    configure: function(app) {
        app.route('/MasterTraining/Index').get(masterTraining.selectMasterTrain);
        app.route('/MasterTraining/Add').get(masterTraining.addForm);
        app.route('/MasterTraining/AddSubmit').post(masterTraining.submitInsertMasterTrain);
        app.route('/MasterTraining/Edit').get(masterTraining.editForm);
        app.route('/MasterTraining/EditSubmit/:id').post(masterTraining.submitUpdateMasterTrain);
        app.route('/MasterTraining/Delete').get(masterTraining.deleteMasterTrain);
        app.route('/MasterTraining/View').get(masterTraining.viewForm);
        app.route('/MasterTraining/Download/:fileName').get(masterTraining.downloadFile);
        app.route('/MasterTraining/ViewPDF/:fileName').get(masterTraining.viewPDF);

        app.route('/MasterTraining/ExportPDF').get(masterTraining.exportPDF);
        app.route('/MasterTraining/ExportExcel').get(masterTraining.exportExcel);

        app.route('/MasterTraining/Stats').get(masterTraining.getTrainingStatistics);
        app.route('/MasterTraining/TrainingCountOverTime').get(masterTraining.getTrainingCountOverTime);
        app.route('/MasterTraining/TrainingLocations').get(masterTraining.getTrainingLocations);
        app.route('/MasterTraining/TrainingTypes').get(masterTraining.getTrainingTypes);
    }
};