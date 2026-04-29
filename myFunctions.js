// إظهار وإخفاء تفاصيل الوجبة
$(document).ready(function () {

    $(".show-details").on("change", function () {
        let target = $(this).data("target");
        $("#" + target).toggle(this.checked);
    });

    // زر متابعة
    $("#continueBtn").on("click", function () {
        let selectedMeals = [];
        let total = 0;

        $(".select-meal:checked").each(function () {
            let basePrice = parseInt($(this).val());
            let name      = $(this).data("name");
            let id        = $(this).data("id");
            let qty       = (typeof quantities !== 'undefined' && quantities[id]) ? quantities[id] : 1;
            let price     = basePrice * qty;
            selectedMeals.push({ name, price, qty, basePrice });
            total += price;
        });

        if (selectedMeals.length === 0) {
            alert("الرجاء اختيار وجبة واحدة على الأقل");
            return;
        }

        showOrderForm(selectedMeals, total);

        setTimeout(() => {
            $('html, body').animate({ scrollTop: $("#orderFormContainer").offset().top - 80 }, 500);
        }, 50);
    });
});


/* ===== نموذج الطلب ===== */
function showOrderForm(meals, total) {

    // بناء خيارات السنة (1940 → سنة الحالية)
    const currentYear = new Date().getFullYear();
    let yearOptions = '<option value="">السنة</option>';
    for (let y = currentYear; y >= 1940; y--) {
        yearOptions += `<option value="${y}">${y}</option>`;
    }

    const monthOptions = `
        <option value="">الشهر</option>
        <option value="01">يناير</option><option value="02">فبراير</option>
        <option value="03">مارس</option><option value="04">أبريل</option>
        <option value="05">مايو</option><option value="06">يونيو</option>
        <option value="07">يوليو</option><option value="08">أغسطس</option>
        <option value="09">سبتمبر</option><option value="10">أكتوبر</option>
        <option value="11">نوفمبر</option><option value="12">ديسمبر</option>
    `;

    let dayOptions = '<option value="">اليوم</option>';
    for (let d = 1; d <= 31; d++) {
        let val = d < 10 ? '0' + d : '' + d;
        dayOptions += `<option value="${val}">${d}</option>`;
    }

    let formHtml = `
        <h2 style="margin-top:30px;">معلومات مقدم الطلب</h2>

        <form id="orderForm">

            <label>الاسم الكامل <span style="font-weight:normal;font-size:13px;color:#888;">(عربي فقط — اختياري)</span></label>
            <input type="text" id="fullName" placeholder="مثال: محمد أحمد الخالد">

            <label>تاريخ الولادة</label>
            <div class="date-picker-wrap">
                <select id="birthDay">${dayOptions}</select>
                <select id="birthMonth">${monthOptions}</select>
                <select id="birthYear">${yearOptions}</select>
            </div>

            <label>رقم الموبايل <span style="font-weight:normal;font-size:13px;color:#888;">(اختياري)</span></label>
            <input type="text" id="mobile" placeholder="09XXXXXXXX" maxlength="10">

            <label>الإيميل <span style="font-weight:normal;font-size:13px;color:#888;">(اختياري)</span></label>
            <input type="text" id="email" placeholder="example@email.com">

            <button type="button" id="sendBtn">✔ إرسال الطلب</button>

        </form>
    `;

    $("#orderFormContainer").html(formHtml);

    // تحديث أيام الشهر تلقائياً حسب الشهر والسنة
    function updateDays() {
        let month = parseInt($("#birthMonth").val()) || 0;
        let year  = parseInt($("#birthYear").val())  || new Date().getFullYear();
        let maxDay = month ? new Date(year, month, 0).getDate() : 31;
        let selected = $("#birthDay").val();
        let opts = '<option value="">اليوم</option>';
        for (let d = 1; d <= maxDay; d++) {
            let val = d < 10 ? '0' + d : '' + d;
            opts += `<option value="${val}" ${val === selected ? 'selected' : ''}>${d}</option>`;
        }
        $("#birthDay").html(opts);
    }

    $("#birthMonth, #birthYear").on("change", updateDays);

    $("#sendBtn").on("click", function () {
        validateForm(meals, total);
    });
}


/* ===== التحقق من المدخلات ===== */
function validateForm(meals, total) {
    let name   = $("#fullName").val().trim();
    let day    = $("#birthDay").val();
    let month  = $("#birthMonth").val();
    let year   = $("#birthYear").val();
    let mobile = $("#mobile").val().trim();
    let email  = $("#email").val().trim();

    // الاسم عربي فقط (إن أدخل)
    if (name !== "" && !/^[\u0600-\u06FF\s]+$/.test(name)) {
        alert("الاسم يجب أن يكون باللغة العربية فقط");
        return;
    }

    // تاريخ الميلاد: إما أكمل الثلاثة أو اتركهم فارغين
    let filledCount = [day, month, year].filter(v => v !== "").length;
    if (filledCount > 0 && filledCount < 3) {
        alert("الرجاء إكمال تاريخ الولادة (اليوم والشهر والسنة)");
        return;
    }

    // موبايل سوري
    if (mobile !== "" && !/^(09(3|4|5|6|8|9)\d{7})$/.test(mobile)) {
        alert("رقم الموبايل غير صحيح.\nيجب أن يبدأ بـ: 093 أو 094 أو 095 أو 096 أو 098 أو 099");
        return;
    }

    // إيميل
    if (email !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        alert("الإيميل غير صحيح");
        return;
    }

    // بناء نص التاريخ إن أدخل
    let birthText = (filledCount === 3) ? `${day}-${month}-${year}` : null;

    showFinalInvoice(meals, total, name, birthText, mobile, email);
}


