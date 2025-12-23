var connection = require("../../../config/db_prod");
var request = require('request');
var uuidv1 = require('uuid/v1');
var path = require('path');
var PDFDocument = require('pdfkit');
var ExcelJS = require('exceljs');

function MasterTraining() {
    this.addForm = function(req, res) {
        connection.acquire(function(err, con) {
            if (err) throw err;
            con.query('SELECT IdModul, modulName FROM master_modul', function(err, results) {
                con.release();
                if (err) {
                    console.log(err);
                    res.render('master_training/add', { modules: [] });
                } else {
                    res.render('master_training/add', { modules: results });
                }
            });
        });
    };

    this.editForm = function(req, res) {
        var id = req.query.id;
        connection.acquire(function(err, con) {
            if (err) throw err;
            con.query('SELECT * FROM master_training WHERE IdTraining = ?', [id], function(err, trainingResults) {
                if (err) {
                    con.release();
                    console.log(err);
                    res.render('master_training/edit', { data: {}, modules: [] });
                } else {
                    con.query('SELECT IdModul, modulName FROM master_modul', function(err, moduleResults) {
                        con.release();
                        if (err) {
                            console.log(err);
                            res.render('master_training/edit', { data: trainingResults[0], modules: [] });
                        } else {
                            res.render('master_training/edit', { data: trainingResults[0], modules: moduleResults });
                        }
                    });
                }
            });
        });
    };

    this.submitInsertMasterTrain = function(req, res) {
        var trainingName = req.body.trainingName;
        var participant = req.body.participant;
        var trainingStartDate = req.body.trainingStartDate;
        var trainingEndDate = req.body.trainingEndDate;
        var createdAt = new Date();
        var createdBy = req.session.user.id;
        var modifiedAt = new Date();
        var modifiedBy = req.session.user.id;
        var modulNames = req.body.modulName;

        connection.acquire(function(err, con) {
            if (err) throw err;

            con.query('SELECT IFNULL(MAX(IdTraining), 29999) + 1 AS nextId FROM master_training', function(err, results) {
                if (err) {
                    con.release();
                    console.log(err);
                    return;
                }

                var nextIdTraining = results[0].nextId;

                con.query('INSERT INTO master_training SET ?', {
                    IdTraining: nextIdTraining,
                    trainingName: trainingName,
                    participant: participant,
                    trainingStartDate: trainingStartDate,
                    trainingEndDate: trainingEndDate,
                    createdAt: createdAt,
                    createdBy: createdBy,
                    modifiedAt: modifiedAt,
                    modifiedBy: modifiedBy
                }, async function(err, results) {
                    if (err) {
                        con.release();
                        console.log(err);
                    } else {
                        try {
                            modulNames = Array.isArray(modulNames) ? modulNames : [modulNames];

                            for (let modulName of modulNames) {
                                let modulId = await getModulId(modulName, con);
                                if (modulId) {
                                    let nextIdModulTraining = await getNextIdModulTraining(con);
                                    await insertModulTraining(con, {
                                        IdModulTraining: nextIdModulTraining,
                                        IdTraining: nextIdTraining,
                                        IdModul: modulId,
                                        createdAt: createdAt,
                                        createdBy: createdBy,
                                        modifiedAt: modifiedAt,
                                        modifiedBy: modifiedBy
                                    });
                                }
                            }
                            con.release();
                            res.redirect('/MasterTraining/Index');
                        } catch (error) {
                            console.log(error);
                            con.release();
                        }
                    }
                });
            });
        });
    };

    function getNextIdModulTraining(con) {
        return new Promise(function(resolve, reject) {
            con.query('SELECT IFNULL(MAX(IdModulTraining), 999999999) + 1 AS nextId FROM modul_training', function(err, results) {
                if (err) {
                    reject(err);
                } else {
                    resolve(results[0].nextId);
                }
            });
        });
    }

    function getModulId(modulName, con) {
        return new Promise(function(resolve, reject) {
            con.query('SELECT IdModul FROM master_modul WHERE modulName = ?', [modulName], function(err, results) {
                if (err) {
                    reject(err);
                } else {
                    if (results.length > 0) {
                        resolve(results[0].IdModul);
                    } else {
                        resolve(null);
                    }
                }
            });
        });
    }

    function insertModulTraining(con, data) {
        return new Promise(function(resolve, reject) {
            con.query('INSERT INTO modul_training SET ?', data, function(err, results) {
                if (err) {
                    reject(err);
                } else {
                    resolve(results);
                }
            });
        });
    }

    this.submitUpdateMasterTrain = function(req, res) {
        var id = req.params.id;
        var trainingName = req.body.trainingName;
        var participant = req.body.participant;
        var trainingStartDate = req.body.trainingStartDate;
        var trainingEndDate = req.body.trainingEndDate;
        var modulNames = req.body.modulName;
        var files = req.files;
    
        connection.acquire(function(err, con) {
            if (err) throw err;
    
            con.query('UPDATE master_training SET ? WHERE IdTraining = ?', [{ trainingName, participant, trainingStartDate, trainingEndDate }, id], function(err, results) {
                if (err) {
                    con.release();
                    console.log(err);
                    res.redirect('/MasterTraining/Edit?id=' + id);
                } else {
                    if (modulNames) {
                        modulNames = Array.isArray(modulNames) ? modulNames : [modulNames];
    
                        con.query('DELETE FROM modul_training WHERE IdTraining = ?', [id], async function(err, results) {
                            if (err) {
                                con.release();
                                console.log(err);
                            } else {
                                try {
                                    for (let modulName of modulNames) {
                                        let modulId = await getModulId(modulName, con);
                                        if (modulId) {
                                            let nextIdModulTraining = await getNextIdModulTraining(con);
                                            await insertModulTraining(con, {
                                                IdModulTraining: nextIdModulTraining,
                                                IdTraining: id,
                                                IdModul: modulId,
                                                createdAt: new Date(),
                                                createdBy: req.session.user.id,
                                                modifiedAt: new Date(),
                                                modifiedBy: req.session.user.id
                                            });
                                        }
                                    }
    
                                    for (let file of files) {
                                        let modulId = await getModulId(file.originalname, con);
                                        if (modulId) {
                                            await updateModulFile(con, modulId, file.filename);
                                        }
                                    }
    
                                    con.release();
                                    res.redirect('/MasterTraining/Index');
                                } catch (error) {
                                    console.log(error);
                                    con.release();
                                    res.redirect('/MasterTraining/Edit?id=' + id);
                                }
                            }
                        });
                    } else {
                        con.release();
                        res.redirect('/MasterTraining/Index');
                    }
                }
            });
        });
    };
    
    function updateModulFile(con, modulId, fileName) {
        return new Promise(function(resolve, reject) {
            con.query('UPDATE master_modul SET fileUpload = ? WHERE IdModul = ?', [fileName, modulId], function(err, results) {
                if (err) {
                    reject(err);
                } else {
                    resolve(results);
                }
            });
        });
    }

    this.selectMasterTrain = function(req, res) {
        connection.acquire(function(err, con) {
            if (err) throw err;
            con.query(`
                SELECT 
                    mt.IdTraining,
                    mt.trainingName,
                    mt.participant,
                    mt.trainingStartDate,
                    mt.trainingEndDate,
                    GROUP_CONCAT(mm.modulName ORDER BY mm.modulName SEPARATOR ', ') AS modulNames
                FROM 
                    master_training mt
                LEFT JOIN 
                    modul_training mtg ON mt.IdTraining = mtg.IdTraining
                LEFT JOIN 
                    master_modul mm ON mtg.IdModul = mm.IdModul
                GROUP BY 
                    mt.IdTraining
            `, function(err, results) {
                con.release();
                if (err) {
                    console.log(err);
                } else {
                    res.render('master_training/index', {
                        title: 'Data Master Training',
                        data: results,
                        message: null
                    });
                }
            });
        });
    };
    

    this.deleteMasterTrain = function(req, res) {
        var id = req.query.id;
        connection.acquire(function(err, con) {
            if (err) throw err;
            con.query('DELETE FROM modul_training WHERE IdTraining =?', [id], function(err, results) {
                if (err) {
                    con.release();
                    console.log(err);
                } else {
                    con.query('DELETE FROM master_training WHERE IdTraining =?', [id], function(err, results) {
                        con.release();
                        if (err) {
                            console.log(err);
                        } else {
                            res.redirect('/MasterTraining/Index');
                        }
                    });
                }
            });
        });
    };

    this.viewForm = function(req, res) {
        var id = req.query.id;
        connection.acquire(function(err, con) {
            if (err) throw err;
            con.query('SELECT * FROM master_training WHERE IdTraining = ?', [id], function(err, trainingResults) {
                if (err) {
                    con.release();
                    console.log(err);
                    res.render('master_training/view', { title: 'View Data Master Training', data: {} });
                } else {
                    con.query(`
                        SELECT mm.modulName, mm.fileUpload
                        FROM modul_training mt
                        INNER JOIN master_modul mm ON mt.IdModul = mm.IdModul
                        WHERE mt.IdTraining = ?
                    `, [id], function(err, moduleResults) {
                        con.release();
                        if (err) {
                            console.log(err);
                            res.render('master_training/view', { title: 'View Data Master Training', data: trainingResults[0], modulNames: [], files: [] });
                        } else {
                            var modulNames = moduleResults.map(function(item) {
                                return item.modulName;
                            });
                            var files = moduleResults.map(function(item) {
                                return { modulName: item.modulName, fileUpload: item.fileUpload };
                            });
                            res.render('master_training/view', { title: 'View Data Master Training', data: trainingResults[0], modulNames: modulNames, files: files });
                        }
                    });
                }
            });
        });
    };

    this.downloadFile = function(req, res) {
        var fileName = req.params.fileName;
        var filePath = path.join(__dirname, '../../../uploads', fileName);
        res.download(filePath, fileName, function(err) {
            if (err) {
                console.log(err);
                res.status(500).send('File not found.');
            }
        });
    };

    this.viewPDF = function(req, res) {
        var fileName = req.params.fileName;
        var filePath = path.join(__dirname, '../../../uploads', fileName);
    
        res.contentType('application/pdf');
    
        res.sendFile(filePath, function(err) {
            if (err) {
                console.log(err);
                res.status(500).send('File not found.');
            }
        });
    };

    this.exportPDF = function(req, res) {
        connection.acquire(function(err, con) {
            if (err) throw err;
    
            con.query(`
                SELECT 
                    mt.IdTraining,
                    mt.trainingName,
                    mt.participant,
                    mt.trainingStartDate,
                    mt.trainingEndDate,
                    GROUP_CONCAT(mm.modulName ORDER BY mm.modulName SEPARATOR ', ') AS modulNames
                FROM 
                    master_training mt
                LEFT JOIN 
                    modul_training mtg ON mt.IdTraining = mtg.IdTraining
                LEFT JOIN 
                    master_modul mm ON mtg.IdModul = mm.IdModul
                GROUP BY 
                    mt.IdTraining
            `, function(err, results) {
                con.release();
                if (err) {
                    console.log(err);
                    res.status(500).send('Error generating PDF.');
                    return;
                }
    
                const doc = new PDFDocument({ margin: 40 });
                const filename = 'master_training.pdf';
                const options = { year: 'numeric', month: 'long', day: 'numeric' };
                const exportDate = new Date().toLocaleString('en-US', options);
    
                res.setHeader('Content-Type', 'application/pdf');
                res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
                doc.pipe(res);
    
                doc.fontSize(20).text('Master Training Data', { align: 'center' });
                doc.fontSize(10).text(`Exported on: ${exportDate}`, { align: 'center' });
                doc.moveDown(1);
    
                const tableTop = doc.y + 20;
                const columnWidths = { 
                    id: 35,        
                    name: 110, 
                    participant: 50,
                    start: 70, 
                    end: 70,   
                    modules: 160 
                };
                const headerHeight = 25;
    
                doc.fillColor('#34495e').rect(40, tableTop, 550, headerHeight).fill();
                doc.fillColor('#ffffff').fontSize(10)
                    .text('ID', 45, tableTop + 5, { width: columnWidths.id, align: 'center' })
                    .text('Nama', 95, tableTop + 5, { width: columnWidths.name, align: 'left' })
                    .text('Peserta', 205, tableTop + 5, { width: columnWidths.participant, align: 'center' })
                    .text('Mulai', 265, tableTop + 5, { width: columnWidths.start, align: 'center' })
                    .text('Selesai', 340, tableTop + 5, { width: columnWidths.end, align: 'center' })
                    .text('Modul', 415, tableTop + 5, { width: columnWidths.modules, align: 'left' });
    
                doc.moveTo(40, tableTop + headerHeight).lineTo(590, tableTop + headerHeight).stroke();
    
                let rowPosition = tableTop + headerHeight + 15;
                results.forEach((row, index) => {
                    doc.fillColor(index % 2 === 0 ? '#f8f9fa' : '#ffffff')
                        .rect(40, rowPosition - 5, 550, 30).fill();
    
                    doc.fillColor('black').fontSize(10);
                    doc.text(row.IdTraining, 45, rowPosition, { width: columnWidths.id, align: 'center' });
                    doc.text(row.trainingName, 95, rowPosition, { width: columnWidths.name, align: 'left' });
                    doc.text(row.participant, 205, rowPosition, { width: columnWidths.participant, align: 'center' });
                    doc.text(row.trainingStartDate, 265, rowPosition, { width: columnWidths.start, align: 'center' });
                    doc.text(row.trainingEndDate, 340, rowPosition, { width: columnWidths.end, align: 'center' });
                    doc.text(row.modulNames, 415, rowPosition, { width: columnWidths.modules, align: 'left' });
    
                    rowPosition += 35;
                    if (rowPosition > 750) {
                        doc.addPage();
                        rowPosition = 50;
                    }
                });
    
                const totalItems = results.length;
                rowPosition += 10;
                doc.fontSize(12).text(`Total Trainings: ${totalItems}`, 40, rowPosition, { align: 'left' });
                doc.end();
            });
        });
    };
    
    
this.exportExcel = function(req, res) {
    connection.acquire(function(err, con) {
        if (err) throw err;

        con.query(`
            SELECT 
                mt.IdTraining,
                mt.trainingName,
                mt.participant,
                mt.trainingStartDate,
                mt.trainingEndDate,
                GROUP_CONCAT(mm.modulName ORDER BY mm.modulName SEPARATOR ', ') AS modulNames
            FROM 
                master_training mt
            LEFT JOIN 
                modul_training mtg ON mt.IdTraining = mtg.IdTraining
            LEFT JOIN 
                master_modul mm ON mtg.IdModul = mm.IdModul
            GROUP BY 
                mt.IdTraining
        `, function(err, results) {
            con.release();
            if (err) {
                console.log(err);
                res.status(500).send('Error generating Excel file.');
                return;
            }

            const workbook = new ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet('Master Training Data');

            worksheet.columns = [
                { header: 'ID', key: 'IdTraining', width: 10 },
                { header: 'Name', key: 'trainingName', width: 25 },
                { header: 'Participants', key: 'participant', width: 15 },
                { header: 'Start Date', key: 'trainingStartDate', width: 15 },
                { header: 'End Date', key: 'trainingEndDate', width: 15 },
                { header: 'Modules', key: 'modulNames', width: 30 }
            ];

            worksheet.addRows(results);

            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            res.setHeader('Content-Disposition', 'attachment; filename=MasterTrainingData.xlsx');

            workbook.xlsx.write(res).then(() => {
                res.end();
            }).catch(err => {
                console.log(err);
                res.status(500).send('Error generating Excel file.');
            });
        });
    });
};

// chart jumlah partisipan per training
this.getTrainingStatistics = function(req, res) {
    const query = `
        SELECT
            master_training.trainingName AS training_name,
            COUNT(training_participants.IdPeserta) AS participant_count,
            SUM(CASE WHEN training_participants.statusAccPemilik = 'Approved' THEN 1 ELSE 0 END) AS completed_count
        FROM
            master_training
        LEFT JOIN training_participants ON master_training.IdTraining = training_participants.IdTraining
        GROUP BY master_training.trainingName;
    `;

    connection.acquire(function(err, con) {
        if (err) {
            res.status(500).send('Database connection error');
            return;
        }
        con.query(query, function(err, results) {
            con.release();
            if (err) {
                res.status(500).send('Error querying data');
            } else {
                res.json(results);
            }
        });
    });
};

//  
this.getTrainingCountOverTime = function(req, res) {
    const query = `
        SELECT 
            DATE_FORMAT(trainingStartDate, '%Y-%m') AS month, 
            COUNT(IdTraining) AS total_trainings
        FROM 
            master_training
        GROUP BY 
            month
        ORDER BY 
            month;
    `;

    connection.acquire(function(err, con) {
        if (err) {
            res.status(500).send('Database connection error');
            return;
        }
        con.query(query, function(err, results) {
            con.release();
            if (err) {
                res.status(500).send('Error querying data');
            } else {
                res.json(results);
            }
        });
    });
};

// Get Training Count by Location
this.getTrainingLocations = function(req, res) {
    const query = `
        SELECT 
            trainingLocationName AS location, 
            COUNT(IdTraining) AS training_count
        FROM 
            master_training
        GROUP BY 
            trainingLocationName;
    `;

    connection.acquire(function(err, con) {
        if (err) {
            res.status(500).send('Database connection error');
            return;
        }
        con.query(query, function(err, results) {
            con.release();
            if (err) {
                res.status(500).send('Error querying data');
            } else {
                res.json(results);
            }
        });
    });
};

// Get Training Count by Type
this.getTrainingTypes = function(req, res) {
    const query = `
        SELECT 
            trainingType AS type, 
            COUNT(IdTraining) AS training_count
        FROM 
            master_training
        GROUP BY 
            trainingType;
    `;

    connection.acquire(function(err, con) {
        if (err) {
            res.status(500).send('Database connection error');
            return;
        }
        con.query(query, function(err, results) {
            con.release();
            if (err) {
                res.status(500).send('Error querying data');
            } else {
                res.json(results);
            }
        });
    });
};

}    

module.exports = MasterTraining;
