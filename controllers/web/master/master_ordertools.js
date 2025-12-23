// var PDFDocument = require('pdfkit');
const PDFDocument = require('pdfkit');
var ExcelJS = require('exceljs');
var connection = require("../../../config/db_prod");

function MasterOrderTools() {
    this.addForm = function (req, res) {
        res.render('master_ordertools/add', { title: 'Add New Order Tool' });
    };

    this.editForm = function (req, res) {
        var id = req.query.id;
        connection.acquire(function (err, con) {
            if (err) throw err;
            con.query('SELECT * FROM catalog_tools WHERE IdOrderTool = ?', [id], function (err, results) {
                con.release();
                if (err) {
                    console.log(err);
                    res.render('master_ordertools/edit', { data: {} });
                } else {
                    res.render('master_ordertools/edit', { data: results[0] });
                }
            });
        });
    };

    this.submitInsertOrderTool = function (req, res) {
        const toolImagePath = req.file ? `/uploads/${req.file.filename}` : ''; // Assuming file upload middleware is set up
        const { toolPartNumber, toolName, price, stock } = req.body;
        const createdAt = new Date();
    
        connection.acquire((err, con) => {
            if (err) throw err;
            const toolData = {
                toolsImage: toolImagePath,
                toolPartNumber,
                toolName,
                price,
                stock,
                createdAt,
                updatedAt: createdAt
            };
    
            con.query('INSERT INTO catalog_tools SET ?', toolData, (err) => {
                con.release();
                if (err) {
                    console.log(err);
                    res.redirect('/MasterOrderTools/Add');
                } else {
                    res.redirect('/MasterOrderTools/Index');
                }
            });
        });
    };
    
    this.submitUpdateOrderTool = function (req, res) {
        const id = req.params.id;
        const toolImagePath = req.file ? `/uploads/${req.file.filename}` : req.body.toolsImage;
        const { toolPartNumber, toolName, price, stock } = req.body;
        const updatedAt = new Date();
    
        connection.acquire((err, con) => {
            if (err) throw err;
            const updateData = {
                toolsImage: toolImagePath,
                toolPartNumber,
                toolName,
                price,
                stock,
                updatedAt
            };
    
            con.query('UPDATE catalog_tools SET ? WHERE IdOrderTool = ?', [updateData, id], (err) => {
                con.release();
                if (err) {
                    console.log(err);
                    res.redirect(`/MasterOrderTools/Edit?id=${id}`);
                } else {
                    res.redirect('/MasterOrderTools/Index');
                }
            });
        });
    };

    this.selectOrderTools = function (req, res) {
        connection.acquire(function (err, con) {
            if (err) throw err;
            con.query('SELECT * FROM catalog_tools', function (err, results) {
                con.release();
                if (err) {
                    console.log(err);
                } else {
                    res.render('master_ordertools/index', {
                        title: 'Data Master Order Tools',
                        data: results,
                        message: null
                    });
                }
            });
        });
    };

    this.deleteOrderTool = function (req, res) {
        var id = req.query.id;
        connection.acquire(function (err, con) {
            if (err) throw err;
            con.query('DELETE FROM catalog_tools WHERE IdOrderTool = ?', [id], function (err, results) {
                con.release();
                if (err) {
                    console.log(err);
                } else {
                    res.redirect('/MasterOrderTools/Index');
                }
            });
        });
    };

    this.viewForm = function (req, res) {
        var id = req.query.id;
        connection.acquire(function (err, con) {
            if (err) throw err;
            con.query('SELECT * FROM catalog_tools WHERE IdOrderTool = ?', [id], function (err, results) {
                con.release();
                if (err) {
                    console.log(err);
                    res.render('master_ordertools/view', { title: 'View Order Tool Data', data: {} });
                } else {
                    res.render('master_ordertools/view', { title: 'View Order Tool Data', data: results[0] });
                }
            });
        });
    };

    this.exportToPDF = function (req, res) {
        connection.acquire(function (err, con) {
            if (err) throw err;
            con.query('SELECT * FROM catalog_tools', function (err, results) {
                con.release();
                if (err) {
                    console.log(err);
                    res.redirect('/MasterOrderTools/Index');
                } else {
                    const doc = new PDFDocument({ margin: 40 });
                    const filename = 'order_tools.pdf';
                    
                    const options = {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                        hour12: false
                    };
                    const exportDate = new Date().toLocaleString('en-US', options);
    
                    res.setHeader('Content-Type', 'application/pdf');
                    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
                    doc.pipe(res);
    
                    doc.fontSize(20).text('Data Order Tools', { align: 'center' });
                    doc.fontSize(10).text(`Data diexport pada: ${exportDate}`, { align: 'center' });
                    doc.moveDown(1);
    
                    const tableTop = doc.y + 20;
                    const columnWidths = {
                        number: 40,
                        partNumber: 120,
                        toolName: 150,
                        price: 60,
                        stock: 120,
                        image: 80
                    };
                    const headerHeight = 25;
    
                    doc.fillColor('#34495e').rect(50, tableTop, 500, headerHeight).fill();
                    doc.fillColor('#ffffff').fontSize(10)
                        .text('ID', 55, tableTop + 5, { width: columnWidths.number, align: 'center' })
                        .text('Nomor Part', 95, tableTop + 5, { width: columnWidths.partNumber, align: 'left' })
                        .text('Nama Tool', 215, tableTop + 5, { width: columnWidths.toolName, align: 'left' })
                        .text('Harga', 365, tableTop + 5, { width: columnWidths.price, align: 'center' })
                        .text('Stok', 425, tableTop + 5, { width: columnWidths.stock, align: 'center' })
                        .text('Gambar', 485, tableTop + 5, { width: columnWidths.image, align: 'center' }); // Header for image
    
                    doc.moveTo(50, tableTop + headerHeight).lineTo(550, tableTop + headerHeight).stroke();
    
                    let rowPosition = tableTop + headerHeight + 10;
                    results.forEach((row, index) => {
                        doc.fillColor(index % 2 === 0 ? '#f8f9fa' : '#ffffff')
                            .rect(50, rowPosition - 5, 500, 30).fill();
    
                        doc.fillColor('black').fontSize(10);
                        doc.text(row.IdOrderTool || index + 1, 55, rowPosition, { width: columnWidths.number, align: 'center' });
                        doc.text(row.toolPartNumber, 95, rowPosition, { width: columnWidths.partNumber, align: 'left' });
                        doc.text(row.toolName, 215, rowPosition, { width: columnWidths.toolName, align: 'left' });
                        doc.text(parseInt(row.price), 365, rowPosition, { width: columnWidths.price, align: 'center' });
                        doc.text(row.stock, 425, rowPosition, { width: columnWidths.stock, align: 'center' });
    
                        const imagePath = `./uploads/${row.toolsImage}`;
                        try {
                            const img = doc.image(imagePath, 485, rowPosition - 20, { width: 50, height: 50 });
                        } catch (error) {
                            console.log(`Error loading image for ID ${row.IdOrderTool}: ${error.message}`);
                        }
    
                        rowPosition += 30;
    
                        if (rowPosition > 750) {
                            doc.fontSize(10).text(`Page ${doc.pageNumber}`, { align: 'center', baseline: 'bottom', margin: 40 });
                            doc.addPage();
                            rowPosition = 50;
                        }
    
                        doc.moveTo(50, rowPosition - 5).lineTo(550, rowPosition - 5).stroke();
                    });
    
                    const totalItems = results.length;
                    rowPosition += 10;
                    doc.fontSize(12).text(`Total Items: ${totalItems}`, 50, rowPosition, { align: 'left' });
                    doc.moveDown();
    
                    doc.on('page-added', () => {
                        doc.fontSize(10).text(`Page ${doc.pageNumber}`, { align: 'center', baseline: 'bottom', margin: 40 });
                    });
    
                    doc.end();
                }
            });
        });
    };
    

    this.exportToExcel = function (req, res) {
        connection.acquire(function (err, con) {
            if (err) throw err;
            con.query('SELECT * FROM catalog_tools', function (err, results) {
                con.release();
                if (err) {
                    console.log(err);
                    res.redirect('/MasterOrderTools/Index');
                } else {
                    const workbook = new ExcelJS.Workbook();
                    const worksheet = workbook.addWorksheet('Order Tools');

                    worksheet.columns = [
                        { header: 'ID', key: 'IdOrderTool', width: 10 },
                        { header: 'Part Number', key: 'toolPartNumber', width: 20 },
                        { header: 'Tool Name', key: 'toolName', width: 30 },
                        { header: 'Price', key: 'price', width: 10 },
                        { header: 'Stock', key: 'stock', width: 10 }
                    ];

                    worksheet.addRows(results);

                    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
                    res.setHeader('Content-Disposition', 'attachment; filename="order_tools.xlsx"');

                    workbook.xlsx.write(res).then(() => {
                        res.end();
                    });
                }
            });
        });
    };
}

module.exports = MasterOrderTools;