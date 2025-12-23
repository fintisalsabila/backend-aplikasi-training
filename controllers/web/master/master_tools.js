var connection = require("../../../config/db_prod");
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
var path = require('path');

function MasterTools() {
    this.addForm = function(req, res) {
        res.render('master_tools/add', { title: 'Add New Tool' });
    };

    this.editForm = function(req, res) {
        var id = req.query.id;
        connection.acquire(function(err, con) {
            if (err) throw err;
            con.query(`
                SELECT mt.*, a.photoPath, a.kondisi, a.description 
                FROM master_tools mt
                LEFT JOIN audits a ON mt.IdTool = a.IdTool
                WHERE mt.IdTool = ?
            `, [id], function(err, results) {
                con.release();
                if (err) {
                    console.log(err);
                    res.render('master_tools/edit', { data: {} });
                } else {
                    res.render('master_tools/edit', { data: results[0] });
                }
            });
        });
    };
    

    this.submitInsertMasterTool = function(req, res) {
        var toolName = req.body.toolName;
        var toolDetail = req.body.toolDetail;
        var status = req.body.status;
        var createdAt = new Date();
        var createdBy = req.session.user.id;

        connection.acquire(function(err, con) {
            if (err) throw err;

            con.query('INSERT INTO master_tools SET ?', {
                toolName: toolName,
                toolDetail: toolDetail,
                status: status,
                createdAt: createdAt,
                createdBy: createdBy,
                updatedAt: createdAt
            }, function(err, results) {
                con.release();
                if (err) {
                    console.log(err);
                    res.redirect('/MasterTools/Add');
                } else {
                    res.redirect('/MasterTools/Index');
                }
            });
        });
    };

    this.submitUpdateMasterTool = function(req, res) {
        var id = req.params.id;
        var toolName = req.body.toolName;
        var toolDetail = req.body.toolDetail;
        var status = req.body.status;
        var updatedAt = new Date();
        var updateData = {
            toolName: toolName,
            toolDetail: toolDetail,
            status: status,
            updatedAt: updatedAt,
        };
    
        if (req.file) {
            // Assuming the image is uploaded to a directory like 'uploads' and req.file.path gives the file path
            updateData.photoPath = `/uploads/${req.file.filename}`;
        }
    
        connection.acquire(function(err, con) {
            if (err) throw err;
            con.query('UPDATE master_tools SET ? WHERE IdTool = ?', [updateData, id], function(err, results) {
                con.release();
                if (err) {
                    console.log(err);
                    res.redirect('/MasterTools/Edit?id=' + id);
                } else {
                    res.redirect('/MasterTools/Index');
                }
            });
        });
    };
    
    this.selectMasterTools = function(req, res) {
        connection.acquire(function(err, con) {
            if (err) throw err;
            con.query(`
                SELECT mt.*, a.photoPath, a.kondisi, a.description
                FROM master_tools mt
                LEFT JOIN audits a ON mt.IdTool = a.IdTool
                GROUP BY mt.IdTool
                ORDER BY a.auditDate DESC
            `, function(err, results) {
                con.release();
                if (err) {
                    console.log(err);
                } else {
                    res.render('master_tools/index', {
                        title: 'Data Master Tools',
                        data: results,
                        message: null
                    });
                }
            });
        });
    };
    
    this.deleteMasterTool = function(req, res) {
        var id = req.query.id;
        connection.acquire(function(err, con) {
            if (err) throw err;
            con.query('DELETE FROM master_tools WHERE IdTool =?', [id], function(err, results) {
                con.release();
                if (err) {
                    console.log(err);
                } else {
                    res.redirect('/MasterTools/Index');
                }
            });
        });
    };

    this.viewForm = function(req, res) {
        var id = req.query.id;
        connection.acquire(function(err, con) {
            if (err) throw err;
            con.query(`
                SELECT mt.*, a.photoPath, a.kondisi, a.description
                FROM master_tools mt
                LEFT JOIN audits a ON mt.IdTool = a.IdTool
                WHERE mt.IdTool = ?
            `, [id], function(err, results) {
                con.release();
                if (err) {
                    console.log(err);
                    res.render('master_tools/view', { title: 'View Tool Data', data: {} });
                } else {
                    res.render('master_tools/view', { title: 'View Tool Data', data: results[0] });
                }
            });
        });
    };
    

    //masih ada yang perlu diperbaiki, bagian descriptionnya ke crop
    const PDFDocument = require('pdfkit');

this.exportPDF = function(req, res) {
    connection.acquire(function(err, con) {
        if (err) throw err;
        con.query(`
            SELECT mt.*, a.photoPath, a.kondisi, a.description
            FROM master_tools mt
            LEFT JOIN audits a ON mt.IdTool = a.IdTool
        `, function(err, results) {
            con.release();
            if (err) {
                console.log(err);
                return res.status(500).send('Error generating PDF');
            }

            const doc = new PDFDocument({ margin: 40 });
            const filename = 'data-audit-tools.pdf';

            // Format export date with time
            const options = { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false };
            const exportDate = new Date().toLocaleString('en-US', options);

            res.setHeader('Content-disposition', `attachment; filename=${filename}`);
            res.setHeader('Content-type', 'application/pdf');
            doc.pipe(res);

            doc.fontSize(20).text('Data Audit Tools', { align: 'center' });
            doc.fontSize(10).text(`Data diexport pada: ${exportDate}`, { align: 'center' });
            doc.moveDown(1);

            const tableTop = doc.y + 20;
            const columnWidths = { 
                number: 20,
                toolName: 100,
                toolDetail: 100,
                status: 50,
                condition: 50,
                description: 120
            };
            const headerHeight = 25;

            doc.fillColor('#34495e').rect(50, tableTop, 500, headerHeight).fill();
            doc.fillColor('#ffffff').fontSize(10)
                .text('ID', 55, tableTop + 5, { width: columnWidths.number, align: 'center' })
                .text('Nama', 85, tableTop + 5, { width: columnWidths.toolName, align: 'left' })
                .text('Detail', 185, tableTop + 5, { width: columnWidths.toolDetail, align: 'left' })
                .text('Status', 285, tableTop + 5, { width: columnWidths.status, align: 'center' })
                .text('Kondisi', 335, tableTop + 5, { width: columnWidths.condition, align: 'center' })
                .text('Deskripsi', 385, tableTop + 5, { width: columnWidths.description, align: 'left' });

            doc.moveTo(50, tableTop + headerHeight).lineTo(550, tableTop + headerHeight).stroke();

            let rowPosition = tableTop + headerHeight + 10;
            results.forEach((tool, index) => {
                doc.fillColor(index % 2 === 0 ? '#f8f9fa' : '#ffffff')
                    .rect(50, rowPosition - 5, 500, 30).fill();

                doc.fillColor('black').fontSize(10);
                doc.text(tool.IdTool || index + 1, 55, rowPosition, { width: columnWidths.number, align: 'center' });
                doc.text(tool.toolName, 85, rowPosition, { width: columnWidths.toolName, align: 'left' });
                doc.text(tool.toolDetail, 185, rowPosition, { width: columnWidths.toolDetail, align: 'left' });
                doc.text(tool.status, 285, rowPosition, { width: columnWidths.status, align: 'center' });
                doc.text(tool.kondisi || 'null', 335, rowPosition, { width: columnWidths.condition, align: 'center' });
                doc.text(tool.description || 'null', 385, rowPosition, { width: columnWidths.description, align: 'left' });

                rowPosition += 30;
                if (rowPosition > 750) {
                    doc.addPage();
                    rowPosition = 50;
                }

                doc.moveTo(50, rowPosition - 5).lineTo(550, rowPosition - 5).stroke();
            });

            doc.end();
        });
    });
};


    
    this.exportExcel = function(req, res) {
        connection.acquire(function(err, con) {
            if (err) throw err;
            con.query(`
                SELECT mt.*, a.photoPath, a.kondisi, a.description
                FROM master_tools mt
                LEFT JOIN audits a ON mt.IdTool = a.IdTool
            `, function(err, results) {
                con.release();
                if (err) {
                    console.log(err);
                    return res.status(500).send('Error generating Excel file');
                }
    
                const workbook = new ExcelJS.Workbook();
                const worksheet = workbook.addWorksheet('Master Tools Data');
    
                worksheet.columns = [
                    { header: 'Photo', key: 'photoPath', width: 20 },
                    { header: 'Tool Name', key: 'toolName', width: 30 },
                    { header: 'Tool Detail', key: 'toolDetail', width: 40 },
                    { header: 'Status', key: 'status', width: 15 },
                    { header: 'Condition', key: 'kondisi', width: 15 },
                    { header: 'Description', key: 'description', width: 40 }
                ];
    
                worksheet.getRow(1).font = { bold: true };
                worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };
    
                results.forEach(tool => {
                    worksheet.addRow({
                        photoPath: tool.photoPath,
                        toolName: tool.toolName,
                        toolDetail: tool.toolDetail,
                        status: tool.status,
                        kondisi: tool.kondisi,
                        description: tool.description
                    });
                });
    
                res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
                res.setHeader('Content-Disposition', 'attachment; filename=data_audit_tools.xlsx');
    
                workbook.xlsx.write(res).then(() => {
                    res.end();
                });
            });
        });
    };
}    

module.exports = MasterTools;
