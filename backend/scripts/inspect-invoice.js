const ADODB = require("node-adodb");
const path = require("path");

const serverPath = 'W:\\test\\Access\\Tablas.mdb';
const connection = ADODB.open(
    `Provider=Microsoft.Jet.OLEDB.4.0;Data Source=${serverPath};`
);


async function run(label, sql) {
    console.log("\n==== " + label + " ====");
    try {
        const rows = await connection.query(sql);
        console.log("count", rows.length);
        console.log(JSON.stringify(rows.slice(0, 8), null, 2));
    } catch (error) {
        console.error("ERR", error.process?.message || error.message);
    }
}

(async () => {
    await run(
        "article pieces",
        "SELECT TOP 5 CodArt, CodPie, NomPie, MatPie, CalPie, DurPie, DiaExt, Longit, DiaInt, ModPie FROM [Artículos de clientes (piezas)] WHERE CodArt = '49492001894'"
    );

    await run(
        "article header cols",
        "SELECT TOP 1 * FROM [Artículos de clientes] WHERE CodArt = '49492001894'"
    );

    await run(
        "machines",
        "SELECT CodMaq, TipMaq, SecMaq FROM [Máquinas] WHERE CodMaq IN (7704, 7504, 7508)"
    );

    await run(
        "section by uuid",
        "SELECT * FROM [SectionUID] WHERE UUID = 224460"
    );

    await run(
        "grade M2",
        "SELECT * FROM [Grades] WHERE Grade = 'M2'"
    );

    await run(
        "devices",
        "SELECT TOP 5 * FROM [Devices]"
    );

    await run(
        "external",
        "SELECT NumFas, CodPie, CanPie, OrderDate, FecAlbExt, CodProExt, PrePieExt, NumAlbExt FROM [Ordenes de fabricación (historia/exterior)] WHERE NumOrd = 224460"
    );

    await run(
        "internal join",
        "SELECT t.NumFas, t.HorIni, t.HorFin, t.CodPer, t.CanPie, t.Piece, m.TipMaq FROM [Ordenes de fabricación (historia/taller)] AS t LEFT JOIN [Máquinas] AS m ON t.CodMaq = m.CodMaq WHERE t.NumOrd = 224460 ORDER BY t.HorIni DESC"
    );

    await run(
        "tracking",
        "SELECT UID, Section, RecordDate, DeviceName FROM [SectionUID] WHERE UUID = 224460 ORDER BY RecordDate DESC"
    );
})();
