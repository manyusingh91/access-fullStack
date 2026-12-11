function getTotalAmount(qty, price, discount, currency) {
    const quantity = Number(qty) || 0;
    const unitPrice = Number(price) || 0;
    const discountPercent = Number(discount) || 0;
    const totalPrice = quantity * unitPrice;
    const discountAmount = (totalPrice * discountPercent) / 100;
    const totalAmount = totalPrice - discountAmount;

    if (currency === "$") return totalAmount ;
    if (currency === "Rs") return totalAmount;
    if (currency === "EU") return totalAmount;
    return totalAmount;
}

module.exports = { getTotalAmount };
