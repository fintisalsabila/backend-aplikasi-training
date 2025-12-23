// const connection = require("../../../config/db_prod");
// const excel = require('exceljs');  // Using exceljs for Excel exports

// function ReportAuditTools() {

//     // Export audit tools to Excel
//     this.exportToExcel = function(req, res) {
//         connection.acquire(function(err, con) {
//             if (err) throw err;
            
//             // Query to fetch all audit tools data
//             con.query('SELECT * FROM audit_tools', function(err, results) {
//                 con.release();
//                 if (err) {
//                     console.log(err);
//                     return res.status(500).send("Error fetching audit tools data");
//                 }

//                 // Create a new Excel workbook and sheet
//                 let workbook = new excel.Workbook();
//                 let worksheet = workbook.addWorksheet('Audit Tools');

//                 // Add headers to the Excel sheet
//                 worksheet.columns = [
//                     { header: 'IdTool', key: 'IdTool', width: 10 },
//                     { header: 'ToolName', key: 'toolName', width: 30 },
//                     { header: 'ToolDetail', key: 'toolDetail', width: 30 },
//                     { header: 'Status', key: 'status', width: 10 },
//                     { header: 'Created At', key: 'created_at', width: 20 },
//                     { header: 'Updated At', key: 'updatedAt', width: 20 }
//                 ];

//                 // Add data rows from the database
//                 results.forEach((row) => {
//                     worksheet.addRow(row);
//                 });

//                 // Send the Excel file to the client
//                 res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
//                 res.setHeader('Content-Disposition', 'attachment; filename=audit_tools.xlsx');
//                 workbook.xlsx.write(res)
//                     .then(() => {
//                         res.end();
//                     })
//                     .catch((err) => {
//                         console.log(err);
//                         res.status(500).send("Error exporting audit tools to Excel");
//                     });
//             });
//         });
//     };
// }

// module.exports = ReportAuditTools;
