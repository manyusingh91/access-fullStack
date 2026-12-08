
const ADODB = require("node-adodb");
const path = require("path");

// First database: Tablas Copy.mdb
//const serverPath = 'W:\\test\\Access\\Tablas.mdb'
const localPath = path.join(
        __dirname,
        "database",
        "Tablas.mdb"     
    )
const connection = ADODB.open(
    `Provider=Microsoft.Jet.OLEDB.4.0;Data Source=${localPath};`
);

// Second database: Tablas.mdb
// const db1 = ADODB.open(
//     `Provider=Microsoft.Jet.OLEDB.4.0;Data Source=${path.join(
//         __dirname,
//         "database",
//         "Tablas.mdb"
//     )};`
// );

// Export both connections
module.exports = connection;
//module.exports.db1 = db1;
