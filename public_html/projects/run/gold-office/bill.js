const numberValue = id => {
    const el = document.getElementById(id);
    if (!el) return 0;
    const n = parseFloat(el.value);
    return Number.isFinite(n) ? n : 0;
};
const setNumber = (id, value, places) => {
    const el = document.getElementById(id);
    if (el) el.value = value > 0 ? value.toFixed(places) : '';
};
function calculateGoldFields() {
    document.getElementById('gross_amount').value='';
    document.getElementById('total_amount').value='';
    const gross = numberValue('gross_weight');
    const less = numberValue('deduction_weight');
    const rate = numberValue('gold_rate');
    const charges = numberValue('deduction_amount');
    let net = gross - less;
    if (net < 0) net = 0;
    if (document.getElementById('net_weight')) setNumber('net_weight', net, 3);
    const grossAmount = rate > 0 ? net * rate : numberValue('gross_amount');
    if (document.getElementById('gross_amount') && rate > 0) setNumber('gross_amount', grossAmount, 2);
    const finalAmount = Math.max(grossAmount - charges, 0);
    if (rate > 0 || grossAmount > 0) setNumber('total_amount', finalAmount, 2);
}
['gross_weight','deduction_weight','gold_rate','gross_amount','deduction_amount'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', calculateGoldFields);
});

calculateGoldFields();document.querySelector('form').onsubmit=e=>{e.preventDefault();const amount=Math.max(0,numberValue('gross_weight')-numberValue('deduction_weight'))*numberValue('gold_rate')-numberValue('deduction_amount');document.querySelector('output').textContent='Sample receipt · '+new Date().toLocaleString()+'\nNet weight: '+numberValue('net_weight')+' g\nBill total: ₹'+Math.max(0,amount).toFixed(2);};