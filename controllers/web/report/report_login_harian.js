var connection = require("../../../config/db_prod");
var request = require("request");

var axios = require("axios");
// const urlExists = require("url-exists");
// const ExcelJS = require("exceljs");
const { json } = require("body-parser");

function Todo() {
    const config = {
        headers: { Authorization: "Bearer 71D55F9957524" },
    };

    async function fetchBranchAll() {
        try {
            const response = await axios.get(
                baseHostDMS + baseUrlDMS + "api_branch_all.php",
                config
            );
            if (response.data && response.data.data) {
                return response.data.data;
            } else {
                console.error("Unexpected API response:", response.data);
                return [];
            }
        } catch (error) {
            console.error("Error fetching branches:", error);
            return [];
        }
    }
    

    this.index = async function (req, res) {
        var dataBranch = await fetchBranchAll();
        console.log("Fetched Branches:", dataBranch);
        res.render("report/report_login_harian/index", {
            objBranch: dataBranch || [],
            message: null,
        });
    };
    

    async function getQuery(branch_code, tgl_awal, tgl_akhir) {
        return new Promise((resolve, reject) => {
            let whereBranch = branch_code !== "all" ? ` AND u.ahass_code = "${branch_code}"` : "";
            connection.acquire((err, con) => {
                if (err) {
                    reject(err);
                    return;
                }
    
                let queryGetData = `
                    SELECT 
                        u.id, 
                        u.username, 
                        u.honda_id, 
                        u.name, 
                        u.ahass_code, 
                        u.ahass_name, 
                        DATE(ll.last_login) AS login_date
                    FROM 
                        users u 
                    LEFT JOIN 
                        logs_login ll 
                    ON 
                        u.id = ll.id 
                    WHERE 
                        (DATE(ll.last_login) BETWEEN "${tgl_awal}" AND "${tgl_akhir}" OR ll.last_login IS NULL)
                        ${whereBranch}
                    GROUP BY 
                        u.id, DATE(ll.last_login)
                    ORDER BY 
                        u.ahass_name ASC
                `;
                con.query(queryGetData, (err, rows) => {
                    con.release();
                    if (err) {
                        reject(err);
                    } else {
                        resolve(rows);
                    }
                });
            });
        });
    }
    
    function processDataForDisplay(rawData, tgl_awal, tgl_akhir) {
        let dateRange = [];
        let startDate = new Date(tgl_awal);
        let endDate = new Date(tgl_akhir);
    
        // Generate date range
        while (startDate <= endDate) {
            dateRange.push(startDate.toISOString().slice(0, 10));
            startDate.setDate(startDate.getDate() + 1);
        }
    
        // Process data for each user
        let processedData = {};
        rawData.forEach((item) => {
            if (!processedData[item.honda_id]) {
                processedData[item.honda_id] = {
                    branch_code: item.ahass_code,
                    branch_name: item.ahass_name,
                    nama: item.name,
                    honda_id: item.honda_id,
                    logins: {},
                };
            }
    
            if (item.login_date) {
                processedData[item.honda_id].logins[item.login_date] = "✔";
            }
        });
    
        // Fill dates with ✖ where no login data exists
        Object.keys(processedData).forEach((userId) => {
            dateRange.forEach((date) => {
                if (!processedData[userId].logins[date]) {
                    processedData[userId].logins[date] = "✖";
                }
            });
        });
    
        return { dateRange, data: Object.values(processedData) };
    }
    
    this.getDataLoginHarian = async function (req, res, next) {
        try {
            let branch = req.body.branch.split("|")[1];
            let { tahun, bulan } = req.body;
            bulan = bulan.padStart(2, "0");
            let tgl_awal = `${tahun}-${bulan}-01`;
            let tgl_akhir = `${tahun}-${bulan}-${new Date(tahun, bulan, 0).getDate()}`;
    
            let rawData = await getQuery(branch, tgl_awal, tgl_akhir);
    
            // Process data for frontend
            let { dateRange, data } = processDataForDisplay(rawData, tgl_awal, tgl_akhir);
    
            res.json({
                message: "success",
                dateRange,
                data,
            });
        } catch (error) {
            console.error("Error in getDataLoginHarian:", error);
            res.status(500).json({ message: "An error occurred", error });
        }
    };
    
    }


module.exports = new Todo();
