
const connection = require("./database");

function escapeLiteral(value) {
    return String(value).replace(/'/g, "''");
}

function escapeLike(value) {
    return escapeLiteral(
        String(value)
            .replace(/\[/g, "[[]")
            .replace(/%/g, "[%]")
            .replace(/_/g, "[_]")
            .replace(/\*/g, "[*]")
    );
}

function bindValue(param) {
    if (param === null || param === undefined) {
        return "NULL";
    }

    if (typeof param === "number") {
        if (!Number.isFinite(param)) {
            throw new Error("Invalid numeric parameter");
        }

        return String(param);
    }

    if (typeof param === "object") {
        const value = param.value;

        if (param.type === "likeContains") {
            return `'%${escapeLike(value)}%'`;
        }

        if (param.type === "likePrefix") {
            return `'${escapeLike(value)}%'`;
        }
    }

    return `'${escapeLiteral(param)}'`;
}

function bindSql(sql, params = []) {
    let index = 0;

    const bound = sql.replace(/\?/g, () => {
        if (index >= params.length) {
            throw new Error("Missing SQL parameter");
        }

        return bindValue(params[index++]);
    });

    if (index !== params.length) {
        throw new Error("Unused SQL parameter");
    }

    return bound;
}

function query(sql, params = []) {
    return connection.query(bindSql(sql, params));
}

module.exports = {
    query,
    bindSql,
};