/* ===== الفاتورة النهائية ===== */
function showFinalInvoice(meals, total, name, birth, mobile, email) {
    let tax5       = total * 0.05;
    let rebuildTax = total * 0.01;
    let finalTotal = total + tax5 + rebuildTax;

    let mealRows = meals.map(m => `
        <li style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px dashed #ffd08a; gap:8px;">
            <span>${m.name}${m.qty > 1 ? ` <span style="color:#888;font-size:13px;">× ${m.qty}</span>` : ''}</span>
            <span style="color:#ff8800; font-weight:700; white-space:nowrap;">${m.price.toLocaleString()} ل.س</span>
        </li>
    `).join("");

    // معلومات العميل (فقط ما أُدخل)
    let clientInfo = '';
    if (name)   clientInfo += `<div>👤 <strong>الاسم:</strong> ${name}</div>`;
    if (birth)  clientInfo += `<div>📅 <strong>تاريخ الميلاد:</strong> ${birth}</div>`;
    if (mobile) clientInfo += `<div>📱 <strong>الموبايل:</strong> ${mobile}</div>`;
    if (email)  clientInfo += `<div>✉️ <strong>الإيميل:</strong> ${email}</div>`;

    let modal = `
        <div id="successModal" style="
            position:fixed; top:0; left:0;
            width:100%; height:100%;
            background:rgba(0,0,0,0.65);
            display:flex; justify-content:center; align-items:center;
            z-index:9999; padding:16px;
        ">
            <div style="
                background:white; padding:28px 26px;
                width:100%; max-width:460px;
                border-radius:16px; text-align:right;
                box-shadow:0 10px 50px rgba(0,0,0,0.3);
                max-height:92vh; overflow-y:auto;
                direction:rtl;
            ">
                <div style="text-align:center; margin-bottom:16px;">
                    <div style="font-size:48px;">🎉</div>
                    <h2 style="color:#2e7d32; margin:6px 0 0;">تم إرسال الطلب بنجاح!</h2>
                </div>

                <hr style="border:none; border-top:1.5px solid #eee; margin:14px 0;">

                ${clientInfo ? `
                <div style="background:#f0f8ff; border-radius:10px; padding:12px 16px; margin-bottom:14px; font-size:14px; line-height:2;">
                    ${clientInfo}
                </div>` : ''}

                <h3 style="margin:0 0 10px;">🍽️ الوجبات المختارة</h3>
                <ul style="list-style:none; padding:12px 16px; margin:0; background:#fff7e6; border-radius:10px;">
                    ${mealRows}
                </ul>

                <div style="background:#f9f9f9; border-radius:10px; padding:14px 16px; margin-top:14px; font-size:15px; line-height:2.1;">
                    <div style="display:flex; justify-content:space-between;">
                        <span>المجموع قبل الضرائب</span>
                        <strong>${total.toLocaleString()} ل.س</strong>
                    </div>
                    <div style="display:flex; justify-content:space-between; color:#666; font-size:14px;">
                        <span>ضريبة القيمة المضافة (5%)</span>
                        <span>${tax5.toLocaleString()} ل.س</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; color:#666; font-size:14px;">
                        <span>ضريبة إعادة الإعمار (1%)</span>
                        <span>${rebuildTax.toLocaleString()} ل.س</span>
                    </div>
                    <hr style="border:none; border-top:1.5px solid #ddd; margin:8px 0;">
                    <div style="display:flex; justify-content:space-between; font-size:18px; color:#ff8800;">
                        <span>المجموع النهائي</span>
                        <strong>${finalTotal.toLocaleString()} ل.س</strong>
                    </div>
                </div>

                <div style="text-align:center; margin-top:22px;">
                    <button onclick="closeInvoiceModal()" style="
                        padding:12px 36px;
                        background:linear-gradient(135deg,#ff8800,#e65c00);
                        color:white; border:none; border-radius:9px;
                        font-size:16px; font-family:'Cairo',sans-serif;
                        cursor:pointer; font-weight:700;
                        box-shadow: 0 4px 14px rgba(255,136,0,0.35);
                    ">إغلاق</button>
                </div>
            </div>
        </div>
    `;

    $("body").append(modal);

    $(".select-meal").prop("checked", false);
    $(".show-details").prop("checked", false);
    $(".details-row").hide();
    $("#orderFormContainer").html("");
}


/* ===== إغلاق وإعادة تحميل ===== */
function closeInvoiceModal() {
    document.getElementById('successModal').remove();
    location.reload();
}
