const db = require("../../config/db_prod");

function ToolsController() {

    this.listAudits = (req, res) => {
        const sql = `
            SELECT * FROM audits
            WHERE (IdTool, auditDate) IN (
                SELECT IdTool, MAX(auditDate) AS max_audit_date
                FROM audits
                GROUP BY IdTool
            )
            ORDER BY auditDate DESC
        `;
        db.query(sql, (err, results) => {
            if (err) {
                return res.status(500).json({ "status": 500, "error": err.message });
            }
            res.status(200).json({ "status": 200, "result": results });
        });
    };

    this.addAudit = (req, res) => {
        const newRecord = {
            IdTool: req.body.IdTool,
            auditDate: req.body.auditDate,
            photoPath: req.body.photoPath,
            kondisi: req.body.kondisi,
            description: req.body.description,
            createdBy: req.body.createdBy,
            createdAt: new Date(),
            updatedAt: new Date()
        };
        const sql = 'INSERT INTO audits SET ?';
        db.query(sql, newRecord, (err, result) => {
            if (err) {
                return res.status(500).json({ "status": 500, "message": "Database insert error", "error": err });
            }
            res.status(200).json({ "status": 200, "message": "Record added", "data": { id: result.insertId, ...newRecord } });
        });
    };

    this.listTools = (req, res) => {
        const sql = 'SELECT * FROM master_tools';
        db.query(sql, (err, results) => {
            if (err) {
                return res.status(500).json({ "status": 500, "error": err.message });
            }
            res.status(200).json({ "status": 200, "result": results });
        });
    };

    this.listCatalogTools = (req, res) => {
        const sql = 'SELECT * FROM catalog_tools';
        db.query(sql, (err, results) => {
            if (err) {
                return res.status(500).json({ status: 500, error: err.message });
            }
            res.status(200).json({ status: 200, error: null, result: results });
        });
    };

    this.addTool = (req, res) => {
        const newRecord = {
            toolName: req.body.toolName,
            toolDetail: req.body.toolDetail,
            status: req.body.status,
            createdBy: req.body.createdBy,
            createdAt: new Date(),
            updatedAt: new Date()
        };
        const sql = 'INSERT INTO master_tools SET ?';
        db.query(sql, newRecord, (err, result) => {
            if (err) {
                return res.status(500).json({ "status": 500, "message": "Database insert error", "error": err });
            }
            res.status(200).json({ "status": 200, "message": "Record added", "data": { id: result.insertId, ...newRecord } });
        });
    };

    this.addToolOrder = (req, res) => {
        const toolOrders = req.body;

        if (!Array.isArray(toolOrders)) {
            return res.status(400).json({ status: 400, message: 'Invalid input, expected an array' });
        }

        const insertOrders = toolOrders.map(order => [
            order.IdTransaction,
            order.IdOrderTool,
            order.orderQuantity,
            order.totalOrder,
            order.totalPrice,
            order.createdAt,
            order.updatedAt
        ]);

        const sqlInsert = 'INSERT INTO tool_orders (IdTransaction, IdOrderTool, orderQuantity, totalOrder, totalPrice, createdAt, updatedAt) VALUES ?';

        db.beginTransaction(err => {
            if (err) {
                return res.status(500).json({ status: 500, message: 'Transaction error' });
            }

            db.query(sqlInsert, [insertOrders], (err, results) => {
                if (err) {
                    return db.rollback(() => res.status(500).json({ status: 500, message: 'Database error' }));
                }

                const updateStockPromises = toolOrders.map(order => {
                    return new Promise((resolve, reject) => {
                        const sqlUpdateStock = `UPDATE catalog_tools SET stock = stock - ? WHERE IdOrderTool = ? AND stock >= ?`;

                        db.query(sqlUpdateStock, [order.orderQuantity, order.IdOrderTool, order.orderQuantity], (err, results) => {
                            if (err || results.affectedRows === 0) {
                                return reject(new Error('Failed to update stock or insufficient stock'));
                            }
                            resolve();
                        });
                    });
                });

                Promise.all(updateStockPromises)
                    .then(() => db.commit(err => {
                        if (err) {
                            return db.rollback(() => res.status(500).json({ status: 500, message: 'Commit error' }));
                        }
                        res.json({ status: 200, message: 'Orders added and stock updated successfully', result: { insertedOrderCount: results.affectedRows } });
                    }))
                    .catch(error => db.rollback(() => res.status(500).json({ status: 500, message: error.message })));
            });
        });
    };
}

module.exports = new ToolsController();